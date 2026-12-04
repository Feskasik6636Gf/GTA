#!/usr/bin/env python3
"""Expressive narration on top of a running VoiceStudio / OmniVoice backend.

Takes a PLAIN script (no emotion tags), decides how each sentence should be
delivered, and renders it through the backend's public HTTP API. It never edits
the text it sends (a check enforces that) and never injects bracket tags, so
nothing technical can be read aloud. Existing backend code is untouched; the
ordinary path (`--plain`) is one normal /generate call per paragraph.

What the default OmniVoice engine can actually be steered with (see
docs/expressive-speech.md in VoiceStudio): speaking speed, silence between
phrases, and the delivery of the reference clip. It has NO emotion input. So
the "director" below maps meaning -> pace + pauses, and the voice profile
carries the timbre. For true graded emotion, use an engine that supports it
(IndexTTS2 / CosyVoice 3 / VoxCPM2) via --engine.

Usage:
  expressive_narrator.py plan   script.txt --out out/      # analyse only
  expressive_narrator.py render script.txt --out out/ --voice Quentin1
  expressive_narrator.py assemble script.txt --out out/ [--upto N]
Rendering is resumable: finished sentences are cached in out/cache/.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import uuid
import wave

import numpy as np

BASE = os.environ.get("VOICESTUDIO_URL", "http://127.0.0.1:3900")
SR = 24000

# --------------------------------------------------------------------------- #
# 1. Text -> paragraphs -> sentences (verbatim)
# --------------------------------------------------------------------------- #
_ABBR = r"(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc)"
_SPLIT = re.compile(r"(?<=[.!?])[\"')\]]*\s+(?=[\"'(\[]?[A-Z0-9$])")
_ENDS_ABBR = re.compile(rf"\b{_ABBR}\.$")


def split_paragraphs(text: str) -> list[str]:
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n\s*\n|\n", text)]
    return [p for p in paras if p]


def split_sentences(par: str) -> list[str]:
    pieces, last = [], 0
    for m in _SPLIT.finditer(par):
        pieces.append(par[last : m.end()].strip())
        last = m.end()
    pieces.append(par[last:].strip())
    out: list[str] = []
    for p in pieces:  # "Mr. Abara" is not a sentence break
        if out and _ENDS_ABBR.search(out[-1]):
            out[-1] += " " + p
        else:
            out.append(p)
    return [s for s in out if s]


def words(s: str) -> int:
    return len(re.findall(r"[A-Za-z0-9$']+", s))


# --------------------------------------------------------------------------- #
# 2. Meaning -> delivery
# --------------------------------------------------------------------------- #
# Weighted cue lexicon per mood. Whole-phrase, case-insensitive regexes.
LEX: dict[str, list[tuple[str, float]]] = {
    "tension": [
        (r"\b(scared|afraid|terrified|fear|flinch\w*|shoves?|shoved|nervous|dread|stranger'?s?|panic)\b", 1.0),
        (r"\bhands go cold|looks? right through|goes quiet|no idea what you did|worse than you've ever|stop\b", 1.2),
        (r"\b(dark|cold|alone|hundred times|tired)\b", 0.6),
        (r"\bnobody (warns|warned)|nothing\b", 0.5),
    ],
    "sad": [
        (r"\b(forgot|forgetting|forget|lost|lose|crying|cries|cry|sorry|closet|guinea pig|grief|miss(ed)?)\b", 0.9),
        (r"\b(no word for it|nobody is keeping|doesn't see you|don't move|any day you've ever lived)\b", 1.3),
        (r"\b(two years|for the first time in a week)\b", 0.6),
    ],
    "tender": [
        (r"\b(grandpa|pip|lemon drops?|blanket|cardigan|kinder|gently|softly|loyalty|hum\w*|porch|sunrise|lake)\b", 0.9),
        (r"\b(wonderful|worth it|smile[sd]?|laugh\w*|hand|window|boat|mom|love\w*)\b", 0.6),
        (r"\bthere you are\b", 1.5),
    ],
    "humor": [
        (r"\b(laughs so hard|prop box|pickles?|cookie|delighted|pancakes|handshake|funny|fruit snacks|fork|gold trophy|goes wild|amazing|couldn't care less)\b", 1.0),
        (r"\b(i'm new|hi!|natural at math|not very friendly|best lunch)\b", 1.0),
    ],
    "wonder": [
        (r"\b(tilts?|suddenly|strange|opens inside|lightest you've ever felt|first one|it stays)\b", 1.0),
    ],
    "intrigue": [
        (r"^then the stories start|^here's the (part|choice)|doctors who study|taped shut|don't open this|nobody warns|one word away", 1.3),
        (r"\b(then|until)\b", 0.3),
    ],
    "resolve": [
        (r"\b(you get up|i remember|i'm saying hi anyway|i'm just not leaving|record a new tape|you say yes|you hold out your hands)\b", 1.2),
        (r"\b(i'm sorry\.? i remember|okay\.)", 0.8),
    ],
}

# mood -> (speed, pause_after_ms, pause_before_ms). Speed multiplies natural pace.
DELIVERY: dict[str, tuple[float, int, int]] = {
    "neutral":  (1.00, 380, 0),
    "intrigue": (0.94, 750, 250),   # slow down, let the hook land
    "tension":  (0.95, 520, 0),     # measured, held breath
    "sad":      (0.89, 760, 150),   # slower, heavier
    "tender":   (0.93, 620, 100),   # soft, unhurried
    "humor":    (1.07, 300, 0),     # lighter, quicker
    "wonder":   (0.96, 560, 100),
    "resolve":  (0.95, 620, 150),
    "climax":   (0.84, 1300, 900),  # the emotional peak
}


def _vec(sentence: str) -> dict[str, float]:
    low = sentence.lower()
    v = {m: 0.0 for m in LEX}
    for mood, rules in LEX.items():
        for rx, w in rules:
            if re.search(rx, low):
                v[mood] += w
    return v


def analyse(paragraphs: list[list[str]]) -> list[dict]:
    flat = [(pi, si, s) for pi, ps in enumerate(paragraphs) for si, s in enumerate(ps)]
    vecs = [_vec(s) for _, _, s in flat]
    units: list[dict] = []
    for i, (pi, si, s) in enumerate(flat):
        # Mood bleeds across neighbours so tension / sadness builds and fades.
        score = dict(vecs[i])
        for d, wt in ((-1, 0.40), (-2, 0.15), (1, 0.25)):
            j = i + d
            if 0 <= j < len(flat) and flat[j][0] == pi:  # same paragraph only
                for m, x in vecs[j].items():
                    score[m] += wt * x
        mood, best = max(score.items(), key=lambda kv: kv[1])
        if best < 0.9:
            mood = "neutral"
        reasons = [f"mood={mood} ({best:.1f})"]

        speed, after, before = DELIVERY[mood]
        n = words(s)
        # Climax line.
        if re.fullmatch(r"There you are, Pip\.", s.strip()):
            mood = "climax"
            speed, after, before = DELIVERY["climax"]
            reasons = ["climax line"]
        # Punctuation + shape.
        if s.rstrip().endswith("?"):
            after = max(after, 560)
            speed = min(speed, 0.98)
            reasons.append("question: lift + wait")
        if s.rstrip().endswith("!"):
            speed = max(speed, 1.04)
            reasons.append("exclamation: brighter")
        if n <= 4 and mood not in ("climax",):
            speed = min(speed, 0.93)
            after = max(after, 560)
            reasons.append("very short: slower beat")
        elif n >= 28:
            speed = min(max(speed, 1.0) + 0.03, 1.08)
            reasons.append("long sentence: keep flowing")
        if re.search(r"(?:\b[A-Z]-){3,}[A-Z]\b", s):
            speed, after = 0.86, 700
            reasons.append("spelling out: slow and clear")
        # Dialogue answers / reactions read a bit more naturally.
        if re.match(r"^(No|Nope|Yes|Okay|Hi|Good)\b", s) and n <= 6:
            speed = max(speed, 0.97)
        units.append(
            dict(
                id=i, para=pi, sent=si, text=s, mood=mood,
                speed=round(speed, 3), pause_before_ms=before, pause_after_ms=after,
                reasons=reasons,
            )
        )

    # Paragraph-level shaping.
    for pi, ps in enumerate(paragraphs):
        idx = [u for u in units if u["para"] == pi]
        if len(ps) == 1:  # a one-line paragraph is a deliberate beat
            idx[0]["pause_before_ms"] = max(idx[0]["pause_before_ms"], 700)
            idx[0]["pause_after_ms"] = max(idx[0]["pause_after_ms"], 900)
            idx[0]["reasons"].append("one-line paragraph: dramatic beat")
        idx[-1]["pause_after_ms"] = max(idx[-1]["pause_after_ms"], 700)  # paragraph breath
    if units:
        first, last = units[0], units[-1]
        first["pause_before_ms"] = 0
        last["speed"] = min(last["speed"], 0.92)
        last["pause_before_ms"] = max(last["pause_before_ms"], 1000)
        last["reasons"].append("closing question: slow, addressed to the listener")
    return units


def merge_tiny(units: list[dict]) -> list[dict]:
    """Fragments of <=2 words ("Baby.", "No.") render badly alone: join the next
    sentence of the same paragraph. The text stays verbatim."""
    out: list[dict] = []
    i = 0
    while i < len(units):
        u = units[i]
        nxt = units[i + 1] if i + 1 < len(units) else None
        if words(u["text"]) <= 2 and nxt and nxt["para"] == u["para"]:
            m = dict(nxt)
            m["text"] = u["text"] + " " + nxt["text"]
            m["pause_before_ms"] = u["pause_before_ms"]
            m["speed"] = round(min(u["speed"], nxt["speed"]), 3)
            m["reasons"] = ["merged short fragment"] + nxt["reasons"]
            out.append(m)
            i += 2
        else:
            out.append(u)
            i += 1
    for k, u in enumerate(out):
        u["id"] = k
    return out


def build_plan(text: str) -> tuple[list[dict], list[list[str]]]:
    paragraphs = [split_sentences(p) for p in split_paragraphs(text)]
    units = merge_tiny(analyse(paragraphs))
    norm = lambda s: re.sub(r"\s+", " ", s).strip()  # noqa: E731
    if norm(" ".join(u["text"] for u in units)) != norm(text):
        raise SystemExit("Internal check failed: planned text differs from the script.")
    return units, paragraphs


# --------------------------------------------------------------------------- #
# 3. Talking to the backend
# --------------------------------------------------------------------------- #
def _http(method: str, path: str, data: bytes | None = None, headers=None, timeout=900):
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()


def wait_health(max_wait=600) -> None:
    t0 = time.time()
    while time.time() - t0 < max_wait:
        try:
            _, b = _http("GET", "/health", timeout=5)
            if json.loads(b).get("status") == "ok":
                return
        except Exception:
            pass
        time.sleep(5)
    raise SystemExit("Backend is not answering at " + BASE)


def find_profile(name: str) -> str:
    _, b = _http("GET", "/profiles")
    for p in json.loads(b):
        if p["name"].strip().lower() == name.strip().lower():
            return p["id"]
    raise SystemExit(f"Voice profile '{name}' not found")


def _multipart(fields: dict[str, str]) -> tuple[bytes, str]:
    boundary = uuid.uuid4().hex
    parts = []
    for k, v in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
        )
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


def synth(text: str, profile_id: str, speed: float, steps: int, seed: int, engine: str | None,
          language: str) -> bytes:
    f = {
        "text": text, "profile_id": profile_id, "language": language,
        "speed": f"{speed}", "num_step": str(steps), "seed": str(seed),
        "trim_engine_silence": "true",  # our pauses are then exactly what the plan says
    }
    if engine:
        f["engine"] = engine
    body, ctype = _multipart(f)
    for attempt in range(6):
        try:
            _, audio = _http("POST", "/generate", body, {"Content-Type": ctype}, timeout=1800)
            return audio
        except urllib.error.HTTPError as e:
            msg = e.read().decode("utf-8", "replace")[:300]
            if e.code in (400, 403, 422):
                raise SystemExit(f"Backend refused the request ({e.code}): {msg}")
            print(f"  retry {attempt+1}: HTTP {e.code} {msg}", flush=True)
        except Exception as e:  # server restarting, connection reset...
            print(f"  retry {attempt+1}: {e}", flush=True)
            wait_health()
        time.sleep(5)
    raise SystemExit("Giving up on a sentence after several retries")


def cache_path(out: str, u: dict, profile_id: str, steps: int, seed: int, engine) -> str:
    key = json.dumps([u["text"], u["speed"], profile_id, steps, seed, engine], ensure_ascii=False)
    return os.path.join(out, "cache", hashlib.sha1(key.encode()).hexdigest()[:16] + ".wav")


# --------------------------------------------------------------------------- #
# 4. Audio assembly
# --------------------------------------------------------------------------- #
def read_wav(b: bytes | str) -> np.ndarray:
    import io
    with wave.open(io.BytesIO(b) if isinstance(b, bytes) else b, "rb") as w:
        assert w.getsampwidth() == 2 and w.getnchannels() == 1, "expected 16-bit mono"
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768
    if sr != SR:  # simple linear resample, only if the server ever changes rate
        x = np.interp(np.linspace(0, len(x) - 1, int(len(x) * SR / sr)), np.arange(len(x)), x)
    return x


def write_wav(path: str, x: np.ndarray) -> None:
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def assemble(units, cache_files, out_wav: str, upto: int | None = None) -> float:
    xfade = int(0.015 * SR)
    track = np.zeros(0, dtype=np.float32)
    prev = None
    for u, f in zip(units, cache_files):
        if upto is not None and u["id"] > upto:
            break
        if not os.path.exists(f):
            break  # stop at the first sentence not rendered yet
        x = read_wav(f)
        if prev is not None:
            gap = max(prev["pause_after_ms"], u["pause_before_ms"])
            if u["para"] != prev["para"]:
                gap = max(gap, 800)
            track = np.concatenate([track, np.zeros(int(gap / 1000 * SR), dtype=np.float32)])
        if len(track) and len(x) > 2 * xfade:
            fade = np.linspace(0, 1, xfade, dtype=np.float32)
            x = x.copy(); x[:xfade] *= fade
        track = np.concatenate([track, x])
        prev = u
    write_wav(out_wav, track)
    return len(track) / SR


# --------------------------------------------------------------------------- #
def write_plan(units, out: str) -> None:
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "plan.json"), "w", encoding="utf-8") as f:
        json.dump(units, f, ensure_ascii=False, indent=1)
    with open(os.path.join(out, "plan.md"), "w", encoding="utf-8") as f:
        f.write("| # | mood | speed | pause before/after ms | text |\n|---|---|---|---|---|\n")
        for u in units:
            f.write(f"| {u['id']} | {u['mood']} | {u['speed']} | {u['pause_before_ms']}/{u['pause_after_ms']} | {u['text']} |\n")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["plan", "render", "assemble"])
    ap.add_argument("script")
    ap.add_argument("--out", default="out")
    ap.add_argument("--voice", default="Quentin1")
    ap.add_argument("--steps", type=int, default=16, help="16 = fast on CPU, 32 = best quality")
    ap.add_argument("--seed", type=int, default=1234, help="fixed seed keeps the timbre steady")
    ap.add_argument("--engine", default=None)
    ap.add_argument("--language", default="English")
    ap.add_argument("--upto", type=int, default=None, help="assemble/render only units 0..N")
    ap.add_argument("--plain", action="store_true", help="no direction: speed 1.0, fixed small gaps")
    a = ap.parse_args()

    text = open(a.script, encoding="utf-8").read()
    units, _ = build_plan(text)
    if a.plain:
        for u in units:
            u.update(speed=1.0, pause_before_ms=0, pause_after_ms=350, mood="plain")
    os.makedirs(os.path.join(a.out, "cache"), exist_ok=True)
    write_plan(units, a.out)
    print(f"{len(units)} units, {sum(words(u['text']) for u in units)} words -> {a.out}/plan.md")
    if a.cmd == "plan":
        return

    wait_health()
    pid = find_profile(a.voice)
    files = [cache_path(a.out, u, pid, a.steps, a.seed, a.engine) for u in units]
    if a.cmd == "render":
        todo = [(u, f) for u, f in zip(units, files) if not os.path.exists(f)
                and (a.upto is None or u["id"] <= a.upto)]
        print(f"{len(units) - len(todo)} cached, {len(todo)} to render", flush=True)
        t0 = time.time()
        for n, (u, f) in enumerate(todo, 1):
            t = time.time()
            audio = synth(u["text"], pid, u["speed"], a.steps, a.seed, a.engine, a.language)
            tmp = f + ".part"
            open(tmp, "wb").write(audio); os.replace(tmp, f)
            print(f"[{n}/{len(todo)}] #{u['id']} {u['mood']} x{u['speed']} "
                  f"{time.time()-t:.0f}s  {u['text'][:60]}", flush=True)
    dur = assemble(units, files, os.path.join(a.out, "narration.wav"), a.upto)
    print(f"assembled {dur/60:.1f} min -> {a.out}/narration.wav")


if __name__ == "__main__":
    sys.exit(main())
