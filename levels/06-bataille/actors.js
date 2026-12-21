'use strict';
/* La Bataille de Boules de Neige - lutins (maillages, comportements). Aucun lutin n'est blessé : touché, il est « gelé »,
   tombe assis dans la neige puis s'envole en flocons. */
const TYPE={
  l:{nom:'lanceur',hp:1,speed:3.1,sight:28,rad:.38,h:1.5,wind:.55,every:2.3,bspeed:19,pivot:[.27,.82,0],sc:1},
  s:{nom:'sniper',hp:1,speed:0,sight:50,rad:.36,h:1.5,wind:1.35,every:3.6,bspeed:42,pivot:[.25,.8,0],sc:.97},
  c:{nom:'costaud',hp:3,speed:2.1,sight:24,rad:.55,h:1.95,wind:.95,every:3.1,bspeed:15,pivot:[.37,1.07,0],sc:1.3},
  B:{nom:'bonhomme de neige géant',hp:12,speed:1.3,sight:60,rad:1.7,h:6.4,wind:1.3,every:3.3,bspeed:21,pivot:[1.4,3.5,0],sc:1},
};
function buildEnemyMeshes(){
  const out={};
  const skin=[1,.80,.66],white=[.97,.98,1],boot=[.25,.15,.1];
  const lutin=(sc,tun,hat,hatH,tall)=>{
    const b=new Builder(512),a=new Builder(128),k=sc;
    b.box(-.1*k,.13*k,0,.12*k,.26*k,.15*k,boot);b.box(.1*k,.13*k,0,.12*k,.26*k,.15*k,boot);
    b.cone(0,.2*k,0,.31*k,.66*k,tun,7);
    b.tube(0,.4*k,0,.235*k,.07*k,[.9,.74,.2],7);
    b.sphere(0,1.0*k,0,.18*k,skin,4,7);
    b.sphere(0,.98*k,-.175*k,.04*k,[.95,.55,.5],3,5);
    b.sphere(-.07*k,1.04*k,-.15*k,.025*k,[.1,.1,.15],3,4);b.sphere(.07*k,1.04*k,-.15*k,.025*k,[.1,.1,.15],3,4);
    b.sphere(-.19*k,1.0*k,0,.05*k,skin,3,5);b.sphere(.19*k,1.0*k,0,.05*k,skin,3,5);
    b.tube(0,1.1*k,0,.19*k,.05*k,white,8);
    b.cone(0,1.13*k,0,.175*k,hatH*k,hat,7);
    b.sphere(0,(1.13+hatH)*k,0,.06*k,white,3,5);
    if(tall)b.tube(0,.58*k,0,.2*k,.12*k,[.85,.9,1],7);                       // écharpe
    b.box(-.27*k,.66*k,-.04*k,.08*k,.3*k,.08*k,tun);b.sphere(-.27*k,.5*k,-.06*k,.06*k,skin,3,5);
    // bras lanceur (pivot à l'épaule)
    a.box(0,-.15*k,0,.085*k,.3*k,.085*k,tun);a.sphere(0,-.32*k,0,.06*k,skin,3,5);a.sphere(0,-.4*k,-.05*k,.1*k,white,4,6);
    return [new Mesh(b),new Mesh(a)];
  };
  [out.l,out.lA]=lutin(1,[.14,.58,.26],[.85,.15,.2],.5,false);
  [out.s,out.sA]=lutin(.97,[.2,.45,.72],[.5,.22,.65],.7,true);
  // lance-pierre du sniper : fourche + élastique, tenu dans la main
  {const a=new Builder(64);a.box(0,-.15,0,.085,.3,.085,[.2,.45,.72]);a.sphere(0,-.32,0,.06,skin,3,5);a.box(0,-.45,-.1,.04,.22,.04,[.45,.28,.14]);a.box(-.06,-.58,-.1,.03,.12,.03,[.45,.28,.14]);a.box(.06,-.58,-.1,.03,.12,.03,[.45,.28,.14]);a.sphere(0,-.5,-.14,.07,[.8,.88,1],3,5);out.sA=new Mesh(a);}
  [out.c,out.cA]=lutin(1.3,[.76,.46,.2],[.2,.52,.26],.5,true);
  // luge-bouclier
  {const b=new Builder(128),wood=[.55,.34,.18],dk=[.38,.22,.12];
   b.box(0,.62,0,1.2,1.0,.1,wood);for(const x of [-.4,0,.4])b.box(x,.62,-.06,.07,1.0,.05,dk);
   b.box(-.5,.1,.0,.07,.14,.7,dk);b.box(.5,.1,.0,.07,.14,.7,dk);b.box(-.5,.2,-.34,.07,.3,.07,dk);b.box(.5,.2,-.34,.07,.3,.07,dk);
   b.sphere(0,.62,-.08,.12,[.85,.15,.2],3,5);out.shield=new Mesh(b);}
  // bonhomme de neige géant
  {const b=new Builder(2048),a=new Builder(256),sn=[.97,.98,1],coal=[.08,.08,.1];
   b.sphere(0,1.5,0,1.65,sn,6,12);b.sphere(0,3.5,0,1.2,sn,6,12);b.sphere(0,5.0,0,.85,sn,5,10);
   b.tube(0,4.1,0,.92,.38,[.85,.12,.18],10);b.box(.75,3.7,0,.3,1.1,.28,[.85,.12,.18]);
   b.sphere(-.3,5.15,-.72,.11,coal,3,5);b.sphere(.3,5.15,-.72,.11,coal,3,5);
   for(let i=-3;i<=3;i++)b.sphere(i*.12,4.78+Math.abs(i)*.035*-1+.1,-.74,.05,coal,3,4);
   const nose=[0,5.0,-1.65],n=[[0,5.1,-.8],[.16,4.95,-.8],[-.16,4.95,-.8]];   // nez carotte
   b.tri(n[0],n[1],nose,[1,.5,.1],[0,5,-1.2]);b.tri(n[1],n[2],nose,[.9,.42,.08],[0,5,-1.2]);b.tri(n[2],n[0],nose,[1,.5,.1],[0,5,-1.2]);
   b.tube(0,5.78,0,.6,.1,[.12,.12,.16],10);b.tube(0,5.86,0,.42,.9,[.14,.14,.2],10);b.tube(0,5.9,0,.43,.13,[.8,.15,.2],10);
   for(let i=0;i<3;i++)b.sphere(0,3.9-i*.7,-1.12-i*.05,.1,coal,3,4);
   // bras-branches
   a.box(0,0,0,.14,.14,1.3,[.34,.22,.12]);a.box(0,.05,-.9,.1,.1,.4,[.34,.22,.12]);a.sphere(0,0,-1.3,.2,sn,3,5);
   out.B=new Mesh(b);out.BA=new Mesh(a);}
  out.shadow=(()=>{const b=new Builder(64),n=12;for(let i=0;i<n;i++){const a=i/n*6.283,c=(i+1)/n*6.283;b.tri([0,0,0],[Math.cos(a),0,Math.sin(a)],[Math.cos(c),0,Math.sin(c)],[0,0,0],undefined,true);}return new Mesh(b);})();
  return out;
}

class Enemy{
  constructor(sp,id,extra){
    const T=TYPE[sp.type];this.id=id;this.type=sp.type;this.T=T;this.opt=!!sp.opt;this.extra=!!extra;
    this.x=sp.x;this.z=sp.z;this.home=[sp.x,sp.z];this.yaw=hash(sp.c|0,sp.r|0,21)*6.28;this.state='idle';
    const df=NMdiff();this.hp=this.maxHp=Math.max(1,sp.type==='B'?Math.round(12*df.boss):sp.type==='c'?Math.round(3*df.costaud):1);
    this.shield=sp.type==='c';this.t=Math.random()*9;this.cd=1+Math.random()*1.5;this.wind=0;this.windMax=T.wind;this.arm=0;this.flash=0;
    this.fz=0;this.strafe=Math.random()<.5?1:-1;this.strafeT=0;this.alert=0;this.aimLock=0;this.push=0;this.phase=0;this.scale=1;this.noticed=0;this.ang=0;this.sx=0;this.sz=0;this.shot=false;this.lastSeen=-99;
  }
  get alive(){return this.state!=='frozen'&&this.state!=='gone';}
  center(){return [this.x,this.T.h*.5,this.z];}
}
function NMdiff(){
  const d=NM.settings().difficulte;
  return d==='facile'?{hearts:6,every:1.3,spread:5.5,boss:.75,costaud:.67,dmgBoss:1,skipL:3,bspeed:.85}
    :d==='difficile'?{hearts:4,every:.78,spread:1.3,boss:1.3,costaud:1,dmgBoss:2,skipL:0,bspeed:1.1}
    :{hearts:5,every:1,spread:2.6,boss:1,costaud:1,dmgBoss:2,skipL:0,bspeed:1};
}
const lerpAng=(a,b,t)=>{let d=((b-a+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;return a+d*Math.min(1,t);};

/* Mise à jour de l'IA d'un lutin. ctx = { world, P (joueuse), throwAt(e,speed,radius,dmg,heavy), alertAround(e), summon(e), df } */
function updateEnemy(e,dt,ctx){
  const {world:W,P,df}=ctx,T=e.T;e.t+=dt;if(e.flash>0)e.flash-=dt;
  if(e.state==='frozen'){e.fz+=dt;if(e.fz>2.3){e.state='gone';}return;}
  if(e.state==='gone')return;
  const dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz),want=Math.atan2(-dx,-dz);
  const eyeY=P.eye;
  const see=d<T.sight&&W.los(e.x,e.z,P.x,P.z);
  const front=Math.abs(((want-e.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI)<1.7;
  if(see)e.lastSeen=e.t;
  if(e.state==='idle'){
    e.yaw+=Math.sin(e.t*.6+e.id)*dt*.5;
    if((see&&(front||d<10))||(e.alarm&&d<18)){e.noticed+=dt;if(e.noticed>(e.alarm?.15:.45)){e.state='alert';ctx.alertAround(e);}}
    else e.noticed=Math.max(0,e.noticed-dt);
    return;
  }
  // alerte
  const turn=e.type==='c'?1.6:e.type==='B'?.9:4.5;
  const faceP=see||e.wind>0;
  if(faceP)e.yaw=lerpAng(e.yaw,want,dt*turn);
  if(e.cd>0)e.cd-=dt;
  const mv=(tx,tz,sp)=>{const l=Math.hypot(tx-e.x,tz-e.z)||1;const p=[e.x,e.z];W.move(p,(tx-e.x)/l*sp*dt,(tz-e.z)/l*sp*dt,T.rad);e.x=p[0];e.z=p[1];};
  const chase=()=>{W.flow(P.x,P.z);const n=W.nextStep(e.x,e.z);if(n){mv(n[0],n[1],T.speed);if(!see)e.yaw=lerpAng(e.yaw,Math.atan2(-(n[0]-e.x),-(n[1]-e.z)),dt*4);}};
  const windRun=()=>{ // armement puis lancer
    if(e.wind>0){e.wind-=dt;e.arm=Math.min(1,1-e.wind/e.windMax);if(e.wind<=0){e.wind=0;e.arm=-.4;ctx.throwAt(e);e.cd=T.every*df.every*(.85+Math.random()*.4);}}
    else e.arm+= (0-e.arm)*Math.min(1,dt*6);
  };
  const startWind=()=>{e.wind=e.windMax;e.shot=false;};
  if(e.type==='l'){
    if(!see){if(e.t-e.lastSeen<14||true)chase();e.wind=0;}
    else{
      e.strafeT-=dt;if(e.strafeT<=0){e.strafeT=1+Math.random()*1.6;e.strafe=-e.strafe;}
      if(e.wind<=0){
        if(d>16)mv(P.x,P.z,T.speed);else if(d<7)mv(e.x-dx,e.z-dz,T.speed*.9);
        else{const l=d||1;mv(e.x+(-dz/l)*e.strafe*2,e.z+(dx/l)*e.strafe*2,T.speed*.55);}
        if(e.cd<=0&&d<T.sight-2)startWind();
      }
    }
    windRun();
  }
  else if(e.type==='s'){
    if(see&&e.wind<=0&&e.cd<=0)startWind();
    if(!see&&e.wind>0)e.wind=Math.max(e.wind,.4);
    windRun();
  }
  else if(e.type==='c'){
    if(e.push>0){e.push-=dt;e.arm=Math.min(1,e.arm+dt*4);if(e.push<=0){e.arm=-.4;ctx.melee(e);e.cd=1.6;}}
    else if(d<2.7&&e.cd<=0&&see){e.push=.65;}
    else if(e.wind>0){windRun();}
    else{
      const sp=e.shield?T.speed:T.speed*1.4;
      if(!see)chase();else if(d>6.5)mv(P.x,P.z,sp);else if(d<3.5)mv(e.x-dx,e.z-dz,sp*.6);
      if(see&&d>=3.5&&d<20&&e.cd<=0)startWind();
      e.arm+=(0-e.arm)*Math.min(1,dt*6);
    }
  }
  else if(e.type==='B'){
    const frac=e.hp/e.maxHp;
    if(e.phase<1&&frac<=.67){e.phase=1;ctx.summon(e);}
    if(e.phase<2&&frac<=.34){e.phase=2;ctx.summon(e);}
    if(e.wind<=0){
      if(!see)chase();else if(d>15)mv(P.x,P.z,T.speed);else if(d<9)mv(e.x-dx,e.z-dz,T.speed*.8);
      if(see&&e.cd<=0)startWind();
    }
    windRun();
    e.ang=Math.sin(e.t*1.4)*.05;
  }
}
