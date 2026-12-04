# Expressive narrator for VoiceStudio / OmniVoice

Озвучка обычного сценария «с подачей» поверх уже запущенного бэкенда VoiceStudio.
Ничего в проекте VoiceStudio не меняется: скрипт говорит с ним только через HTTP API.

- Исходный текст **не меняется** (проверка при запуске) и **теги не добавляются**.
- Для каждой фразы определяется настроение (по смыслу, знакам препинания, длине,
  соседним фразам) → **темп** и **паузы**. Движок OmniVoice по умолчанию эмоций не принимает;
  это максимум, что он умеет без чтения тегов вслух.
- Результат каждой фразы кэшируется: прерванный рендер продолжается с того же места.
- `--plain` — обычная озвучка без «режиссуры».

```bash
PY=/path/to/VoiceStudio/.venv/bin/python
$PY expressive_narrator.py plan   scripts/what_if_memories.txt --out out        # только план (plan.md)
$PY expressive_narrator.py render scripts/what_if_memories.txt --out out --voice Quentin1 --steps 16
$PY expressive_narrator.py assemble scripts/what_if_memories.txt --out out --voice Quentin1 --upto 60
```

`--steps 16` быстро (на CPU ~13 с работы на 1 с звука), `--steps 32` — лучшее качество.
Для настоящих эмоций нужен другой движок (IndexTTS2 / CosyVoice 3 / VoxCPM2) через `--engine`.
