// Set for "Sliced bread": downtown street + grocery (used as the bakery) + workshop at x = 12, plus NEW props:
// the bread slicer (hero object), loaves / slices, fire + smoke, charred remains, blueprints.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import type {Tod} from '../../engine/look/look';
import {lookToon} from '../../engine/look/look';
import {useMats, Set, type Mats} from '../../engine/kits/grocery/store';
import {Town} from '../../engine/kits/downtown/town';
import {ThingsView} from '../../engine/kits/downtown/street';
import {shotAt, SHOT_REAL, pop} from '../../engine/core/clock';
import type {Stage} from './stage';
export const AUDIO: {voice: string | null; bed: string | null} = {voice: '02_sliced_bread/voice.mp3', bed: null};
export const useSetData = () => useMats();
type P = {d: Mats; f: number; st: Stage; cam: THREE.Vector3; vel: (THREE.Vector3 | null)[]; tod: Tod};

// ---------- materials (flat toon, same style as the kit) ----------
const mk = (c: string) => lookToon({color: c});
const MT = {
  crust: mk('#c8803a'), crustD: mk('#9a5a24'), crumb: mk('#f6e2b0'), steel: mk('#aeb8c2'), steelD: mk('#5c6672'), iron: mk('#3a3f4a'), wood: mk('#9a6234'), woodD: mk('#6a3f20'),
  red: mk('#c8432a'), teal: mk('#2f7f86'), brass: mk('#e0a93a'), char: mk('#2a2220'), ash: mk('#5a504c'), paper: mk('#f4ecd6'), blue: mk('#3a5f9a'),
};
const flameTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d')!;
  const fl = (col: string, k: number) => { g.fillStyle = col; g.beginPath(); g.moveTo(64, 256 - 8); g.bezierCurveTo(64 - 70 * k, 190, 64 - 40 * k, 120, 64, 256 - 250 * k); g.bezierCurveTo(64 + 40 * k, 120, 64 + 70 * k, 190, 64, 256 - 8); g.fill(); };
  fl('#d8431e', 1); fl('#f58a24', 0.74); fl('#ffd34a', 0.46); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const smokeTex = (() => { if (typeof document === 'undefined') return null as any; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(70,64,62,0.95)'); r.addColorStop(1, 'rgba(70,64,62,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const FM = new THREE.MeshBasicMaterial({map: flameTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false});
const SM = new THREE.MeshBasicMaterial({map: smokeTex, transparent: true, depthWrite: false, fog: false, opacity: 0.8});
const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), plane = new THREE.PlaneGeometry(1, 1), sph = new THREE.SphereGeometry(0.5, 16, 12);
const B: React.FC<{m: THREE.Material; p: [number, number, number]; s: [number, number, number]; r?: [number, number, number]; g?: THREE.BufferGeometry}> = ({m, p, s, r, g}) =>
  <mesh geometry={g ?? box} material={m} position={p} scale={s} rotation={r} castShadow receiveShadow />;

// ---------- Loaf + slices ----------
export const Loaf: React.FC<{p: [number, number, number]; n?: number; gap?: number; ry?: number}> = ({p, n = 0, gap = 0.03, ry = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    {n === 0 ? <>
      <B m={MT.crust} p={[0, 0.09, 0]} s={[0.46, 0.18, 0.2]} /><B m={MT.crust} p={[0, 0.16, 0]} s={[0.4, 0.1, 0.17]} g={sph} /><B m={MT.crustD} p={[0, 0.2, 0]} s={[0.3, 0.012, 0.012]} r={[0, 0, 0.25]} />
    </> : Array.from({length: n}, (_, i) => <group key={i} position={[-0.23 + i * (0.46 / n) + gap * i * 0.5, 0, 0]}>
      <B m={MT.crumb} p={[0, 0.09, 0]} s={[0.03, 0.16, 0.18]} /><B m={MT.crust} p={[0, 0.17, 0]} s={[0.032, 0.05, 0.19]} />
    </group>)}
  </group>);

// ---------- the SLICER: the hero object. wooden base, steel frame, row of blades that saw up/down, conveyor, hopper, crank wheel ----------
export const Slicer: React.FC<{p: [number, number, number]; f: number; sc?: number; ry?: number; run?: number; charred?: number; shine?: number}> = ({p, f, sc = 1, ry = 0, run = 1, charred = 0, shine = 1}) => {
  const body = charred > 0.5 ? MT.char : MT.teal, steel = charred > 0.5 ? MT.ash : MT.steel, wood = charred > 0.5 ? MT.char : MT.wood, wheel = (f * 0.18 * run) % 6.283;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={sc}>
      <B m={wood} p={[0, 0.06, 0]} s={[1.0, 0.12, 0.5]} />
      <B m={body} p={[0, 0.3, 0]} s={[0.9, 0.3, 0.42]} />
      <B m={MT.iron} p={[0, 0.5, 0.2]} s={[0.92, 0.06, 0.06]} /><B m={MT.iron} p={[0, 0.5, -0.2]} s={[0.92, 0.06, 0.06]} />
      <B m={MT.iron} p={[-0.43, 0.75, 0]} s={[0.05, 0.5, 0.42]} /><B m={MT.iron} p={[0.43, 0.75, 0]} s={[0.05, 0.5, 0.42]} />
      <B m={MT.iron} p={[0, 1.02, 0]} s={[0.92, 0.07, 0.42]} />
      {/* blades: a row of thin steel plates moving up and down in a saw rhythm */}
      {charred < 0.5 ? Array.from({length: 9}, (_, i) => <B key={i} m={steel} p={[-0.32 + i * 0.08, 0.72 + Math.sin(f * 0.5 * run + i * 1.3) * 0.045 * run, 0]} s={[0.012, 0.42, 0.34]} />)
        : Array.from({length: 9}, (_, i) => <B key={i} m={steel} p={[-0.32 + i * 0.08, 0.66 - (i % 3) * 0.04, 0]} s={[0.012, 0.3 - (i % 2) * 0.1, 0.3]} r={[0, 0, (i % 4 - 1.5) * 0.12]} />)}
      {/* hopper (where the loaf goes in) + exit belt */}
      <B m={MT.red} p={[-0.7, 0.46, 0]} s={[0.34, 0.24, 0.4]} /><B m={MT.iron} p={[0.72, 0.42, 0]} s={[0.5, 0.05, 0.3]} />
      {[0, 1, 2, 3, 4].map((i) => <B key={i} m={MT.steelD} p={[0.5 + ((i * 0.1 + f * 0.004 * run) % 0.5), 0.46, 0]} s={[0.015, 0.02, 0.28]} />)}
      {/* crank wheel with a brass hub */}
      <group position={[0.45, 0.35, 0.24]} rotation={[0, 0, wheel]}><B m={MT.brass} g={cyl} p={[0, 0, 0]} s={[0.26, 0.04, 0.26]} r={[Math.PI / 2, 0, 0]} />
        {[0, 1, 2, 3].map((i) => <B key={i} m={MT.iron} p={[0, 0, 0.03]} s={[0.3, 0.025, 0.02]} r={[0, 0, i * Math.PI / 4]} />)}</group>
      {charred < 0.5 && shine > 0 && <B m={MT.brass} p={[0, 1.075, 0]} s={[0.2, 0.05, 0.12]} />}
    </group>);
};

// ---------- Fire + smoke ----------
export const Fire: React.FC<{p: [number, number, number]; f: number; k: number; cam: THREE.Vector3}> = ({p, f, k, cam}) => {
  if (k <= 0.01) return null;
  const ry = Math.atan2(cam.x - p[0], cam.z - p[2]);
  return (<group position={p} rotation={[0, ry, 0]}>
    {Array.from({length: 9}, (_, i) => { const fl = 0.8 + 0.25 * Math.sin(f * 0.6 + i * 2.1), h = (0.5 + (i % 3) * 0.28) * k * fl;
      return <mesh key={i} geometry={plane} material={FM} position={[(i - 4) * 0.16, h * 0.5, 0.02 * i]} scale={[0.5 * k + 0.05, h * 1.15, 1]} />; })}
    {Array.from({length: 6}, (_, i) => { const t = ((f * 0.012 + i / 6) % 1); return <mesh key={'s' + i} geometry={plane} material={SM} position={[Math.sin(i * 2.4 + t * 3) * 0.25, 0.6 + t * 1.9, -0.05]} scale={[(0.35 + t * 0.9) * Math.min(1, k * 1.4), (0.35 + t * 0.9) * Math.min(1, k * 1.4), 1]} />; })}
  </group>);
};

// ---------- blueprint sheets ----------
const Sheet: React.FC<{p: [number, number, number]; ry?: number; rz?: number; burnt?: boolean}> = ({p, ry = 0, rz = 0, burnt}) =>
  <mesh geometry={plane} material={burnt ? MT.char : MT.paper} position={p} rotation={[-Math.PI / 2 + 0.0, 0, ry + rz]} scale={[0.36, 0.26, 1]} receiveShadow />;

const D = (s: string) => SHOT_REAL[s];
export const SetBefore: React.FC<P> = ({d, f, st, cam, tod}) => {
  const sh = shotAt(f), x = st.extra, t = f / 30;
  const fireK = x.includes('fire') ? Math.min(1, sh.lf / 50) * (sh.lf > 150 ? Math.max(0, 1 - (sh.lf - 150) / 40) : 1) : 0;
  return (<>
    <Set m={d} f={f} /><Town tod={tod} />
    <ThingsView t={st.things} f={f} cam={cam} />
    {/* workshop bench (x 11.4): the machine, blueprints, loaf */}
    {x.includes('bench') && <>
      <Slicer p={[11.75, 0.92, -1.1]} f={f} sc={0.95} run={x.includes('run') ? 1 : 0.15} charred={x.includes('charred') ? 1 : 0} />
      {!x.includes('noprint') && [[10.7, -0.95, 0.2], [10.95, -1.2, -0.3], [10.6, -1.25, 0.5]].map((q, i) => <Sheet key={i} p={[q[0], 0.935, q[1]]} rz={q[2]} burnt={x.includes('charred')} />)}
      {x.includes('loaf') && <Loaf p={[10.55, 0.92, -0.85]} />}
    </>}
    {x.includes('fire') && <Fire p={[11.75, 0.95, -0.62]} f={f} k={fireK} cam={cam} />}
    {x.includes('ash') && <>{Array.from({length: 7}, (_, i) => <B key={i} m={MT.ash} p={[10.4 + i * 0.36, 0.935, -1.05 + (i % 3) * 0.12]} s={[0.2, 0.025, 0.14]} r={[0, i, 0]} />)}</>}
    {/* bakery counter (grocery, counter at x -2.4 z 1.6, top y 1.05) */}
    {x.includes('counter') && <>
      <Slicer p={[-2.0, 1.05, 1.55]} f={f} sc={0.8} run={x.includes('cutting') ? 1 : 0.1} />
      <Loaf p={[-3.0, 1.05, 1.55]} n={0} />
      {x.includes('slices') && <Loaf p={[-1.25, 1.07, 1.55]} n={11} />}
      {x.includes('rack') && <><Loaf p={[-3.3, 1.07, 1.7]} n={10} /><Loaf p={[-3.3, 1.07, 1.45]} n={9} /></>}
    </>}
    {/* machines on the sidewalk (orders) */}
    {x.includes('machines') && [[2.0, 5.3], [4.3, 5.2], [10.9, 5.0]].map((q, i) => <Slicer key={i} p={[q[0], 0, q[1]]} f={f + i * 7} sc={1.0} run={1} ry={0.2 - i * 0.2} />)}
    {x.includes('endloaf') && <><B m={MT.woodD} p={[2.9, 0.3, 6.4]} s={[0.8, 0.6, 0.5]} /><Loaf p={[2.9, 0.6, 6.4]} n={12} /><Loaf p={[2.55, 0.6, 6.4]} n={0} ry={0.3} /></>}
  </>);
};
export const SetAfter: React.FC<P> = () => null;
export {pop, D};
