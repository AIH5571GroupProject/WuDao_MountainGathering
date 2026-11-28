import { describe,it,expect } from 'vitest';
import {martialBeat} from '../src/mountain/inkMotion';
describe('four-stage martial timing',()=>{
 it('reserves 28/12/15/45 percent for preparation, strike, hold and recovery',()=>{
  expect(martialBeat(.14,1).stage).toBe('prepare');expect(martialBeat(.34,1).stage).toBe('strike');
  expect(martialBeat(.47,1).stage).toBe('hold');expect(martialBeat(.8,1).stage).toBe('recover');
 });
 it('keeps the complete apex fixed and returns without a loop jump',()=>{
  expect(martialBeat(.401,1).extension).toBe(1);expect(martialBeat(.549,1).extension).toBe(1);
  expect(martialBeat(.99999,1).extension).toBeCloseTo(martialBeat(0,1).extension,4);
 });
 it('accelerates release and delays the responding fighter',()=>{
  expect(martialBeat(.31,1).extension).toBeGreaterThan(.8);
  expect(martialBeat(.31,1,.12).stage).toBe('prepare');
  expect(martialBeat(.47,1).burst).toBe(false);
 });
});
