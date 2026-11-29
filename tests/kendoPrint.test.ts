import {describe,it,expect} from 'vitest';
import {makePractitioner} from '../src/mountain/practitionerGeometry';
import {makeBoxingFigure} from '../src/mountain/boxingGeometry';
import {kendoPrintMaterial} from '../src/mountain/kendoPrint';
describe('Kendo-derived print figures',()=>{
 it('uses the Kendo attributes and green tonal range rather than uniform ink or red/blue blocks',()=>{
  for(const g of [makePractitioner('taekwondo',0).body,makePractitioner('taekwondo',1).body,makeBoxingFigure('speed').body]){
   const c=g.getAttribute('color');let min=1,max=0;
   for(let i=0;i<c.count;i++){expect(c.getY(i)).toBeGreaterThanOrEqual(c.getX(i));min=Math.min(min,c.getY(i));max=Math.max(max,c.getY(i));}
   expect(max-min).toBeGreaterThan(.15);expect(g.getAttribute('aSize')).toBeTruthy();expect(g.getAttribute('aSeed')).toBeTruthy();expect(g.getAttribute('aBend')).toBeTruthy();
   expect(c.count).toBeGreaterThan(2200);g.dispose();
  }
 });
 it('preserves circular feathering and transparent layering from the approved Kendo shader',()=>{
  const m=kendoPrintMaterial();expect(m.depthWrite).toBe(false);expect(m.uniforms.uLimit.value).toBe(5.4);
  expect(m.fragmentShader).toContain('if (d >= 1.) discard');expect(m.fragmentShader).toContain('smoothstep(.22, 1., d)');m.dispose();
 });
});
