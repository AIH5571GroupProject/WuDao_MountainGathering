import { KendoCloud } from './KendoCloud';
import type { MartialFilmId } from './martialShots';

/** Kendo's 2.2-unit anatomy, cylindrical garments and lit moss/sage palette. */
export function makePractitioner(id:MartialFilmId, role:number) {
  const light=role%2===1, tone=light?.45:.075;
  const body=new KendoCloud(621+role*51), trim=new KendoCloud(529+role);
  // Jacket: narrow waist, square shoulders, overlapping lapels, no spherical belly.
  body.tube([0,.04,0],[0,.75,0],.205,.275,1500,tone,.18);
  body.box([0,.70,0],.52,.13,.25,220,tone);
  body.tube([0,.76,0],[0,.90,0],.12,.095,180,.36,.15);
  body.ellipsoid([0,1.045,.015],[.116,.153,.105],700,.36,.145);
  // Shaolin is bald. The other chapters have a fitted short-hair cap, never a topknot.
  if(id!=='shaolin')body.ellipsoid([0,1.155,-.012],[.112,.048,.101],220,.08,.13);
  const sash=id==='taekwondo'?.08:light?.12:.62;
  if(id!=='wingchun')trim.tube([0,.005,0],[0,id==='shaolin'?.15:.10,0],.214,.214,320,sash,.16);
  if(id==='taekwondo')for(const side of [-1,1])trim.tube([side*.18,.76,.14],[0,.40,.19],.018,.015,180,light?.12:.49,.12);
  if(id==='shaolin'){
    trim.tube([-.22,.74,.135],[.15,.26,.20],.022,.018,300,light?.16:.49,.12);
    trim.tube([.22,.74,.135],[.09,.55,.18],.022,.018,120,light?.16:.49,.12);
  }
  if(id==='wingchun'){
    trim.tube([0,.75,0],[0,.85,0],.125,.12,230,light?.14:.32,.13);
    trim.tube([0,.12,.21],[0,.76,.22],.011,.011,230,light?.17:.43,.115);
    for(let i=0;i<4;i++)trim.tube([-.035,.66-i*.12,.22],[.035,.66-i*.12,.22],.012,.012,48,light?.12:.55,.11);
    body.tube([0,-.29,0],[0,.05,0],.245,.205,520,tone+.025,.16);
  }
  for(const side of [-1,1]){
    // Directional folds are sampled with Kendo's lit tones, leaving paper between fine dots.
    for(let pleat=0;pleat<3;pleat++)for(let j=0;j<75;j++){
      const t=j/74,x=side*(.05+pleat*.05)*(1+t*.2);
      body.dot(x,.13+t*.5,.19-.045*t,Math.min(.77,tone+.15+pleat*.035),.12);
    }
  }
  if(id==='shaolin'){
    // Split robe skirt, below a clear belt; staff remains a separate moving part.
    body.tube([-.115,-.30,0],[-.11,.045,0],.16,.13,430,tone+.035,.17);
    body.tube([.115,-.30,0],[.11,.045,0],.16,.13,430,tone+.035,.17);
  }
  if(id==='taekwondo'){
    // Two restrained black-green belt ends, rather than coloured torso armour.
    trim.tube([-.07,.04,.23],[-.11,-.22,.26],.018,.014,130,.08,.12);
    trim.tube([.07,.04,.23],[.14,-.18,.25],.018,.014,130,.08,.12);
  }
  const limb=new KendoCloud(871+role), trouser=new KendoCloud(901+role),calf=new KendoCloud(931+role);
  limb.tube([0,0,0],[0,1,0],.108,.082,620,tone,.17);
  trouser.tube([0,0,0],[0,1,0],.11,id==='taekwondo'?.135:.115,780,tone+.03,.17);
  calf.tube([0,0,0],[0,1,0],.12,id==='shaolin'?.065:.115,700,tone+.03,.16);
  if(id==='shaolin')for(let i=0;i<5;i++)calf.tube([0,.70+i*.055,0],[0,.72+i*.055,0],.074,.074,45,.23,.12);
  const hand=new KendoCloud(457+role);hand.tube([0,-.05,0],[0,.055,.02],.055,.045,150,.36,.13);
  const foot=new KendoCloud(508+role);foot.tube([0,-.025,-.035],[0,-.025,.13],.06,.055,230,id==='taekwondo'?.22:.11,.13);
  const pole=new KendoCloud(638);pole.tube([0,0,0],[0,1,0],.023,.018,720,.17,.15);
  const trimGeometry=trim.build(.85);
  if(id==='taekwondo'){
    const positions=trimGeometry.getAttribute('position'),bend=trimGeometry.getAttribute('aBend');
    for(let i=0;i<positions.count;i++)if(positions.getY(i)<0)bend.setX(i,.18*Math.min(1,-positions.getY(i)/.22)**2);
  }
  return {body:body.build(.85),accent:trimGeometry,limb:limb.build(.85),trouser:trouser.build(.85),calf:calf.build(.85),hand:hand.build(.85),foot:foot.build(.85),staff:pole.build(.85)};
}
