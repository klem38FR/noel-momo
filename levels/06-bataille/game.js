'use strict';
/* La Bataille de Boules de Neige - simulation (joueuse, armes, boules, lutins) et rendu. */
const G={state:'boot',level:0,world:null,enemies:[],balls:[],parts:[],splats:[],flakes:[],time:0,levelTime:0,totalTime:0,score:0,hitsLevel:0,hitsTotal:0,frozen:0,msgT:0,shake:0,hitFlash:0,hitDir:null,
  extraId:100,gateAnnounced:false,wonLevels:0,lastHit:0,bossAlert:false,stats:[]};
const P={x:0,z:0,y:0,vy:0,vx:0,vz:0,yaw:0,pitch:0,eye:1.62,eyeT:1.62,hearts:5,maxHearts:5,ammo:12,cap:12,reserve:0,resMax:120,weapon:0,hasMit:false,invul:0,charge:0,cd:0,aiming:false,ground:true,
  crouch:false,slide:0,bob:0,step:0,fov:72,throwAnim:0,scoop:0,scoopT:0,wasMove:0,sprint:false,speed:0};
const GRAV=9,PRAD=.35;
let MODELS=null,MESH=null;
const R_=Math.random;
const sdist=(x,z)=>Math.hypot(x-P.x,z-P.z);
const volAt=(x,z)=>1/(1+sdist(x,z)/14);

/* ---------- fabriques ---------- */
const B_SNOW=new Batch(2048),B_PART=new Batch(4096),B_EMIT=new Batch(512),B_ALPHA=new Batch(1024);
let M_PILE=null,M_MUG=null,M_MIT=null,M_SNOWMAN=null,M_GATE=null;
function buildProps(){
  let b=new Builder(256);b.sphere(0,0,0,.95,[.96,.98,1],4,8,.6);b.sphere(.5,0,.1,.55,[.93,.96,1],3,6,.7);b.sphere(-.4,0,-.2,.5,[.94,.97,1],3,6,.7);
  for(const [x,z] of [[.0,-.1],[.3,.4],[-.3,.3]])b.sphere(x,.58+Math.abs(x)*.1,z,.2,[1,1,1],3,6);b.tube(0,.01,0,1.15,.05,[.55,.8,1],12);M_PILE=new Mesh(b);
  b=new Builder(256);b.tube(0,0,0,.15,.26,[.86,.14,.2],9);b.tube(0,.18,0,.155,.05,[.98,.98,1],9);b.sphere(0,.25,0,.135,[.35,.18,.1],3,8,.25);b.box(.2,.13,0,.07,.16,.05,[.86,.14,.2]);b.box(.24,.18,0,.04,.04,.05,[.86,.14,.2]);b.box(.24,.07,0,.04,.04,.05,[.86,.14,.2]);M_MUG=new Mesh(b);
  b=new Builder(256);b.box(0,.15,0,.16,.18,.7,[.82,.14,.2]);b.box(0,.25,-.35,.07,.07,.3,[.9,.9,.95]);b.sphere(0,.34,.02,.14,[1,1,1],3,6);b.box(0,.04,.1,.07,.2,.12,[.3,.3,.35]);M_MIT=new Mesh(b);
  b=new Builder(256);const sn=[.97,.98,1],coal=[.1,.1,.12];
  b.sphere(0,.55,0,.6,sn,5,9);b.sphere(0,1.45,0,.45,sn,5,9);b.sphere(0,2.05,0,.32,sn,5,8);
  b.sphere(-.11,2.1,-.28,.04,coal,3,4);b.sphere(.11,2.1,-.28,.04,coal,3,4);
  const nz=[0,2.03,-.7],n=[[0,2.07,-.3],[.06,2.0,-.3],[-.06,2.0,-.3]];b.tri(n[0],n[1],nz,[1,.5,.1],[0,2,-.5]);b.tri(n[1],n[2],nz,[.9,.4,.08],[0,2,-.5]);b.tri(n[2],n[0],nz,[1,.5,.1],[0,2,-.5]);
  b.tube(0,1.75,0,.34,.12,[.85,.12,.18],9);b.tube(0,2.3,0,.2,.28,[.12,.12,.16],8);b.tube(0,2.3,0,.3,.04,[.12,.12,.16],8);
  b.box(.5,.55,-.1,.7,.05,.05,[.34,.22,.12]);b.box(-.5,.55,-.1,.7,.05,.05,[.34,.22,.12]);M_SNOWMAN=new Mesh(b);
}
const basisMat=(r,u,b,p,s=1)=>new Float32Array([r[0]*s,r[1]*s,r[2]*s,0,u[0]*s,u[1]*s,u[2]*s,0,b[0]*s,b[1]*s,b[2]*s,0,p[0],p[1],p[2],1]);

/* ---------- difficulté, état de la joueuse ---------- */
function resetPlayer(){
  const df=NMdiff(),w=G.world;
  P.maxHearts=df.hearts;P.hearts=P.maxHearts;P.x=w.start[0];P.z=w.start[1];P.y=0;P.vy=0;P.vx=P.vz=0;P.pitch=0;P.yaw=G.level===2?0:-Math.PI/2;P.ammo=P.cap;P.hasMit=!!(NM.load().bataille&&NM.load().bataille.mit);P.reserve=P.hasMit?60:0;P.weapon=0;P.invul=0;P.charge=0;P.cd=0;P.crouch=false;P.slide=0;P.eye=P.eyeT=1.62;P.throwAnim=0;P.scoop=0;
  if(G.level===2&&P.hasMit)P.reserve=100;
}
function saveBat(patch){const cur=Object.assign({},NM.load().bataille||{});for(const k in patch)cur[k]=typeof patch[k]==='object'&&!Array.isArray(patch[k])?Object.assign({},cur[k]||{},patch[k]):patch[k];NM.save({bataille:cur});}

/* ---------- niveau ---------- */
function startLevel(n){
  if(G.world)G.world.free();
  G.level=n;G.world=new World(BAT_MAPS[n],MODELS);const w=G.world,T=w.theme;
  G.enemies=[];G.balls=[];G.parts=[];G.splats=[];G.levelTime=0;G.hitsLevel=0;G.frozen=0;G.gateAnnounced=false;G.fullDone=false;G.bossAlert=false;G.msgT=0;G.shake=0;G.hitFlash=0;G.snowmanFound=false;G.levelScore=0;
  const df=NMdiff();let li=0,id=0;
  for(const sp of w.spawns){
    if(sp.type==='l'&&!sp.opt){li++;if(df.skipL&&li%df.skipL===0)continue;}
    G.enemies.push(new Enemy(sp,id++,false));
  }
  for(const p of w.pickups)p.cd=0;
  resetPlayer();INPUT.jumpEdge=false;INPUT.fireEdge=false;INPUT.swap=0;
  G.flakes=[];for(let i=0;i<(NM.reducedMotion?60:170);i++)G.flakes.push([R_()*30-15,R_()*16,R_()*30-15,.8+R_()*1.2,R_()*6]);
  G.state='playing';G.flash=1;
  UI.onLevelStart(n);
}
const remaining=()=>G.enemies.filter(e=>e.alive&&!e.opt&&!e.extra).length;
const requiredTotal=()=>G.enemies.filter(e=>!e.opt&&!e.extra).length;
function checkProgress(){
  const w=G.world;
  if(!w.gateOpen&&remaining()===0){w.gateOpen=true;NM.sfx.bell(784);setTimeout(()=>NM.sfx.bell(1047),160);setTimeout(()=>NM.sfx.bell(1319),320);UI.say(G.level===2?'Le bonhomme de neige est gelé ! La porte du fort s\'ouvre.':'Tous les lutins sont gelés : la porte s\'ouvre !',3200);}
  if(G.enemies.every(e=>!e.alive||e.extra)&&!G.fullDone){G.fullDone=true;
    const fl=Object.assign({},(NM.load().bataille||{}).full||{});fl[G.level+1]=true;saveBat({full:fl});
    if(fl[1]&&fl[2]&&fl[3])NM.findSecret('06-bataille','givre','Givre total');}
}

/* ---------- boules ---------- */
function ballistic(sx,sy,sz,tx,ty,tz,speed){
  const dx=tx-sx,dy=ty-sy,dz=tz-sz,d=Math.hypot(dx,dy,dz)||1,t=d/speed;
  return [dx/t,dy/t+.5*GRAV*t,dz/t];
}
function spawnBall(o){G.balls.push(Object.assign({life:7,r:.11,dmg:1,col:[1,1,1],own:'p',sx:o.x,sy:o.y,sz:o.z},o));}
function rayTarget(maxD){
  const f=camF(),ex=P.x,ey=P.y+P.eye,ez=P.z,w=G.world;
  for(let t=1;t<maxD;t+=.4){
    const x=ex+f[0]*t,y=ey+f[1]*t,z=ez+f[2]*t;
    if(y<0.02||w.hAt(x,z)>y)return {t,p:[x,y,z],e:null};
    for(const e of G.enemies){if(!e.alive)continue;const T=e.T;if(Math.hypot(x-e.x,z-e.z)<T.rad+.1&&y>0&&y<T.h+.1)return {t,p:[x,y,z],e};}
  }
  return {t:maxD,p:[ex+f[0]*maxD,ey+f[1]*maxD,ez+f[2]*maxD],e:null};
}
function camF(){const cp=Math.cos(P.pitch);return [-Math.sin(P.yaw)*cp,Math.sin(P.pitch),-Math.cos(P.yaw)*cp];}
function camBasis(yaw,pitch){const cp=Math.cos(pitch),f=[-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp],r=[Math.cos(yaw),0,-Math.sin(yaw)],u=cross(r,f);return {f,r,u};}
function playerThrow(kind){
  const cB=camBasis(P.yaw,P.pitch),f=cB.f,r=cB.r,u=cB.u,ex=P.x,ey=P.y+P.eye,ez=P.z;
  const sx=ex+f[0]*.5+r[0]*.2,sy=ey+f[1]*.5-.18+u[1]*0,sz=ez+f[2]*.5+r[2]*.2;
  const tg=rayTarget(kind==='mit'?55:75);
  let tx=tg.p[0],ty=tg.p[1],tz=tg.p[2];
  const speed=kind==='ice'?36:kind==='mit'?32:27;
  if(kind==='mit'){const sp=.035;const a=(R_()-.5)*sp,bb=(R_()-.5)*sp;tx+=r[0]*a*tg.t+u[0]*bb*tg.t;ty+=u[1]*bb*tg.t;tz+=r[2]*a*tg.t+u[2]*bb*tg.t;}
  const v=ballistic(sx,sy,sz,tx,ty,tz,speed);
  spawnBall({x:sx,y:sy,z:sz,vx:v[0],vy:v[1],vz:v[2],own:'p',kind,r:kind==='ice'?.17:kind==='mit'?.075:.11,col:kind==='ice'?[.55,.85,1.2]:[1,1,1],charged:kind==='ice',mg:kind==='mit'});
  P.throwAnim=1;
  NM.sfx.noise(.11,kind==='ice'?1400:2200,.13,'bandpass');NM.sfx.tone(kind==='ice'?340:520,.09,.05,'triangle',0,.5);NM.rumble(.12,50);
  G.noise=.5;                                     // fait du bruit : les lutins proches l'entendent
  for(const e of G.enemies)if(e.state==='idle'&&e.alive&&Math.hypot(e.x-P.x,e.z-P.z)<10&&G.world.los(e.x,e.z,P.x,P.z,1.6)){e.alarm=true;}
}
function fireWeapon(){
  if(P.cd>0||G.state!=='playing')return;
  if(P.weapon===1&&P.hasMit){
    if(P.reserve<=0){NM.sfx.tone(180,.06,.06,'square');P.cd=.25;UI.say('Plus de munitions : trouve un tas de neige.',1600);return;}
    P.reserve--;P.cd=.11;playerThrow('mit');return;
  }
  const ch=P.aiming&&P.charge>=1;
  if(P.ammo<(ch?2:1)){NM.sfx.tone(180,.06,.06,'square');P.cd=.3;if(P.ammo<1)UI.say('Plus de boules : ramasse de la neige !',1700);return;}
  P.ammo-=ch?2:1;P.cd=ch?.65:.36;if(ch){P.charge=0;}
  playerThrow(ch?'ice':'snow');
}
function puff(x,y,z,n,col,sp=2.2,up=2,g=7,size=.09,life=.7){
  for(let i=0;i<n;i++){const a=R_()*6.28,s=R_()*sp;G.parts.push({x,y,z,vx:Math.cos(a)*s,vy:R_()*up+.3,vz:Math.sin(a)*s,life:life*(.6+R_()*.7),max:life,size:size*(.6+R_()*.8),col,g});}
}
function impact(b,nx,ny,nz,kind){
  const col=b.charged?[.7,.92,1]:[.98,.99,1];
  puff(b.x,b.y,b.z,b.charged?16:b.mg?4:10,col,b.charged?3:2.2,b.charged?3:2);
  NM.sfx.noise(.08,b.charged?900:600,.18*volAt(b.x,b.z)+.02,'lowpass');
  if(nx||nz){G.splats.push({x:b.x+nx*.04,y:b.y,z:b.z+nz*.04,nx,nz,r:b.charged?.34:b.mg?.1:.22+R_()*.1,col});if(G.splats.length>60)G.splats.shift();}
  else if(ny&&!b.mg){G.splats.push({x:b.x,y:.03,z:b.z,nx:0,nz:0,r:.2+R_()*.08,col,ground:1});if(G.splats.length>60)G.splats.shift();}
  if(b.boss){
    puff(b.x,.3,b.z,40,[1,1,1],6,4,8,.18,1);
    if(Math.hypot(b.x-P.x,b.z-P.z)<2.8&&P.y<1.5)hurtPlayer(b.dmg,b.x,b.z);
    NM.sfx.noise(.3,300,.35*volAt(b.x,b.z)+.05,'lowpass');G.shake=Math.max(G.shake,.25*volAt(b.x,b.z)*3);
  }
}
function stepBalls(dt){
  const w=G.world;
  for(let i=G.balls.length-1;i>=0;i--){
    const b=G.balls[i];b.life-=dt;if(b.life<=0){G.balls.splice(i,1);continue;}
    const sp=Math.hypot(b.vx,b.vy,b.vz),n=Math.max(1,Math.ceil(sp*dt/.3)),h=dt/n;let dead=false;
    for(let k=0;k<n&&!dead;k++){
      const px=b.x,pz=b.z;
      b.vy-=GRAV*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
      if(b.y<=.06){b.y=.06;impact(b,0,1,0);dead=true;break;}
      const hh=w.hAt(b.x,b.z);
      if(hh>b.y){ // mur : normale selon l'axe franchi
        const cx=Math.floor(px/CELL)!==Math.floor(b.x/CELL),cz=Math.floor(pz/CELL)!==Math.floor(b.z/CELL);
        let nx=0,nz=0;if(cx&&!cz)nx=-Math.sign(b.vx);else if(cz&&!cx)nz=-Math.sign(b.vz);else{nx=-Math.sign(b.vx)*.7;nz=-Math.sign(b.vz)*.7;}
        b.x=px;b.z=pz;impact(b,nx,0,nz);dead=true;break;}
      if(b.own==='p'){
        for(const e of G.enemies){
          if(!e.alive)continue;const T=e.T;
          if(Math.hypot(b.x-e.x,b.z-e.z)<T.rad+b.r&&b.y>-.05&&b.y<T.h+b.r){hitEnemy(e,b);dead=true;break;}
        }
      }else{
        if(Math.hypot(b.x-P.x,b.z-P.z)<PRAD+b.r+.12&&b.y>P.y-.1&&b.y<P.y+P.eye+.18){
          impact(b,0,0,0);hurtPlayer(b.dmg,b.sx,b.sz);dead=true;}
      }
    }
    if(dead)G.balls.splice(i,1);
  }
}
function angDiff(a,b){return ((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;}
function hitEnemy(e,b){
  const T=e.T;let dmg=b.charged?2:b.mg?(e.type==='B'?.5:1):1;
  if(e.type==='c'&&e.shield){
    const toB=Math.atan2(-(b.sx-e.x),-(b.sz-e.z));
    if(Math.abs(angDiff(e.yaw,toB))<1.2){
      if(b.charged){e.shield=false;e.flash=.3;puff(e.x,1,e.z,26,[.6,.4,.2],3,3,8,.1,.9);NM.sfx.noise(.2,500,.25*volAt(e.x,e.z),'bandpass');NM.sfx.bell(520);UI.say('La luge est brisée !',1400);dmg=1;
        if(e.state==='idle'){e.state='alert';}}
      else{e.flash=.15;NM.sfx.tone(150,.09,.22*volAt(e.x,e.z)+.03,'square');NM.sfx.noise(.06,1200,.18,'bandpass');puff(b.x,b.y,b.z,6,[.9,.9,1],2,2);return;}
    }
  }
  if(e.type==='B'){if(b.y>3.9){dmg*=2;NM.sfx.bell(1180);G.crit=.8;}}
  e.hp-=dmg;e.flash=.18;if(e.state==='idle'){e.state='alert';e.noticed=1;}
  puff(b.x,b.y,b.z,8,[.97,.98,1],2.4,2);UI.hitMarker(false);
  if(e.hp<=0)freezeEnemy(e,b);
  else{NM.sfx.tone(480,.07,.1,'triangle');if(e.type==='B'&&G.world&&!G.bossAlert){}}
}
function freezeEnemy(e,b){
  e.state='frozen';e.fz=0;e.arm=0;e.wind=0;G.frozen++;
  if(!e.extra)G.levelScore+=e.type==='B'?600:e.type==='c'?200:100;
  puff(e.x,e.T.h*.6,e.z,26,[.7,.92,1],3.2,3.5,6,.1,1.1);
  NM.sfx.ok();NM.sfx.jingle();NM.sfx.noise(.25,4200,.1*volAt(e.x,e.z)+.03,'highpass');NM.rumble(.25,90);UI.hitMarker(true);
  const dist=b?Math.hypot(b.sx-e.x,b.sz-e.z,b.sy-e.T.h*.5):0;
  if(b&&b.own==='p'&&dist>=38)NM.findSecret('06-bataille','lointain','Tir de maître');
  if(e.type==='B'){for(const o of G.enemies)if(o.extra&&o.alive){o.state='frozen';o.fz=0;puff(o.x,.8,o.z,14,[.7,.92,1],2.5,3);}G.shake=.5;NM.sfx.fanfare();UI.say('Le bonhomme de neige est gelé !',2600);}
  checkProgress();
}
function hurtPlayer(dmg,fx,fz){
  if(P.invul>0||G.state!=='playing')return;
  P.hearts-=dmg;P.invul=1.1;G.hitsLevel++;G.hitsTotal++;G.hitFlash=1;G.shake=.35;
  G.hitDir=Math.atan2(-(fx-P.x),-(fz-P.z))-P.yaw;
  NM.sfx.tone(210,.22,.16,'sawtooth',0,.5);NM.sfx.noise(.15,700,.25,'bandpass');NM.rumble(.7,220);
  if(P.hearts<=0){P.hearts=0;downPlayer();}
}
function downPlayer(){
  G.state='down';UI.releaseLock();NM.sfx.ko();
  setTimeout(()=>UI.onDown(),700);
}

/* ---------- lutins : contexte de l'IA ---------- */
const AICTX={
  get world(){return G.world;},P:{get x(){return P.x;},get z(){return P.z;},get eye(){return P.y+P.eye;}},
  get df(){return NMdiff();},
  alertAround(e){
    for(const o of G.enemies)if(o!==e&&o.alive&&o.state==='idle'&&Math.hypot(o.x-e.x,o.z-e.z)<16){o.alarm=true;}
    if(e.type==='B'&&!G.bossAlert){G.bossAlert=true;UI.say('Le bonhomme de neige géant du Père Fouettard !',2800);NM.sfx.tone(110,.8,.2,'sawtooth',0,.7);}
  },
  throwAt(e){
    const T=e.T,df=NMdiff(),fx=-Math.sin(e.yaw),fz=-Math.cos(e.yaw);
    const sy=e.type==='B'?6.3:e.type==='c'?1.7:1.3,ox=e.type==='B'?1.3:.4;
    const sx=e.x+fx*ox,sz=e.z+fz*ox;
    const sp=T.bspeed*df.bspeed,d=Math.hypot(P.x-sx,P.z-sz),lead=e.type==='s'?.9:df.spread>4?.25:df.spread<2?.85:.55,tt=d/sp;
    const chest=P.y+(P.crouch||P.slide>0?.55:1.05);
    let tx=P.x+P.vx*tt*lead,tz=P.z+P.vz*tt*lead,ty=chest;
    const spr=(e.type==='s'?df.spread*.3:e.type==='B'?df.spread*.5:df.spread)*Math.PI/180*d;
    tx+=(R_()-.5)*2*spr;tz+=(R_()-.5)*2*spr;ty+=(R_()-.5)*spr*.8;
    const v=ballistic(sx,sy,sz,tx,ty,tz,sp);
    const boss=e.type==='B';
    spawnBall({x:sx,y:sy,z:sz,vx:v[0],vy:v[1],vz:v[2],own:'e',r:boss?.55:e.type==='c'?.2:e.type==='s'?.1:.12,dmg:boss?df.dmgBoss:1,col:e.type==='s'?[.62,.72,.9]:e.type==='c'?[.85,.9,1]:[1,1,1],boss,life:7,fromId:e.id});
    NM.sfx.noise(.1,e.type==='s'?3200:1600,.12*volAt(e.x,e.z)+.02,'bandpass');NM.sfx.tone(e.type==='s'?900:360,.12,.05*volAt(e.x,e.z)+.01,'triangle',0,e.type==='s'?.4:.6);
  },
  melee(e){
    if(Math.hypot(P.x-e.x,P.z-e.z)<3.4&&Math.abs(angDiff(e.yaw,Math.atan2(-(P.x-e.x),-(P.z-e.z))))<1.3){
      hurtPlayer(1,e.x,e.z);const dx=P.x-e.x,dz=P.z-e.z,l=Math.hypot(dx,dz)||1;P.vx+=dx/l*9;P.vz+=dz/l*9;NM.sfx.noise(.2,400,.3,'lowpass');}
    else NM.sfx.noise(.15,500,.15*volAt(e.x,e.z),'lowpass');
  },
  summon(e){
    const w=G.world;let n=0;
    for(let k=0;k<30&&n<2;k++){const a=R_()*6.28,r=5+R_()*4,x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;if(w.blocked(x,z,.6)||Math.hypot(x-P.x,z-P.z)<6)continue;
      const en=new Enemy({type:'l',x,z,c:0,r:0},G.extraId++,true);en.state='alert';en.cd=1.2;G.enemies.push(en);puff(x,.8,z,18,[1,1,1],3,3);n++;}
    NM.sfx.bell(660);NM.sfx.bell(880);UI.say('Il appelle du renfort !',1800);
  },
};

/* ---------- simulation ---------- */
function update(dt){
  const w=G.world,I=INPUT;
  G.time+=dt;G.levelTime+=dt;G.totalTime+=dt;G.hitFlash=Math.max(0,G.hitFlash-dt*1.6);G.shake=Math.max(0,G.shake-dt*1.4);
  if(P.invul>0)P.invul-=dt;if(P.cd>0)P.cd-=dt;if(P.throwAnim>0)P.throwAnim=Math.max(0,P.throwAnim-dt*4.5);if(G.noise>0)G.noise-=dt;if(G.crit>0)G.crit-=dt;
  // regard
  const S=NM.settings();
  I.look(dt,S);
  // déplacement
  const cB=camBasis(P.yaw,0),aimK=P.aiming?.55:1;
  let mx=I.mx,mz=I.mz;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml;}
  const wantCrouch=I.crouch,spdFlat=Math.hypot(P.vx,P.vz);
  if(wantCrouch&&!P.crouch&&P.ground&&I.sprint&&spdFlat>5&&P.slide<=0){P.slide=.85;}
  P.crouch=wantCrouch;
  if(P.slide>0){P.slide-=dt;if(!wantCrouch)P.slide=Math.min(P.slide,.2);}
  const cell=w.ch(Math.floor(P.x/CELL),Math.floor(P.z/CELL)),ice=cell==='~';
  let spd=P.crouch?2.6:I.sprint&&!P.aiming&&mz>0?7.4:5.2;spd*=aimK;
  P.sprint=spd>7;
  const tvx=(cB.r[0]*mx+(-cB.f[0])*-mz*0+cB.f[0]*mz)*spd,tvz=(cB.r[2]*mx+cB.f[2]*mz)*spd;
  let acc=P.ground?(ice?5:40):9;
  if(P.slide>0){acc=0;const k=1-dt*1.6;P.vx*=k;P.vz*=k;}
  else{const dx=tvx-P.vx,dz=tvz-P.vz,dl=Math.hypot(dx,dz),m=Math.min(dl,acc*dt);if(dl>.0001){P.vx+=dx/dl*m;P.vz+=dz/dl*m;}}
  if(I.jumpEdge&&P.ground&&P.slide<=0){P.vy=6.1;P.ground=false;NM.sfx.tone(300,.1,.04,'triangle',0,1.6);}
  I.jumpEdge=false;
  P.vy-=18*dt;P.y+=P.vy*dt;if(P.y<=0){if(!P.ground&&P.vy<-6)NM.sfx.noise(.1,500,.1,'lowpass');P.y=0;P.vy=0;P.ground=true;}
  const pp=[P.x,P.z];w.move(pp,P.vx*dt,P.vz*dt,PRAD);
  const moved=Math.hypot(pp[0]-P.x,pp[1]-P.z)/Math.max(dt,1e-4);P.x=pp[0];P.z=pp[1];P.speed=moved;
  P.eyeT=P.slide>0?.7:P.crouch?.98:1.62;P.eye+=(P.eyeT-P.eye)*Math.min(1,dt*12);
  if(P.ground&&moved>1.2){P.bob+=dt*moved*1.5;P.step+=dt*moved;if(P.step>2.1){P.step=0;NM.sfx.noise(.06,2600+R_()*900,ice?.02:.05,'bandpass');}}
  // armes
  const wantAim=I.aim&&P.weapon===0;
  if(wantAim!==P.aiming){P.aiming=wantAim;if(!wantAim)P.charge=0;}
  if(P.aiming&&P.ammo>=2){const was=P.charge;P.charge=Math.min(1,P.charge+dt/.8);if(was<1&&P.charge>=1){NM.sfx.bell(1568);NM.rumble(.15,60);}}
  const fovT=P.aiming?46:72;P.fov+=(fovT-P.fov)*Math.min(1,dt*12);
  if(I.fire&&(P.weapon===1?true:I.fireEdge||P.cd<=0)){fireWeapon();}
  I.fireEdge=false;
  if(I.swap){I.swap=0;if(P.hasMit){P.weapon=1-P.weapon;P.aiming=false;P.charge=0;NM.sfx.click();}}
  // ramasser de la neige
  if(I.scoop&&P.speed<1.2&&P.ground&&!P.aiming){P.scoop=Math.min(1,P.scoop+dt*5);P.scoopT+=dt;if(P.scoopT>.24){P.scoopT=0;if(P.ammo<P.cap){P.ammo++;NM.sfx.noise(.09,1100,.09,'lowpass');NM.sfx.tone(700+P.ammo*25,.05,.03,'triangle');}if(P.hasMit&&P.reserve<P.resMax&&P.ammo>=P.cap)P.reserve=Math.min(P.resMax,P.reserve+4);}}
  else P.scoop=Math.max(0,P.scoop-dt*6);
  // ramassables
  for(const p of w.pickups){
    if(p.cd>0){p.cd-=dt;continue;}
    if(Math.hypot(p.x-P.x,p.z-P.z)>1.4)continue;
    if(p.kind==='n'&&(P.ammo<P.cap||(P.hasMit&&P.reserve<P.resMax))){P.ammo=P.cap;if(P.hasMit)P.reserve=Math.min(P.resMax,P.reserve+40);p.cd=14;NM.sfx.ok();NM.sfx.noise(.2,1500,.1,'lowpass');}
    else if(p.kind==='v'&&P.hearts<P.maxHearts){P.hearts=Math.min(P.maxHearts,P.hearts+2);p.cd=999;NM.sfx.bell(988);NM.sfx.ok();UI.say('Un bon chocolat chaud !',1500);G.hitFlash=0;}
    else if(p.kind==='m'){P.hasMit=true;P.reserve=Math.min(P.resMax,60);P.ammo=P.cap;p.cd=999;P.weapon=1;saveBat({mit:true});NM.sfx.fanfare();UI.say('Le lance-boules ! Touche 2 ou Y pour changer d\'arme.',3600);}
  }
  // cascade gelée : le bonhomme de neige caché
  if(w.snowman&&!G.snowmanFound&&Math.hypot(w.snowman[0]-P.x,w.snowman[1]-P.z)<2.2){G.snowmanFound=true;NM.findSecret('06-bataille','cascade','Derrière la cascade');puff(w.snowman[0],1.5,w.snowman[1],40,[1,.95,.6],3,4,3,.1,1.4);}
  // lutins
  w.flow(P.x,P.z);
  for(const e of G.enemies){if(e.state!=='gone')updateEnemy(e,dt,AICTX);}
  for(let i=0;i<G.enemies.length;i++){const a=G.enemies[i];if(!a.alive)continue;for(let j=i+1;j<G.enemies.length;j++){const b=G.enemies[j];if(!b.alive)continue;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),m=a.T.rad+b.T.rad;if(d<m&&d>.001){const k=(m-d)*.5*dt*6;const pa=[a.x,a.z],pb=[b.x,b.z];w.move(pa,-dx/d*k,-dz/d*k,a.T.rad);w.move(pb,dx/d*k,dz/d*k,b.T.rad);a.x=pa[0];a.z=pa[1];b.x=pb[0];b.z=pb[1];}}}
  G.enemies=G.enemies.filter(e=>e.state!=='gone'||e.opt||!e.extra||false);
  stepBalls(dt);
  // particules, neige
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.life-=dt;if(p.life<=0){G.parts.splice(i,1);continue;}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.03){p.y=.03;p.vy=0;p.vx*=.8;p.vz*=.8;}}
  for(const e of G.enemies)if(e.state==='frozen'&&e.fz>1.6&&R_()<dt*45)puff(e.x+(R_()-.5)*.5,.4+R_()*e.T.h*.7,e.z+(R_()-.5)*.5,1,[.85,.95,1],.4,1.2,-.6,.07,1);
  if(G.parts.length>500)G.parts.splice(0,G.parts.length-500);
  for(const f of G.flakes){f[1]-=f[3]*dt;f[0]+=Math.sin(G.time*.8+f[4])*.4*dt;if(f[1]<0){f[1]+=16;}}
  // sortie
  if(w.gateOpen&&w.ch(Math.floor(P.x/CELL),Math.floor(P.z/CELL))==='X')finishLevel();
  // lumière : au bord de la porte, un petit repère sonore quand elle est ouverte
}
function finishLevel(){
  if(G.state!=='playing')return;G.state='won';UI.releaseLock();
  const t=Math.round(G.levelTime),req=requiredTotal(),all=G.enemies.filter(e=>!e.extra).length,fr=G.enemies.filter(e=>!e.extra&&!e.alive).length;
  const bonus=P.hearts*50+Math.max(0,Math.round(200-t)*2);G.score+=G.levelScore+bonus;
  if(G.hitsLevel===0)NM.findSecret('06-bataille','intouchable','Intouchable');
  G.stats[G.level]={t,fr,all,hits:G.hitsLevel};
  NM.sfx.fanfare();
  setTimeout(()=>UI.onLevelDone(),500);
}
function chapterStats(){
  const t=Math.round(G.stats.reduce((a,s)=>a+(s?s.t:0),0)),hits=G.hitsTotal;
  return {score:G.score,stars:hits<=3?3:hits<=9?2:1,temps:t};
}

/* ---------- rendu ---------- */
let VP=IDENT,DPRs=1;
const camPos=[0,0,0],cam={pos:camPos,f:[0,0,-1],r:[1,0,0],u:[0,1,0],fov:1.2};
function resize(){
  const W=innerWidth,H=innerHeight,k=Math.min(1,Math.sqrt(1.5e6/(W*H)));DPRs=Math.min(window.devicePixelRatio||1,1.25)*k;
  glc.width=Math.max(2,Math.floor(W*DPRs));glc.height=Math.max(2,Math.floor(H*DPRs));
}
function billboard(b,p,s,col){
  const r=cam.r,u=cam.u;
  b.quad([p[0]-r[0]*s-u[0]*s,p[1]-r[1]*s-u[1]*s,p[2]-r[2]*s-u[2]*s],[p[0]+r[0]*s-u[0]*s,p[1]+r[1]*s-u[1]*s,p[2]+r[2]*s-u[2]*s],[p[0]+r[0]*s+u[0]*s,p[1]+r[1]*s+u[1]*s,p[2]+r[2]*s+u[2]*s],[p[0]-r[0]*s+u[0]*s,p[1]-r[1]*s+u[1]*s,p[2]-r[2]*s+u[2]*s],col);
}
function enemyDraw(e,t){
  const T=e.T,M=MESH;let body=M[e.type],arm=M[e.type+'A'];
  let q=Q.axis([0,1,0],e.yaw+(e.type==='B'?e.ang:0)),pos=[e.x,0,e.z],tint=[1,1,1],sc=1;
  if(e.state==='idle'){pos[1]=Math.abs(Math.sin(t*2+e.id))*0.01;}
  else if(e.alive){pos[1]=e.type==='l'||e.type==='s'?0:0;if(e.type==='l'&&e.wind<=0&&e.shield!==true)pos[1]=Math.abs(Math.sin(t*9+e.id))*.05;}
  if(e.flash>0)tint=[1.8,1.8,1.9];
  if(e.state==='frozen'){const k=Math.min(1,e.fz/.5),dis=Math.max(0,(e.fz-1.6)/.7);q=Q.mul(q,Q.axis([1,0,0],k*1.05));pos[1]-=k*.12;tint=[.62,.9,1.35];sc=1-dis*dis*.9;if(e.type==='B'){q=Q.axis([0,1,0],e.yaw);pos[1]-=k*.4;}}
  const Mb=trsMat(q,pos,sc);
  draw(body,Mb,tint);
  if(e.type==='c'&&e.shield&&e.alive){draw(M.shield,trsMat(Q.mul(q,Q.axis([1,0,0],-e.arm*.15)),add(pos,Q.rot(q,[0,0,-.75])),1.1),[1,1,1]);}
  if(e.alive||e.state==='frozen'){
    const pv=T.pivot,ang=e.state==='frozen'?0.3:(e.arm>=0?(-2.6*e.arm+.3*(1-e.arm)):(e.arm*-1.2+.2));
    const ar=e.arm<0?(.3+(-e.arm)*3):-2.4*Math.max(0,e.arm)+.3*(1-Math.max(0,e.arm));
    if(e.type==='B'){
      for(const s of [-1,1]){
        const raise=e.wind>0?e.arm*1.0:0,qa=Q.mul(q,Q.axis([0,1,0],s>0?.0:Math.PI));
        const pp=add(pos,Q.rot(q,[s*pv[0]*.72,pv[1]+raise*1.3,0]));
        draw(M.BA,trsMat(Q.mul(Q.axis([0,1,0],e.yaw+(s>0?-1.1:1.1)),Q.axis([1,0,0],raise*.6)),pp,sc),tint);
      }
    }else{
      const qa=Q.mul(q,Q.axis([1,0,0],ar)),pp=add(pos,Q.rot(q,pv));
      draw(arm,trsMat(qa,pp,sc),tint);
    }
  }
  // ombre
  return;
}
function render(){
  const w=G.world;if(!w)return;
  const T=w.theme,t=G.time,cs=Math.cos,sn=Math.sin;
  gl.viewport(0,0,glc.width,glc.height);gl.clearColor(T.fog[0],T.fog[1],T.fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const sh=G.shake*(NM.reducedMotion?0:1),sx=(R_()-.5)*sh*.05,sy=(R_()-.5)*sh*.05;
  const bobY=P.ground&&P.speed>1.2?Math.sin(P.bob*2)*.035*(NM.reducedMotion?0:1):0,roll=0;
  camPos[0]=P.x;camPos[1]=P.y+P.eye+bobY;camPos[2]=P.z;
  const cb=camBasis(P.yaw+sx,Math.max(-1.5,Math.min(1.5,P.pitch+sy)));cam.f=cb.f;cam.r=cb.r;cam.u=cb.u;
  const aspect=glc.width/glc.height,fov=P.fov*Math.PI/180,tanY=Math.tan(fov/2);
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);gl.useProgram(P_SKY.p);
  gl.disableVertexAttribArray(A_NRM);gl.disableVertexAttribArray(A_COL);
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);gl.enableVertexAttribArray(A_SKY);gl.vertexAttribPointer(A_SKY,2,gl.FLOAT,false,0,0);
  const su=P_SKY.u;gl.uniform3fv(su.uF,cam.f);gl.uniform3fv(su.uR,cam.r);gl.uniform3fv(su.uU,cam.u);gl.uniform3fv(su.uMoon,T.moon);gl.uniform3fv(su.uFog,T.fog);gl.uniform3fv(su.uZen,T.zen);
  gl.uniform2f(su.uTan,tanY*aspect,tanY);gl.uniform1f(su.uStar,T.star);gl.uniform1f(su.uAur,T.aur);gl.uniform1f(su.uTime,t);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.useProgram(P_MAIN.p);
  VP=mat4mul(perspective(fov,aspect,.12,600),viewMat(camPos,cam.r,cam.u,cam.f));
  const u=P_MAIN.u;
  gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3fv(u.uSun,T.moon);gl.uniform3fv(u.uCam,camPos);gl.uniform3fv(u.uFog,T.fog);gl.uniform3fv(u.uSunCol,T.sunCol);
  gl.uniform3fv(u.uAmbLo,T.ambLo);gl.uniform3fv(u.uAmbHi,T.ambHi);gl.uniform1f(u.uFogNear,T.fogN);gl.uniform1f(u.uFogFar,T.fogF);
  draw(w.mesh,IDENT);if(w.glow)draw(w.glow,IDENT,[1,1,1],1);
  if(w.snowman){draw(M_SNOWMAN,trsMat(Q.axis([0,1,0],.4),[w.snowman[0],0,w.snowman[1]],1.15));}
  // porte
  B_EMIT.clear();const eb=B_EMIT.b,open=w.gateOpen,gcol=open?[.35,1,.55]:[.95,.25,.25];
  if(w.gate.length){
    let gx=0,gz=0;for(const [c,r] of w.gate){gx+=(c+.5)*CELL;gz+=(r+.5)*CELL;}gx/=w.gate.length;gz/=w.gate.length;
    for(const [c,r] of w.gate){const x=(c+.5)*CELL,z=(r+.5)*CELL;
      if(!open)draw(M_BOXICE,trsMat(QI,[x,0,z],1),[1,1,1]);
      eb.sphere(x,3.5+Math.sin(t*3+r)*.1,z,.28,gcol,3,5);}
    // pylônes de la porte
    const ymin=Math.min(...w.gate.map(g=>g[1])),ymax=Math.max(...w.gate.map(g=>g[1])),cx=(w.gate[0][0]+.5)*CELL;
    for(const rr of [ymin-.2,ymax+1.2]){draw(M_BOXICE,trsMat(QI,[cx,0,rr*CELL],[.5,1.8,.5]),[.9,.9,1]);}
  }
  B_EMIT.flush(1,1);
  // lutins
  for(const e of G.enemies){if(e.state==='gone')continue;const d=Math.hypot(e.x-P.x,e.z-P.z);if(d>T.fogF)continue;enemyDraw(e,t);}
  // ramassables
  for(const p of w.pickups){
    const d=Math.hypot(p.x-P.x,p.z-P.z);if(d>T.fogF*.8)continue;
    if(p.kind==='n'){const s=p.cd>0?.35:1;draw(M_PILE,trsMat(QI,[p.x,0,p.z],s),p.cd>0?[.8,.85,.95]:[1,1,1]);}
    else if(p.cd<=0){
      if(p.kind==='v')draw(M_MUG,trsMat(Q.axis([0,1,0],t*1.6),[p.x,.65+Math.sin(t*2.4)*.1,p.z],2.2),[1,1,1]);
      else draw(M_MIT,trsMat(Q.axis([0,1,0],t*1.6),[p.x,.8+Math.sin(t*2.4)*.1,p.z],1.6),[1,1,1]);
    }
  }
  // boules
  for(const b of G.balls){draw(M_BALL,trsMat(QI,[b.x,b.y,b.z],b.r),b.col,b.charged?.7:0);}
  // sniper : reflet de lunette ; boss : boule géante en préparation
  B_EMIT.clear();
  for(const e of G.enemies){
    if(!e.alive)continue;
    if(e.type==='s'&&e.wind>0){const k=1-e.wind/e.windMax;eb.sphere(e.x,2.0,e.z,.05+.09*k,[1,.2+.6*(Math.floor(t*12)%2),.15],3,5);}
    if(e.type==='B'&&e.wind>0){const k=Math.max(.05,1-e.wind/e.windMax);eb.sphere(e.x-Math.sin(e.yaw)*.3,7.0,e.z-Math.cos(e.yaw)*.3,.55*k,[.95,.97,1],4,7);}
    if(e.type==='c'&&e.push>0){eb.sphere(e.x-Math.sin(e.yaw)*.9,1.2,e.z-Math.cos(e.yaw)*.9,.14,[1,.5,.2],3,5);}
    if(e.type==='s'&&e.state==='idle'&&false){}
  }
  B_EMIT.flush(1,1);
  // cascade, ombres, particules
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  if(w.alpha)draw(w.alpha,IDENT,[1,1,1],.35,.55);
  for(const e of G.enemies){if(e.state==='gone')continue;const s=e.T.rad*1.5*(e.state==='frozen'?Math.max(0,1-Math.max(0,e.fz-1.6)/.7):1);draw(MESH.shadow,trsMat(QI,[e.x,.02,e.z],s),[1,1,1],0,.3);}
  // la porte : faisceau lumineux
  if(w.gate.length){B_ALPHA.clear();let gx=0,gz=0;for(const [c,r] of w.gate){gx+=(c+.5)*CELL;gz+=(r+.5)*CELL;}gx/=w.gate.length;gz/=w.gate.length;
    B_ALPHA.b.tube(gx,0,gz,open?1.3:.9,90,gcol,10);B_ALPHA.flush(1,open?.32:.2);}
  // splats
  B_SNOW.clear();for(const s of G.splats){
    if(s.ground){const a=s.r;B_SNOW.b.quad([s.x-a,s.y,s.z-a],[s.x-a,s.y,s.z+a],[s.x+a,s.y,s.z+a],[s.x+a,s.y,s.z-a],s.col);}
    else{const tx=-s.nz,tz=s.nx,a=s.r;B_SNOW.b.quad([s.x-tx*a,s.y-a,s.z-tz*a],[s.x+tx*a,s.y-a,s.z+tz*a],[s.x+tx*a,s.y+a,s.z+tz*a],[s.x-tx*a,s.y+a,s.z-tz*a],s.col);}}
  gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);B_SNOW.flush(0,1);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);
  B_PART.clear();
  for(const p of G.parts){const k=Math.min(1,p.life/p.max);billboard(B_PART.b,[p.x,p.y,p.z],p.size*(.4+.6*k),p.col);}
  for(const f of G.flakes){const fy=f[1]-8+camPos[1]*0;const px=P.x+f[0],pz=P.z+f[2];if(Math.hypot(f[0],f[2],f[1]-(camPos[1]-0))<1.6&&false)continue;billboard(B_PART.b,[px,f[1],pz],.022,[1,1,1]);}
  B_PART.flush(1,.95);
  // arme en main (vue subjective)
  gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);
  viewModel(t);
  gl.disable(gl.BLEND);
}
let M_BOXICE=null;
function viewModel(t){
  const r=cam.r,u=cam.u,f=cam.f,b=[-f[0],-f[1],-f[2]];
  const bob=P.ground?Math.sin(P.bob*2)*.012*Math.min(1,P.speed/5):0,thr=P.throwAnim,aim=P.aiming?1:0;
  const pos=(x,y,z)=>[camPos[0]+r[0]*x+u[0]*y+f[0]*z,camPos[1]+r[1]*x+u[1]*y+f[1]*z,camPos[2]+r[2]*x+u[2]*y+f[2]*z];
  if(P.weapon===0){
    const ch=P.aiming?P.charge:0,dip=P.scoop*.25,shake=ch>=1?Math.sin(t*50)*.004:0;
    const base=pos(.24-aim*.12+shake,-.2+bob-dip+aim*.04,.5+thr*.25-dip*.2),sc=.055+ch*.025;
    draw(M_BALL,basisMat(r,u,b,base,sc),ch>=1?[.55,.85,1.25]:[1,1,1],ch>=1?.8:0);
    draw(M_BALL,basisMat(r,u,b,pos(.25-aim*.12,-.25+bob-dip,.45+thr*.25-dip*.2),.055),[.85,.14,.2]);
    if(P.scoop>0.05&&P.speed<1.5){draw(M_PILE,trsMat(QI,[P.x+f[0]*.9,0,P.z+f[2]*.9],.5),[1,1,1]);}
  }else{
    const p=pos(.2,-.2+bob,.62-thr*.05);
    draw(M_MIT,basisMat(r,u,b,p,.55),[1,1,1]);
  }
}
