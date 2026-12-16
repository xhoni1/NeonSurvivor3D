import { E, P, G, V, ctx, rnd, TAU, hurt, kill, vibe } from './core';
import { addShock } from './scene';
import { strikePillar } from './weapons';
import { snd } from './audio';
import { startQueen } from './claws';
import { startSwordUlt } from './sword';
import { startVoidUlt } from './abyss';
import { startSpaceUlt } from './space';
import { startDustUlt } from './dust';
import { startShrineUlt } from './shrine';
import { startMiaUlt } from './mia';
import { startAethUlt } from './aethora';
import { startReaperUlt } from './reaper';
import { startParagonUlt } from './paragon';
import { startNullstarUlt } from './nullstar';
import { animPose, animStop, animZoom } from './anim';
import { lensPulse } from './vfx';

export const UD = [
  { id: 0, n: 'Neon Slash', c: 0x35e8ff, d: 'Strike nearby enemies instantly. Two neon echoes zigzag across the arena and reunite at your feet in a brilliant split slash.' },
  { id: 1, n: 'Orbital Strike', c: 0xffffff, d: 'Three orbiting prisms guide a barrage of light pillars. Their beams converge at your feet for a double-strength blast that sends a shockwave across the arena.' },
  { id: 2, n: 'Void Collapse', c: 0xa05bff, d: 'A black hole drags everything in, then collapses in a blast.' },
  { id: 3, n: 'Celestial Ascension', c: 0xe9e1ff, d: 'Grow wings, become invulnerable and rain pillars of light.' },
  { id: 13, n: 'Serrated Cataclysm', c: 0x6a8cff, d: 'Diamond frames lock onto every enemy, serrated blades hunt them down one after another, then a colossal ring saw lands, grinds across the arena and everything shatters into crystal.' },
  { id: 15, n: 'Awakening', c: 0xb4c0d8, d: 'The Null Star opens its eye above you. Four black holes pull enemies inward in turn. When the eye closes, the star crashes down and the sky bursts outward.' },
  { id: 14, n: 'Null Erase', c: 0x8ea0c8, d: 'A silent line sweeps through the ink silhouettes of your enemies. The arena folds to a hairline at your feet, then tears open in a final blast.' },
  { id: 12, n: 'Midnight', c: 0x20e070, d: 'Soul Harvest Storm. Every enemy on screen has its soul ripped out at once. Thousands of souls spiral up into a tornado above you while it drains and holds everything, then it slams down as one giant blast with a banshee scream and hunting spirits.' },
  { id: 11, n: 'Beyond All', c: 0xd01a4a, d: 'An eclipse opens above you. For 10s dark meteors fall on your enemies, void dragons sweep out from you every few seconds, a shadow phoenix dives at the halfway point, you regenerate, and it ends in a cosmic collapse.' },
  { id: 10, n: 'Malevolent Shrine', c: 0xe0143c, d: 'Your domain opens: a black shrine field with pillars at its rim. For 8s everything inside is cut apart without pause, Black Flashes hit the nearest enemy, and you heal and move faster. It ends in a huge cross-cut.' },
  { id: 9, n: 'Jinton: Genesis Annihilation', c: 0xffc94a, d: 'A vast cube of dust closes around the field, holds everything, then erases all matter inside.' },
  { id: 8, n: 'Ultimate Space Law', c: 0xb8a8ff, d: 'Space itself is rewritten: every enemy is frozen in a grid, then folded into one point and crushed.' },
  { id: 7, n: 'Void Eclipse', c: 0x6fa8ff, d: 'An eclipse swallows the arena: enemies crawl, void spears rain down, then everything collapses.' },
  { id: 6, n: 'The Sword That Never Was', c: 0xdfe6ff, d: 'Summon a colossal blade above you. It follows your movement, pulsing with light before a final blast splits the horizon.', },
  { id: 5, n: 'Queen of Anguish', c: 0xff2a3a, d: 'Coronation: a blood nova hurls everything back. For 14s you reign, invulnerable and +50% speed: 2x damage, cooldowns cut by 60%, wing lashes at the nearest enemy, six orbiting blood blades, impaling spikes under 6 enemies every 2s, 4% HP regen per second. It ends in a huge collapse.', },
  { id: 4, n: 'Faded: Global Erasure', c: 0xd13bff, d: 'A reality-break sphere erases everything on screen.' },
];
interface UFx { t: number; dur: number; f: (dt: number, u: UFx) => void; d?: any }
const list: UFx[] = []; export const ultFxCount = () => list.length;
export function clearUlts() { G.qn = 0; list.length = 0; G.asc = 0; G.seq = null; V.inv = 0; V.slashS = 0; V.zoom = 0; V.pinch.s = 0; V.vig = .38; }

export function beginUlt() {
  G.seq = { t: 0, k: G.ult, fired: false, ang: rnd(TAU) }; G.charge = 0; snd.ult(); vibe(40);
}
/** returns sim-time scale for this frame, drives impact-frame visuals */
export function seqTick(rdt: number) {
  const s = G.seq; if (!s) return 1; s.t += rdt; const t = s.t;
  if (t < .14) { V.zoom = t / .14; V.inv = 0; return .03; }
  if (s.k === 1 && t < .41) {
    V.inv=0; V.slashS=0; V.zoom=1-(t-.14)*1.2;
    return 0;
  }
  if (s.k === 0 && t < .41) {
    V.inv=0; V.slashA=s.ang; V.slashP=(t-.14)/.27; V.slashS=.52*V.slashP;
    return 0;
  }
  if (t < .23) { V.inv = 1; V.slashS = 0; return 0; }
  if (t < .32) { V.inv = 2; return 0; }
  if (t < .41) { V.inv = 1; V.slashA = s.ang; V.slashP = (t - .32) / .09; V.slashS = 1; return 0; }
  V.inv = 0; V.slashS = 0; V.flash = (s.k === 0 || s.k === 1) ? .09 : .6; V.shake = 1.1; V.ab = .012; V.seed = Math.random() * 50;
  castUlt(s.k); G.seq = null; return 1;
}
export function tickUlts(dt: number) {
  if (V.zoom > 0 && !G.seq) V.zoom = Math.max(0, V.zoom - dt * 3 - .01);
  for (let i = list.length - 1; i >= 0; i--) { const u = list[i]; u.t += dt; u.f(dt, u); if (u.t >= u.dur) { list.splice(i, 1); } }
  if (G.asc > 0) G.asc = Math.max(0, G.asc - dt);
}
const L = () => P.lv;
const neonCyan=[.08,1.48,2.15], neonPink=[2.1,.075,.62], neonWhite=[1.48,1.8,2];
const neonUnit=(v:number)=>Math.max(0,Math.min(1,v));

// One half of the mirrored route, with a short hold at each change of direction.
const neonRoute=[
  [0,0,0], [.19,370,-165], [.39,-248,-310], [.58,145,348],
  [.76,405,-84], [.93,-395,122], [1.16,0,0]
];
function neonSlash(angle:number){
  const fx=ctx.fx, dmg=260+L()*18;
  for(const e of E){
    if(!e.dead && (e.x-P.x)**2+(e.y-P.y)**2<560**2) hurt(e,dmg,P.x,P.y,320);
  }
  const c=Math.cos(angle), s=Math.sin(angle);
  const point=(x:number,y:number,h:number)=>[P.x+c*x-s*y,h,P.y+s*x+c*y];
  const end=neonRoute.length-1, collision=neonRoute[end][0];
  let beat=0, cracked=false;
  animPose('dash',angle); lensPulse(P.x,P.y,440,.68,.42,true);
  addShock(P.x,P.y,12,890,.92,.46);

  // A short fan of speed lines continues along the incoming heading at each turn.
  function ricochet(i:number,side:number,color:number[],age:number){
    const p=neonUnit(age/.32);
    if(p>=1 || p<=0) return;
    const [,x,y]=neonRoute[i], [,px,py]=neonRoute[i-1];
    const dir=Math.atan2(y-py,x-px), fade=(1-p)**2;
    for(let k=-5;k<=5;k++){
      const a=dir+k*.145, r=side*(105+84*Math.cos(k*13+i*7));
      const at=(u:number)=>point(side*x+Math.cos(a)*r*u,side*y+Math.sin(a)*r*u,24+u*(40+18*Math.sin(k)));
      const ray=[...at(p*p),...at(1-(1-p)**4)];
      fx.rib(ray,12,1,color,.52*fade,0,0);
      fx.rib(ray,3,.4,neonWhite,fade,0,0);
    }
  }

  // Short electrical bridges unzip from the center of the moving cut.
  function discharge(age:number,open:number){
    for(let i=-12;i<=12;i++){
      const delay=Math.abs(i)*.016, p=(age-delay)/.28;
      if(p<=0 || p>=1) continue;
      const q=i/17, x=q*(48+1110*open), gap=(1-q*q)*(12+open*48+age*260);
      const arc:number[]=[], seed=Math.floor(age*30);
      for(let k=0;k<=10;k++){
        const v=k/10, bend=Math.sin(v*Math.PI);
        const dx=19*bend*Math.sin(i*51+k*17+seed*11);
        arc.push(...point(x+dx,gap*(2*v-1),28+(1-q*q)*34*open+37*bend));
      }
      const a=(1-p)**2;
      fx.rib(arc,13,8,i%2?neonPink:neonCyan,.48*a,0,0);
      fx.rib(arc,2,1,neonWhite,.87*a,0,0);
    }
  }

  // Each snapped bridge sheds a spinning glass sliver from either edge.
  function fragments(age:number,side:number,color:number[]){
    for(let i=-12;i<=12;i++){
      const t=(age-.115-Math.abs(i)*.016)/(.82+.28*Math.cos(i*8));
      if(t<=0 || t>=1) continue;
      const spin=i*9+side*t*(6+4*Math.sin(i*41));
      const x=i*52+t*(i*31+105*Math.sin(i*17));
      const y=side*(80+t*(420+170*Math.cos(i*23)));
      const h=20+4*t*(1-t)*(74+57*Math.cos(i*15));
      const length=19+15*Math.sin(i*5+side), a=1-t*t;
      const tip=(u:number,v:number)=>point(x+length*(u*Math.cos(spin)-v*Math.sin(spin)),
        y+length*(u*Math.sin(spin)+v*Math.cos(spin)),h+u*12*Math.sin(spin*2));
      const shard=[...tip(-1,0),...tip(.2,.32),...tip(1,0),...tip(-1,0)];
      fx.rib(shard,8,2,[0,0,0],a,4,0);
      fx.rib(shard,3,.6,color,a,0,0);
      fx.rib(shard.slice(0,6),2,.6,neonWhite,a*Math.abs(Math.cos(spin)),0,0);
    }
  }

  function chase(t:number,side:number,color:number[]){
    const retract=neonUnit((t-.93)/.23)**3;
    for(let i=1;i<=end;i++){
      const [start,x0,y0]=neonRoute[i-1], [stop,x1,y1]=neonRoute[i];
      if(t<start) break;
      const progress=neonUnit((t-start)/(stop-start));
      const head=i===end?progress**2:1-(1-progress)**3;
      const a=1-.78*neonUnit((t-stop)/.32);
      const path:number[]=[];
      for(let j=0;j<=12;j++){
        const q=head*j/12, bow=Math.sin(q*Math.PI)*(i%2?48:-48);
        const x=x0+(x1-x0)*q, y=y0+(y1-y0)*q+bow;
        const scale=side*(1-retract);
        path.push(...point(x*scale,y*scale,21+Math.abs(bow)*.58));
      }
      fx.rib(path,37,43,[0,0,0],.94*a,4,.65);
      fx.rib(path,18,23,color,.42*a,5,.4);
      fx.rib(path,2,7,color,a,0,.2);
      fx.rib(path,1,2,neonWhite,.85*a,0,.2);
      if(t>=stop){
        ricochet(i,side,color,t-stop);
        continue;
      }
      // Paired filaments braid around the active trail and meet at its head.
      for(const sign of [-1,1]){
        const wire:number[]=[];
        for(let j=0;j<=12;j++){
          const phase=t*24+j*.87, r=sign*Math.sin(j*Math.PI/12)*25;
          wire.push(path[3*j]+r*c*Math.cos(phase),path[3*j+1]+r*Math.sin(phase),
            path[3*j+2]+r*s*Math.cos(phase));
        }
        fx.rib(wire,3,.6,color,.76,0,0);
      }
      // A bright core and three trailing copies leave the cuts readable between dashes.
      for(let k=0;k<4;k++){
        const j=36-6*k, size=18-3*k;
        fx.orb(path[j],path[j+1],path[j+2],size,color,.84-.19*k,2,t,k);
      }
      fx.p(path[36],path[37],path[38],0,0,0,.08,52,color,4,0,0,.8);
    }
  }

  function finish(age:number){
    const open=1-(1-neonUnit(age/.23))**3, fade=(1-neonUnit(age/1.03))**2;
    discharge(age,open);
    // The two edges of the same cut peel apart. Splinters keep travelling along it.
    for(const side of [-1,1]){
      const color=side>0?neonCyan:neonPink;
      fragments(age,side,color);
      if(age>=1.03) continue;
      const edge:number[]=[], lip:number[]=[];
      for(let j=-24;j<=24;j++){
        const q=j/24, x=q*(48+1110*open);
        const gap=side*(1-q*q)*(12+open*48+age*260);
        edge.push(...point(x,gap,28+(1-q*q)*34*open));
        lip.push(...point(x,gap*1.24,24));
      }
      fx.rib(edge,104,104,[0,0,0],.96*Math.sqrt(fade),4,1);
      fx.rib(edge,68,68,color,.45*fade,5,1);
      fx.rib(edge,14,14,color,fade,8,1);
      fx.rib(edge,4,4,neonWhite,fade,0,1);
      fx.rib(lip,2,2,color,fade,0,1);
      for(let i=0;i<42;i++){
        const t=neonUnit((age-.012*(i%9))/(.51+.07*(i%7)));
        if(t<=0 || t>=1) continue;
        const dx=side*(850+300*Math.sin(i*31)), dy=365*Math.sin(i*13);
        const at=(v:number)=>point(dx*v,dy*v*v,26+Math.sin(v*Math.PI)*(36+12*(i%8)));
        const line=[...at(Math.max(0,t-.18)),...at(t)];
        fx.rib(line,.5,4+i%8,color,1-t,0,0);
        fx.rib(line,.25,2,neonWhite,.72*(1-t),0,0);
      }
    }
  }

  list.push({t:0,dur:collision+1.42,f:(dt,u)=>{
    const t=u.t, tint=fx.tint;
    fx.tint=null;
    try{
      if(dt>0) while(beat<end && t>=neonRoute[beat+1][0]){
        beat++;
        if(beat<end){
          snd.tone(350+beat*110,90,.13,.07,'triangle');
          snd.noise(.08,.055,3400,410);
          animPose('slash',angle+beat*1.4);
          for(const side of [-1,1]){
            const [,x,y]=neonRoute[beat], p=point(side*x,side*y,24);
            fx.burst(p[0],p[1],p[2],10,280,.32,7,side>0?neonCyan:neonPink,2,.55);
          }
        } else {
          animPose('rend',angle); animStop(.085); animZoom(.095);
          addShock(P.x,P.y,10,1750,1.35,.56);
          lensPulse(P.x,P.y,820,.92,.58,true);
          V.shake=Math.max(V.shake,1.23); V.flash=Math.max(V.flash,.135);
          V.ab=Math.max(V.ab,.014);
          snd.boom(); snd.tone(128,32,.79,.21); snd.noise(.37,.12,6400,180);
          for(const color of [neonCyan,neonPink]) fx.burst(P.x,25,P.y,68,840,.83,10,color,2,.52);
        }
      }
      if(dt>0 && !cracked && t>=collision+.22){
        cracked=true;
        snd.noise(.22,.072,7800,1200);
        for(const side of [-1,1]){
          const p=point(0,side*114,56);
          fx.burst(p[0],p[1],p[2],38,590,.58,8,side>0?neonCyan:neonPink,2,.4);
        }
      }
      if(t<collision){
        chase(t,1,neonCyan); chase(t,-1,neonPink);
      } else finish(t-collision);
    } finally { fx.tint=tint; }
  }});
}

const orbitalBlue=[.18,.67,1.52], orbitalAmber=[1.85,.67,.12], orbitalIce=[1.24,1.64,1.96];
const orbitalUnit=(v:number)=>Math.min(1,Math.max(0,v));

function orbitalPrism(a:number,r:number,h:number,spread:number,alpha:number){
  const f=ctx.fx,c=Math.cos(a),s=Math.sin(a);
  const at=(u:number,v:number,z:number)=>[P.x+(r+u)*c-v*s,h+z,P.y+(r+u)*s+v*c];
  const nose=at(-22,0,-32), top=at(8,0,38);
  for(const side of [-1,1]){
    const wing=at(18,side*(18+52*spread),12+27*(1-spread));
    const frame=[...nose,...wing,...top,...nose];
    f.rib(frame,23,12,[0,0,0],alpha,4,0);
    f.rib(frame,4,2,orbitalBlue,alpha,0,0);
    f.rib([...wing,...nose],2,1,orbitalIce,alpha,0,0);
    for(let i=0;i<3;i++){
      const v=side*(18+spread*i*16);
      f.rib([...at(10,v,9),...at(41+spread*13,v,18)],10,5,orbitalBlue,.62*alpha,0,0);
    }
  }
  f.orb(nose[0],nose[1],nose[2],13,orbitalAmber,alpha,2,a,1);
  return nose;
}

// A travelling pressure front lifts individual floor plates and leaves hot seams behind.
function orbitalFloor(age:number){
  const f=ctx.fx;
  for(let i=-8;i<=8;i++) for(let j=-8;j<=8;j++){
    const x=87*(i+j*.5), y=75.35*j, r=Math.hypot(x,y);
    if(r<1 || r>680) continue;
    const t=age-(r-14)/orbitalWaveSpeed;
    if(t<0 || t>1.18) continue;
    const p=orbitalUnit(t/.59), lift=4*p*(1-p)*(1-r/680);
    const tilt=lift*34*Math.sin(i*41+j*13), height=4+lift*175;
    const al=(1-orbitalUnit(t/1.18))**2, rim:number[]=[];
    for(let n=0;n<=6;n++){
      const a=(n+.5)*TAU/6, c=Math.cos(a), s=Math.sin(a);
      rim.push(P.x+x*(1+.12*lift)+47*c,height+tilt*c,P.y+y*(1+.12*lift)+47*s);
    }
    f.rib(rim,11,11,[0,0,0],.94*al,4,0);
    f.rib(rim,3,3,t<.23?orbitalIce:orbitalAmber,al,0,0);
    if(lift>.01){
      const wall=[rim[0],3,rim[2],rim[0],rim[1],rim[2]];
      f.rib(wall,28,12,[0,0,0],lift,4,0);
      f.rib(wall,4,1,orbitalAmber,lift,0,0);
    }
  }
}

// A descending column meets the three prisms as the last shot lands.
function orbitalDescent(charge:number){
  const f=ctx.fx, x=P.x, y=P.y;
  const fall=orbitalUnit((charge-.68)/.32)**2;
  const bottom=18+880*(1-fall), radius=28+440*(1-charge)**2;
  for(let i=0;i<3;i++){
    const a=i*TAU/3+charge*4;
    const arc:number[]=[];
    for(let j=0;j<=20;j++){
      const b=a+j*.085;
      arc.push(x+Math.cos(b)*radius,7,y+Math.sin(b)*radius);
    }
    f.rib(arc,10,10,[0,0,0],charge,4,0);
    f.rib(arc,4,4,orbitalAmber,charge,0,0);
  }
  if(fall<=0) return;
  const beam=[x,1450,y,x,bottom,y];
  f.rib(beam,145,86,orbitalBlue,.68,0,0);
  f.rib(beam,41,18,orbitalIce,.93,0,0);
  f.orb(x,bottom,y,47,orbitalIce,.88,2,charge,3);
}

const orbitalWaveSpeed=960;
function orbitalWave(age:number){
  const f=ctx.fx, x=P.x, y=P.y;
  const r=14+age*orbitalWaveSpeed, fade=1-orbitalUnit(age/1.54)**2;
  if(fade<=0) return;
  // A continuous leading edge with a turbulent, amber wake.
  const front:number[]=[], wake:number[]=[], crest:number[]=[];
  for(let j=0;j<=112;j++){
    const a=TAU*j/112, c=Math.cos(a), s=Math.sin(a);
    const noise=Math.sin(17*a+age*9)+.6*Math.sin(29*a-age*13);
    const swell=orbitalUnit(age/.14);
    const inner=r-(46+13*noise)*swell;
    front.push(x+c*r,9,y+s*r);
    crest.push(x+c*inner,12+(64+21*noise)*swell*fade,y+s*inner);
    wake.push(x+c*inner,6,y+s*inner);
  }
  f.rib(front,85,85,orbitalBlue,.34*fade,0,0);
  f.rib(front,12,12,orbitalIce,.93*fade,0,0);
  f.rib(crest,38,38,orbitalBlue,.48*fade,8,0);
  f.rib(crest,4,4,orbitalIce,.74*fade,0,0);
  f.rib(wake,8,8,orbitalAmber,.8*fade,0,0);
  for(let j=0;j<56;j++){
    const a=TAU*j/56, c=Math.cos(a), s=Math.sin(a);
    const tail=Math.max(0,r-95-82*Math.sin(j*39));
    const path=[x+c*tail,14,y+s*tail,x+c*r,12+36*Math.sin(j*13)**2,y+s*r];
    f.rib(path,.4,8,j%3?orbitalBlue:orbitalAmber,.8*fade,0,0);
  }
}

function orbitalStrike(){
  const fx=ctx.fx;
  const shots:ReturnType<typeof strikePillar>[]=[];
  const fireAt=4.45, chargeAt=3;
  let landed=-1, charging=false, echo=false;
  animPose('rise'); snd.tone(95,480,2.95,.075,'triangle');
  list.push({t:0,dur:6.9,f:(dt,u)=>{
    const t=u.t;
    const charge=orbitalUnit((t-chargeAt)/(fireAt-chargeAt));
    if(dt>0 && !charging && t>=chargeAt){
      charging=true; animPose('brace'); animZoom(.065);
      snd.tone(145,1050,1.36,.12,'triangle'); snd.noise(1.32,.08,120,4200);
    }
    while(dt>0 && shots.length<16 && t>(shots.length===15?fireAt:shots.length*.21)){
      const index=shots.length, final=index===15, anchor=index===0 || final;
      let x=P.x, y=P.y;
      if(!anchor){
        const live=E.filter(e=>!e.dead), target=live[Math.floor(Math.random()*live.length)];
        x=target?target.x:P.x+rnd(-300,300);
        y=target?target.y:P.y+rnd(-300,300);
      }
      shots.push(strikePillar(x,y,final?460:anchor?180:90,(200+L()*14)*(final?2:1),[.5,1.1,1.8],true,anchor));
    }
    // Trigger the shock on the pillar's damage frame, including at low frame rates.
    if(dt>0 && landed<0 && shots[15]?.hit){
      landed=t;
      animPose('stomp'); animStop(.12); animZoom(.12);
      addShock(P.x,P.y,14,orbitalWaveSpeed,1.85,1.54,true); lensPulse(P.x,P.y,1060,1.14,.9,true);
      V.shake=Math.max(V.shake,1.38); V.flash=Math.max(V.flash,.13);
      snd.tone(105,22,1.68,.27); snd.noise(.86,.12,3800,120);
      fx.burst(P.x,18,P.y,190,1030,1.14,13,orbitalAmber,2,.75);
    }
    const age=landed<0?0:t-landed;
    const deploy=1-(1-orbitalUnit(t/.37))**3, lock=charge**2;
    const alpha=1-orbitalUnit(age/.48);
    if(alpha>0){
      const r=deploy*(283-200*lock)+age*460, h=60+132*deploy+age*370;
      const triangle:number[]=[];
      for(let i=0;i<3;i++){
        const a=i*TAU/3+2.65*Math.min(t,fireAt)+age*.3;
        const tip=orbitalPrism(a,r,h,deploy*(1-lock),alpha);
        triangle.push(...tip);
        for(let k=i+1;k<Math.min(15,shots.length);k+=3){
          const shot=shots[k], v=orbitalUnit(shot.t/.19);
          if(v>=1) continue;
          const path=[...tip,shot.x,14,shot.y];
          fx.rib(path,9,4,orbitalBlue,.42*(1-v),0,0);
          fx.rib(path,2,1,orbitalIce,1-v,0,0);
          fx.gnd(shot.x,shot.y,48+32*v,orbitalAmber,1-v,1,v,k,0,2);
        }
        if(lock>0){
          const path=[...tip,P.x,16,P.y];
          fx.rib(path,8,25,orbitalBlue,.55*lock*alpha,0,0);
          fx.rib(path,2,5,orbitalIce,lock*alpha,0,0);
        }
      }
      triangle.push(...triangle.slice(0,3));
      fx.rib(triangle,2,2,orbitalAmber,.72*deploy*alpha,0,0);
    }
    if(landed<0){
      if(charge>0) orbitalDescent(charge);
      return;
    }
    if(dt>0 && age>=.36 && !echo){
      echo=true; snd.boom(); snd.noise(.95,.09,1600,75);
      V.shake=Math.max(V.shake,.78);
      fx.burst(P.x,28,P.y,85,690,1.16,12,orbitalBlue,2,.7);
    }
    orbitalFloor(age);
    orbitalWave(age);
    const burn=1-orbitalUnit((age-.23)/1.12)**1.25;
    if(burn>0){
      fx.pil(P.x,P.y,215,1650,orbitalBlue,.58*burn,age,7);
      fx.pil(P.x,P.y,68,1700,orbitalIce,.75*burn,age,3);
      for(let i=0;i<18;i++){
        const a=i*TAU/18, c=Math.cos(a), s=Math.sin(a), ribbon:number[]=[];
        for(let j=0;j<=10;j++){
          const q=j/10, r=41+q*(290+age*610);
          ribbon.push(P.x+c*r,8+4*q*(1-q)*(90+65*Math.sin(i*31)),P.y+s*r);
        }
        fx.rib(ribbon,13,1,orbitalAmber,.78*burn,0,0);
      }
    }
  }});
}

function castUlt(k: number) {
  const fx = ctx.fx; if (k !== 0) lensPulse(P.x, P.y, 520, 1, .7, true);
  if (k === 0) {
    neonSlash(G.seq.ang);
  } else if (k === 1) {
    orbitalStrike();
  } else if (k === 2) {

    let tick = 0; list.push({ t: 0, dur: 2.9, f: (dt, u) => { const cx = P.x, cy = P.y; const k2 = u.t / 2.9; const grow = Math.min(1, u.t / .5); const R = 340;
      fx.gnd(cx, cy, (70 + 230 * grow) * (1 - Math.max(0, k2 - .85) * 4), [1.3, .5, 2.4], 1, 5, k2, 0, 0, 1.5);
      fx.gnd(cx, cy, 120 + 120 * grow, [.8, .3, 1.6], .5, 0, 0, 0, 0, 1.2);
      V.pinch.wx = cx; V.pinch.wz = cy; V.pinch.s = Math.min(1, k2 * 2) * (k2 > .93 ? 0 : 1); V.gl = Math.max(V.gl, .15);
      tick -= dt; for (const e of E) { if (e.dead) continue; const dx = cx - e.x, dy = cy - e.y, d = Math.hypot(dx, dy) || 1; if (d < R + 100) { const f = e.type === 4 ? 90 : 360; e.x += dx / d * f * dt * (1 - d / (R + 140) * .5); e.y += dy / d * f * dt * (1 - d / (R + 140) * .5); if (tick <= 0 && d < 190) hurt(e, 22 + L() * 2.5, cx, cy, 0); } }
      if (tick <= 0) tick = .2;
      for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = rnd(120, 330); fx.p(cx + Math.cos(a) * r, rnd(4, 30), cy + Math.sin(a) * r, -Math.cos(a) * r * 2 + Math.sin(a) * 160, 0, -Math.sin(a) * r * 2 - Math.cos(a) * 160, .6, 9, [1.8, .8, 2.6], 2, 1.2); }
      if (u.t > 2.7 && !u.d) { u.d = 1; V.pinch.s = 0; for (const e of E) { if (e.dead) continue; const d = Math.hypot(e.x - cx, e.y - cy); if (d < 360) { if (d < 80 && e.type < 4) kill(e); else hurt(e, 420 + L() * 28, cx, cy, 300); } }
        addShock(cx, cy, 10, 1000, 1.5, .7); V.flash = 1; V.shake = 1.2; fx.gnd(cx, cy, 420, [1.4, .6, 2.6], 1, 1, 0, 0, 0, 1.5); fx.burst(cx, 20, cy, 90, 700, 1, 14, [1.6, .8, 2.6], 2, .6); fx.burst(cx, 20, cy, 40, 500, 1, 10, [2, 2, 2.6], 1, .6); snd.boom(); } } });
  } else if (k === 3) {
    G.asc = 7.5; let tk = 0; list.push({ t: 0, dur: 7.5, f: (dt, u) => { P.inv = Math.max(P.inv, .15); const t = u.t, env = Math.min(1, t * 3) * Math.min(1, (7.5 - t) * 2);
      tk -= dt; if (tk <= 0) { tk = .2; const c = E.filter(e => !e.dead && (e.x - P.x) ** 2 + (e.y - P.y) ** 2 < 400 * 400); if (c.length) { const e = c[(Math.random() * c.length) | 0]; strikePillar(e.x + rnd(-15, 15), e.y + rnd(-15, 15), 54 + L() * .8, 70 + L() * 6, [1, .9, 1.7]); } }
      for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) { const th = -.2 + i * .15, len = (110 + i * 16) * env, flap = Math.sin(t * 5) * .14; const pts: number[] = [];
        for (let j = 0; j <= 9; j++) { const q = j / 9; const ang = th + flap * q; const x = P.x + sd * (12 + Math.cos(ang) * len * q), z = P.y + 8 + Math.sin(ang) * len * q * .9, y = 28 + Math.sin(q * 2.2) * (70 - i * 4) * env; pts.push(x, y, z); }
        fx.rib(pts, 20, 4, [1.1, 1, 1.7], .85 * env, 5, 0.8); }
      const halo: number[] = []; for (let j = 0; j <= 24; j++) { const a = j / 24 * TAU + t * 2; halo.push(P.x + Math.cos(a) * 26, 78, P.y + Math.sin(a) * 26); } fx.rib(halo, 5, 5, [2.2, 2, 2.6], env, 0, 0);
      fx.pil(P.x, P.y, 18, 900, [1, .9, 1.6], .18 * env, 0, 5); fx.gnd(P.x, P.y, 110, [.8, .7, 1.5], .4 * env, 1, .5, 0, 0, 1.3); fx.gnd(P.x, P.y, 90, [1, .9, 1.7], .7 * env, 2, 0, 3, t, 1.4);
      if (Math.random() < .8) fx.p(P.x + rnd(-80, 80), rnd(20, 110), P.y + rnd(-30, 60), rnd(-20, 20), rnd(30, 90), 0, 1.1, 8, [2, 1.8, 2.5], 2); } });
  } else if (k === 5) {
    startQueen();
  } else if (k === 6) {
    startSwordUlt();
  } else if (k === 7) {
    startVoidUlt();
  } else if (k === 8) {
    startSpaceUlt();
  } else if (k === 9) {
    startDustUlt();
  } else if (k === 10) {
    startShrineUlt();
  } else if (k === 11) {
    startMiaUlt();
  } else if (k === 12) {
    startAethUlt();
  } else if (k === 13) {
    startReaperUlt();
  } else if (k === 14) {
    startParagonUlt();
  } else if (k === 15) {
    startNullstarUlt();
  } else {
    let done = false; list.push({ t: 0, dur: 2.2, f: (dt, u) => { const t = u.t; const e = 1 - Math.pow(1 - Math.min(1, t / 1.15), 3); const R = e * 820; const a = t < 1.3 ? 1 : Math.max(0, 1 - (t - 1.3) / .9);
      V.gl = Math.max(V.gl, 1 * a); V.ab = Math.max(V.ab, .008 * a);
      fx.orb(P.x, 0, P.y, Math.max(1, R), [1, .25, 1.4], a, 1, 0, 5); fx.gnd(P.x, P.y, R * 1.08, [1.4, .4, 1.8], a * .8, 1, t / 2.2, 0, 0, 1.7);
      if (t > .45 && !done) { done = true; for (const en of E) { if (en.dead) continue; if (en.type === 4) { hurt(en, en.mhp * .35, P.x, P.y, 100); en.sil = 5; } else { en.sil = 5; kill(en); } }
        ctx.fx.burst(P.x, 30, P.y, 140, 900, 1.2, 14, [2, .5, 2.6], 1, .8); addShock(P.x, P.y, 10, 1400, 1.6, .9); snd.boom(); V.flash = .5; }
      if (Math.random() < .9) { const an = Math.random() * TAU; fx.p(P.x + Math.cos(an) * R, rnd(0, 120), P.y + Math.sin(an) * R, rnd(-60, 60), rnd(-30, 90), rnd(-60, 60), .7, 12, [2, .5, 2.5], 1, 1.5); } } });
  }
  snd.boom();
}
