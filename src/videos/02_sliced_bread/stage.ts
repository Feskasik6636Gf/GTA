// Staging for "Sliced bread". Positions: workshop x 12 (bench at 11.4,-1.1), street sidewalk z ~7.4 (bakery x -9.6..-4.1),
// grocery = bakery interior (counter x -2.4, z 1.6, baker stands behind it at z ~0.8).
import {TOTAL, shotAt, W, type V3} from '../../engine/core/clock';
import {autoGaze} from '../../engine/core/staging';
import {PersonP, seq} from '../../engine/chars/rig';
import type {CarP, MeterP, Things} from '../../engine/kits/downtown/street';
import type {CartP} from '../../engine/kits/grocery/store';
export {TOTAL, shotAt};
export type Stage = {people: PersonP[]; carts: CartP[]; extra: string[]; cars: CarP[]; meters: MeterP[]; things: Things; clock: number; nStoryCars: number};
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));
export function stage(f: number): Stage {
  const s = shotAt(f), lf = s.lf, P: PersonP[] = [], K: CarP[] = [], Mt: MeterP[] = [], T: Things = {}, X: string[] = [];
  const R = 'magee';   // Rohwedder
  switch (s.name) {
    case 'forge':   // 0-5.7 s: he works on the machine, two men laugh at him
      X.push('bench', 'run');
      P.push({who: R, p: [11.4, 0, -0.35], ...seq(lf, [[0, 'think', 'neutral'], [60, 'talk', 'worried']])});
      P.push({who: 'banker', p: [12.9, 0, 0.7], ...seq(lf, [[0, 'idle', 'smug'], [50, 'bounce', 'grin']])});
      P.push({who: 'shopper2', p: [10.4, 0, 0.9], ...seq(lf, [[0, 'idle', 'smirk'], [70, 'bounce', 'grin']])});
      break;
    case 'jeweler':   // 5.7-10.4: jeweler from Iowa, dreams of sliced bread
      X.push('bench', 'loaf', 'run');
      P.push({who: R, p: [11.5, 0, -0.3], ...seq(lf, [[0, 'talk', 'neutral'], [60, 'think', 'happy'], [105, 'present', 'proud']]), gaze: 'cam'});
      break;
    case 'laugh':   // 10.4-14.3: street, everyone laughs
      P.push({who: R, p: [6.0, 0, 7.3], ...seq(lf, [[0, 'talk', 'worried'], [60, 'shrug', 'sad']])});
      P.push({who: 'banker', p: [7.3, 0, 7.5], ...seq(lf, [[0, 'point', 'smug'], [40, 'bounce', 'grin']])});
      P.push({who: 'preacher', p: [4.8, 0, 7.5], ...seq(lf, [[0, 'cross', 'smug'], [50, 'point', 'angry']])});
      P.push({who: 'shopper2', p: [8.4, 0, 7.4], ...seq(lf, [[0, 'bounce', 'grin'], [70, 'point', 'smirk']])});
      break;
    case 'fire':   // 14.3-21.5: fire in the workshop, ashes
      X.push('bench', 'fire', 'run');
      if (lf > 150) { X.splice(X.indexOf('run'), 1); X.push('charred', 'ash'); }
      P.push({who: R, p: [13.0, 0, 0.6], ...seq(lf, [[0, 'talk', 'shock'], [60, 'cheer', 'shock'], [150, 'slump', 'sad']]), gaze: [11.75, 1, -0.7]});
      break;
    case 'again':   // 21.5-22.9: he starts over
      X.push('bench', 'run', 'noprint');
      P.push({who: R, p: [11.4, 0, -0.35], ...seq(lf, [[0, 'tired', 'tired'], [14, 'eureka', 'proud']]), gaze: 'cam'});
      T.bulb = {p: [11.4, 2.3, -0.2], k: Math.min(1, lf / 12)};
      break;
    case 'bakers':   // 22.9-29.4: bakers laugh: "it will go stale"
      P.push({who: R, p: [-4.2, 0, 7.4], ...seq(lf, [[0, 'present', 'worried'], [80, 'slump', 'sad']])});
      P.push({who: 'baker', p: [-5.8, 0, 7.2], ...seq(lf, [[0, 'cross', 'smug'], [40, 'bounce', 'grin']])});
      P.push({who: 'man', p: [-7.2, 0, 7.5], ...seq(lf, [[0, 'cross', 'fake'], [60, 'point', 'smug']])});
      P.push({who: 'shopper2', p: [-8.5, 0, 7.4], ...seq(lf, [[0, 'idle', 'smirk'], [50, 'bounce', 'grin']])});
      break;
    case 'doors': {   // 29.4-34.2: three refusals, he walks from door to door (west)
      const t = lf / s.len, x = lerp(-3.0, -9.3, t);
      P.push({who: R, p: [x, 0, 8.2], act: 'tiredWalk', expr: 'sad', dir: -1, pace: 0.8});
      P.push({who: 'baker', p: [-6.0, 0, 5.8], ...seq(lf, [[0, 'idle', 'neutral'], [18, 'shrug', 'fake']])});
      P.push({who: 'man', p: [-8.2, 0, 5.9], ...seq(lf, [[0, 'idle', 'neutral'], [58, 'cross', 'angry']])});
      P.push({who: 'banker', p: [-10.6, 0, 5.9], ...seq(lf, [[0, 'idle', 'neutral'], [100, 'point', 'smug']])});
      break; }
    case 'bench':   // 34.2-43.2: 1928, a brave baker tries the machine
      X.push('counter', 'cutting');
      if (lf > 150) X.push('slices');
      P.push({who: 'youngman', p: [-3.1, 0, 0.8], ...seq(lf, [[0, 'talk', 'worried'], [70, 'cheer', 'surprised'], [150, 'present', 'proud']]), gaze: 'cam'});
      P.push({who: R, p: [-0.7, 0, 0.9], ...seq(lf, [[0, 'present', 'proud'], [150, 'wave', 'happy']])});
      break;
    case 'buy':   // 43.2-46.9: housewives buy everything
      X.push('counter', 'slices', 'rack');
      P.push({who: 'youngman', p: [-3.1, 0, 0.8], act: 'cheer', expr: 'grin', gaze: 'cam'});
      P.push({who: 'woman', p: [-1.0, 0, 1.1], ...seq(lf, [[0, 'idle', 'surprised'], [30, 'bounce', 'happy']]), basket: true});
      P.push({who: 'shopper', p: [0.4, 0, 1.2], ...seq(lf, [[0, 'idle', 'surprised'], [45, 'cheer', 'happy']]), basket: true});
      P.push({who: 'grandma', p: [1.7, 0, 1.2], ...seq(lf, [[0, 'idle', 'smug'], [40, 'bounce', 'happy']])});
      break;
    case 'orders':   // 46.9-53.6: the sneering bakers now order machines
      X.push('machines');
      P.push({who: R, p: [6.6, 0, 7.0], ...seq(lf, [[0, 'proud', 'proud'], [80, 'wave', 'happy']]), gaze: 'cam'});
      P.push({who: 'baker', p: [4.9, 0, 7.2], ...seq(lf, [[0, 'point', 'happy'], [60, 'bounce', 'happy']])});
      P.push({who: 'man', p: [8.4, 0, 7.3], ...seq(lf, [[0, 'shrug', 'fake'], [60, 'cheer', 'grin']])});
      P.push({who: 'banker', p: [9.6, 0, 7.6], ...seq(lf, [[0, 'idle', 'worried'], [70, 'present', 'happy']])});
      break;
    case 'ban': {   // 53.6-63.1: ban -> protest
      const pl = lf > 110;
      P.push({who: 'woman', p: [4.5, 0, 7.3], ...seq(lf, [[0, 'idle', 'sad'], [110, 'cheer', 'rage']])});
      P.push({who: 'shopper', p: [5.5, 0, 7.5], ...seq(lf, [[0, 'idle', 'worried'], [120, 'cheer', 'angry']])});
      P.push({who: 'grandma', p: [6.5, 0, 7.4], ...seq(lf, [[0, 'tired', 'sad'], [130, 'point', 'angry']])});
      P.push({who: 'kid', p: [3.7, 0, 7.6], ...seq(lf, [[0, 'idle', 'sad'], [115, 'bounce', 'rage']])});
      P.push({who: 'cop', p: [7.5, 0, 7.4], ...seq(lf, [[0, 'cross', 'smug'], [120, 'shrug', 'worried']])});
      if (pl) T.placards = [{p: [4.5, 1.8, 7.0], text: 'ВЕРНИТЕ ХЛЕБ!', tilt: 0.1}, {p: [5.5, 1.75, 7.2], text: 'НАРЕЗАННЫЙ!', tilt: -0.1}, {p: [3.7, 1.4, 7.3], text: 'ХОТИМ!', tilt: 0.08}];
      break; }
    case 'end':   // 63.1-69.5: golden hour, a slice of bread
      X.push('endloaf');
      P.push({who: 'kid', p: [3.7, 0, 6.8], ...seq(lf, [[0, 'idle', 'happy'], [60, 'cheer', 'grin']])});
      P.push({who: R, p: [1.7, 0, 6.9], ...seq(lf, [[0, 'proud', 'proud'], [90, 'wave', 'happy']]), gaze: 'cam'});
      break;
  }
  autoGaze(P, Mt);
  return {people: P, carts: [], extra: X, cars: K, meters: Mt, things: T, clock: 12, nStoryCars: 0};
}
