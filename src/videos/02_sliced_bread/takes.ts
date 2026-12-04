// Camera: one continuous take per beat (push-ins on the narration, pull-backs to reveal).
import {K, type Take, type Kick, type Whip, type Flash, type Props} from '../../engine/camera/takes_api';
import {SHOT_REAL as R} from './timeline';
export const PROPS: Props = {
  slicerW: [[11.75, 1.4, -1.1], [0.55, 0.5, 0.3]],
  fireW: [[11.75, 1.3, -0.8], [0.8, 0.8, 0.3]],
  slicerB: [[-2.0, 1.5, 1.55], [0.6, 0.5, 0.3]],
  loafEnd: [[2.9, 1.0, 6.4], [0.6, 0.4, 0.3]],
};
const A = (s: string, o: number) => R[s] + o;
export const TAKES: Take[] = [
  {name: 'forge', keys: [K(R.forge, 'prop:slicerW', 'MS', 15, 6, 52, {push: 1.08}), K(A('forge', 2.2), 'arms:magee', 'MCU', 0, 4, 54, {move: 'pullpush', lead: 0.2, dur: 0.9, push: 1.05})]},
  {name: 'jeweler', keys: [K(R.jeweler, 'magee', 'MS', 12, 4, 52, {push: 1.07}), K(A('jeweler', 2.5), 'arms:magee', 'MCU', -15, 3, 52, {move: 'arc', lead: 0.2, dur: 0.9, push: 1.05})]},
  {name: 'laugh', keys: [K(R.laugh, ['magee', 'banker', 'shopper2'], 'FS', 10, 8, 50, {push: 1.05}), K(A('laugh', 1.9), 'magee', 'MCU', 0, 3, 38, {move: 'pullpush', lead: 0.3, dur: 0.8, push: 1.06})]},
  {name: 'fire', keys: [K(R.fire, 'prop:fireW', 'MS', 8, 8, 52, {push: 1.1}), K(A('fire', 3.0), 'prop:fireW', 'MS', 0, 6, 58, {move: 'pullpush', lead: 0.3, dur: 1.2}), K(A('fire', 5.6), 'magee', 'MCU', 6, 2, 52, {move: 'dolly', lead: 0.3, dur: 1.0, push: 1.06})]},
  {name: 'again', keys: [K(R.again, 'arms:magee', 'MCU', 0, 2, 52, {push: 1.09})]},
  {name: 'bakers', keys: [K(R.bakers, ['baker', 'man', 'shopper2'], 'FS', -12, 8, 50, {push: 1.05}), K(A('bakers', 2.6), 'baker', 'MCU', 6, 3, 38, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05}), K(A('bakers', 4.8), 'magee', 'MCU', -8, 2, 38, {move: 'pullpush', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'doors', keys: [K(R.doors, ['magee', 'baker'], 'FS', 0, 26, 56, {push: 1.05}), K(A('doors', 1.8), ['magee', 'man'], 'FS', 0, 26, 56, {move: 'pan', lead: 0.3, dur: 0.9}), K(A('doors', 3.4), ['magee', 'banker'], 'FS', 0, 26, 56, {move: 'pan', lead: 0.3, dur: 0.9})]},
  {name: 'bench', keys: [K(R.bench, 'youngman', 'MS', 170, 4, 50, {push: 1.06}), K(A('bench', 3.2), 'prop:slicerB', 'MS', 190, 10, 50, {move: 'pullpush', lead: 0.3, dur: 0.9, push: 1.08}), K(A('bench', 6.4), ['youngman', 'magee'], 'FS', 180, 6, 56, {move: 'pullpush', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'buy', keys: [K(R.buy, ['woman', 'shopper', 'grandma'], 'FS', 180, 8, 56, {push: 1.06}), K(A('buy', 1.9), 'shopper', 'MCU', 190, 3, 48, {move: 'arc', lead: 0.3, dur: 0.8, push: 1.05})]},
  {name: 'orders', keys: [K(R.orders, ['baker', 'magee', 'man'], 'FS', 0, 8, 50, {push: 1.04}), K(A('orders', 2.7), 'magee', 'MCU', 6, 3, 38, {move: 'pullpush', lead: 0.3, dur: 0.9, push: 1.06}), K(A('orders', 5.0), ['magee', 'man', 'banker'], 'FS', -8, 8, 50, {move: 'pullpush', lead: 0.3, dur: 0.9})]},
  {name: 'ban', keys: [K(R.ban, ['woman', 'shopper', 'grandma'], 'FS', 0, 8, 56, {push: 1.05}), K(A('ban', 4.4), ['woman', 'shopper', 'grandma'], 'MS', 0, 6, 56, {move: 'pullpush', lead: 0.3, dur: 0.9, push: 1.05}), K(A('ban', 7.4), 'shopper', 'MCU', 6, 3, 38, {move: 'arc', lead: 0.3, dur: 0.9, push: 1.05})]},
  {name: 'end', keys: [K(R.end, 'kid', 'MS', 8, 6, 46, {push: 1.06}), K(A('end', 2.6), ['magee', 'kid'], 'MS', 0, 6, 50, {move: 'pullpush', lead: 0.3, dur: 1.0}), K(A('end', 4.9), ['magee', 'kid', 'prop:loafEnd'], 'FS', 0, 10, 54, {move: 'pullpush', lead: 0.3, dur: 1.2})]},
];
export const KICKS: Kick[] = [];
export const WHIPS: Whip[] = [];
export const FLASHES: Flash[] = [{t: R.again + 0.5, a: 0.45}];
