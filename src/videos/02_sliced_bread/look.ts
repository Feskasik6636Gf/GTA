// Light per beat: workshop = practical-lit interior, street = day, last beat = golden hour.
import type {Tod} from '../../engine/look/look';
import {SHOT_REAL as R} from './timeline';
export const TOD: [number, Tod][] = [[0, 'workshop'], [R.laugh, 'day'], [R.fire, 'workshop'], [R.bakers, 'day'], [R.bench, 'indoor'], [R.orders, 'day'], [R.end, 'golden']];
// the workshop (x = 12) is lit by its own lamp
export const INTERIOR = {shots: ['forge', 'jeweler', 'fire', 'again'], centre: [12, 0.8] as [number, number], pool: [11.6, 0, -0.2] as [number, number, number],
  lamp: [11.6, 2.95, 0.4] as [number, number, number], lampPt: [11.6, 2.9, 0.4] as [number, number, number], cool: [12, 2.2, 3.6] as [number, number, number], warm: [12, 2.7, 0.8] as [number, number, number]};
export const MOOD = (_f: number) => 0;

// v2 brightness (measured vs the reference: ours 42 / ref 55): exposure per time of day + stronger workshop light
export const EV: Record<string, number> = {day: 1.6, indoor: 1.6, golden: 1.3, workshop: 1.6};
export const INTERIOR_GAIN = 2.8;
