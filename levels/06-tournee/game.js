'use strict';
/* La Tournée - logique de jeu : vol arcade, cadeaux, cheminées, quartiers, nuit, caméra, rendu. */

/* ===== TEXTES MODIFIABLES (Momo est la joueuse : on s'adresse à elle au féminin / avec « tu ») ===== */
const TEXTS={
  player:'Momo',
  momoHint:'Ta maison brille, Momo ! Livre-lui un cadeau spécial.',
  momoToast:'Quota atteint ! La maison de Momo t\'attend avec un cadeau doré.',
  endCards:[
    'Dans toute la ville, des fenêtres s\'allument. Les enfants dorment encore, mais les cheminées chantent.',
    'Derrière toi, le Père Fouettard serre le sac de cadeaux contre lui. Pour la première fois de l\'année, il sourit un tout petit peu.',
    'Rodolphe ralentit. Les neuf rennes soufflent des nuages de buée. Le Père Noël s\'étire : « Ho ho ho ! Tout est livré. »',
    null, // carte Momo (voir ci-dessous)
    'Au Pôle Nord, les lutins ont préparé le chocolat chaud. Le traîneau tourne, le soleil se lève sur les glaces.',
    'Joyeux Noël, Momo !'],
  endMomoDelivered:'Et chez toi, Momo, un cadeau tout doré t\'attend sous le sapin. Il y a des surprises qu\'on n\'oublie pas.',
  endMomoMissed:'Quelque part, ta petite lettre, Momo, n\'a pas encore reçu de réponse. Il reste un peu de nuit pour y penser.',
  creditsThanks:'Merci d\'avoir joué, Momo. Joyeux Noël !',
  creditsIdea:'Idée, direction et inspiration : Momo',
  victoryTitle:'Joyeux Noël, Momo !',
};

/* ===== Constantes réglables ===== */
const C={
  SPEED_MIN:14,SPEED_CRUISE:22,SPEED_MAX:36,ALT_MIN:10,ALT_MAX:240,VS_MAX:18,YAW_RATE:1.15,BANK_MAX:0.5,PITCH_VIS:0.26,
  G:14,K:0.12,COOL:0.35,COOL_HOLD:0.5,AMMO:12,CHAIN_T:12,SCALE:1.4,
  HIT_AMMO:2,HIT_TIME:3,INV:2.5,STUN:0.8,
  SPHERES:[[0,3.0],[9,3.0],[18,2.5]],  // décalage vers l'avant (m) et rayon
  NIGHT_TOTAL:630,STAR2:15000,STAR3:28000,
};
const AIDE={
  complete:{label:'Complète',pred:true,arc:true,magnet:true,cap:1,mult:1},
  standard:{label:'Standard',pred:true,arc:false,magnet:false,cap:0.8,mult:1.15},
  expert:{label:'Expert',pred:false,arc:false,magnet:false,cap:0.55,mult:1.3},
};
const settings=Object.assign({invert:false,sens:1,aide:'complete'},((NM.load().settings||{}).tournee)||{});
function saveSettings(){NM.save({settings:Object.assign({},NM.load().settings,{tournee:{invert:settings.invert,sens:settings.sens,aide:settings.aide}})});}
const aide=()=>AIDE[settings.aide]||AIDE.complete;

/* ===== État ===== */
const game={state:'title',d:0,time:0,tPlay:0,tDist:0,elapsedDone:0,tLeft:150,score:0,scoreAtStart:0,timeAtStart:0,deliv:0,quota:8,chain:0,chainT:0,
  ammo:12,cool:0,dawn:false,dawnT:0,dawnBlend:0,noDeliv:0,cam:0,shake:0,msgs:[],momoActive:false,momoDone:false,sapinUsed:false,sapinCool:0,
  stats:[],finished:false,endPending:0,wind:[0,0],tip:null,tipsDone:{},introT:0,hitTimes:[],prolonged:[false,false,false,false],
  throws:0,cardT:0,cardI:0,creditsY:0,anyKey:0,assistMsg:0,outMsg:false,helpShown:false,tipT:0};
const sleigh={pos:[0,80,0],q:[0,0,0,1],heading:0,speed:22,vs:0,throttle:0.364,thrIdle:0,yr:0,vel:[22,0,0],visible:true,inv:0,stun:0,kick:[0,0,0],assist:0,bob:0};
let gifts=[],particles=[],gAcc=0,smokeT=0;
let MODELS=null,city=null,world=null,roadMesh=null,chunkList=[],chimGrid=new Map();
const cam={pos:[0,80,0],off:[0,6.5,26],up:[0,1,0],f:[0,0,-1],r:[1,0,0],u:[0,1,0],fov:1.08,orbit:0};
let audioOn=false;

/* ===== Entrées ===== */
const keys=new Set();
const input={pitch:0,roll:0,yaw:0,kPitch:0,kRoll:0,kYaw:0,mx:0,my:0,gPitch:0,gRoll:0,gYaw:0,gThr:0,fireEdge:false,fireHeld:false,device:'clavier',touchUI:false};
let mouseDown=false,mousePos=[0,0],locked=false,wheelAcc=0;
const pad={connected:false,id:'',prev:[]};
const isTouch=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
const touch={sx:0,sy:0,yaw:0,fire:false,stickId:null,thrId:null,ox:0,oy:0};
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','PageUp','PageDown'].includes(e.code)&&game.state!=='title'||e.code==='Space'&&game.state==='playing')e.preventDefault();
  if(e.repeat){keys.add(e.code);return;}
  keys.add(e.code);input.device='clavier';
  onKeyAction(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(game.state==='playing')setPause(true);});
glc.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return;
  if(e.button===2){if(game.state==='playing')cycleCamera();return;}
  mouseDown=true;input.device='souris';
  if(game.state==='playing'){if(!locked)requestLock();input.fireEdge=true;}
});
window.addEventListener('mouseup',()=>{mouseDown=false;});
glc.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('mousemove',e=>{
  mousePos=[e.clientX,e.clientY];
  if(locked&&game.state==='playing'){
    const k=0.0035*settings.sens;
    input.mx=clamp(input.mx+e.movementX*k,-1,1);input.my=clamp(input.my+e.movementY*k,-1,1);
    const l=Math.hypot(input.mx,input.my);if(l>1){input.mx/=l;input.my/=l;}
    input.device='souris';
  }
});
window.addEventListener('wheel',e=>{if(game.state==='playing'){wheelAcc+=-Math.sign(e.deltaY)*0.06;input.device='souris';}},{passive:true});
function requestLock(){
  if(input.touchUI)return;
  try{const p=glc.requestPointerLock&&glc.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}
}
document.addEventListener('pointerlockchange',()=>{
  const was=locked;locked=document.pointerLockElement===glc;
  if(locked)input.device='souris';
  if(was&&!locked&&game.state==='playing')setPause(true);
  if(!locked)input.mx=input.my=0;
});
window.addEventListener('gamepadconnected',e=>{pad.connected=true;pad.id=e.gamepad.id;});
window.addEventListener('gamepaddisconnected',()=>{pad.connected=false;});
const dz=(v,d=0.13)=>{const a=Math.abs(v);if(a<d)return 0;const t=(a-d)/(1-d);return Math.sign(v)*t*(0.35+0.65*t);};
function pollPad(){
  const list=navigator.getGamepads?navigator.getGamepads():[];
  let gp=null;for(const g of list){if(g&&g.connected){gp=g;break;}}
  if(!gp){input.gPitch=input.gRoll=input.gYaw=input.gThr=0;pad.connected=false;return;}
  pad.connected=true;pad.id=gp.id;
  const ax=gp.axes,bt=gp.buttons,bv=i=>bt[i]?(typeof bt[i]==='object'?bt[i].value:bt[i]):0,pressed=i=>bt[i]&&(bt[i].pressed||bv(i)>0.5);
  input.gRoll=dz(ax[0]||0);input.gPitch=dz(ax[1]||0);input.gYaw=dz(ax[2]||0);input.gThr=bv(7)-bv(6);
  input.padFire=pressed(0)||pressed(5);
  const any=Math.abs(input.gRoll)+Math.abs(input.gPitch)+Math.abs(input.gYaw)+Math.abs(input.gThr)>0.05;
  const edges=[];for(let i=0;i<bt.length;i++){const p=pressed(i);if(p&&!pad.prev[i])edges.push(i);pad.prev[i]=p;}
  if(any||edges.length)input.device='manette';
  for(const b of edges)onPadButton(b);
  pad.gp=gp;
}
function rumble(strength,ms){try{const a=pad.gp&&pad.gp.vibrationActuator;if(a&&a.playEffect)a.playEffect('dual-rumble',{duration:ms,strongMagnitude:strength,weakMagnitude:strength*0.7}).catch(()=>{});}catch(e){}}
function readInputs(dt){
  const k=c=>keys.has(c)?1:0;
  const tP=(k('KeyS')||k('ArrowDown'))-(k('KeyW')||k('ArrowUp'));
  const tR=(k('KeyD')||k('ArrowRight'))-(k('KeyA')||k('ArrowLeft'));
  const tY=k('KeyE')-k('KeyQ');
  const ramp=(v,t)=>v+clamp(t-v,-dt*4,dt*4);
  input.kPitch=ramp(input.kPitch,tP);input.kRoll=ramp(input.kRoll,tR);input.kYaw=ramp(input.kYaw,tY);
  if(locked){const d=Math.exp(-dt*1.1);input.mx*=d;input.my*=d;}
  const inv=settings.invert?-1:1,tc=v=>v*(0.35+0.65*Math.abs(v));
  input.pitch=clamp(input.kPitch+input.my+input.gPitch+tc(touch.sy),-1,1)*inv;
  input.roll=clamp(input.kRoll+input.mx+input.gRoll+tc(touch.sx),-1,1);
  input.yaw=clamp(input.kYaw+input.gYaw+touch.yaw,-1,1);
  input.fireHeld=!!(keys.has('Space')||keys.has('Enter')||mouseDown&&locked||input.padFire||touch.fire);
  let thr=(k('KeyR')||k('ShiftLeft')||k('ShiftRight')||k('PageUp')||k('NumpadAdd'))-(k('KeyF')||k('PageDown')||k('NumpadSubtract'));
  thr+=input.gThr||0;
  const w=wheelAcc;wheelAcc=0;
  return thr*0.55*dt+w;
}
function onKeyAction(c){
  if(game.state==='playing'){
    if(c==='KeyC')cycleCamera();
    else if(c==='KeyP'||c==='Escape')setPause(true);
    else if(c==='KeyH')cycleAide();
    else if(c==='Space'||c==='Enter')input.fireEdge=true;
    else if(c==='KeyT'&&game.momoActive)finishAfterMomo();
  }else if(game.state==='paused'){
    if(c==='KeyP'||c==='Escape')setPause(false);
  }else if(game.state==='cinematic'){
    if(c==='Escape'||c==='Enter'||c==='Space')cinematicNext(keys.has('Escape'));
  }else if(game.state==='credits'){
    if(c==='Escape'||c==='Enter')endCredits();
  }else if(game.state==='title'){
    if(c==='Enter'&&UI.canStart())UI.start();
  }
}
function onPadButton(b){
  if(game.state==='playing'){if(b===3)cycleCamera();else if(b===9||b===8)setPause(true);else if(b===0||b===5)input.fireEdge=true;}
  else if(game.state==='paused'){if(b===9)setPause(false);}
  else if(game.state==='cinematic'){if(b===0||b===9)cinematicNext(false);}
  else if(game.state==='credits'){if(b===0||b===9)endCredits();}
  else if(game.state==='title'){if((b===0||b===9)&&UI.canStart())UI.start();}
}
function cycleCamera(){game.cam=(game.cam+1)%3;}
function cycleAide(){const o=['complete','standard','expert'];settings.aide=o[(o.indexOf(settings.aide)+1)%3];saveSettings();addMsg('Aide à la visée : '+aide().label,'',1.4,'#9fd8ff');}
function setPause(p){
  if(p&&game.state==='playing'){game.state='paused';UI.showPause(true);if(document.pointerLockElement)document.exitPointerLock();}
  else if(!p&&game.state==='paused'){game.state='playing';UI.showPause(false);requestLock();}
}

/* ===== Messages et particules ===== */
function addMsg(txt,sub,t=1.8,col='#f4c95d'){game.msgs.push({txt,sub:sub||'',t,max:t,col});if(game.msgs.length>4)game.msgs.shift();}
function spark(p,n,cols,sp=12,life=1,g=6,s=0.22){
  for(let i=0;i<n&&particles.length<700;i++){
    const d=norm([Math.random()-0.5,Math.random()*0.9+0.1,Math.random()-0.5]),v=sp*(0.4+Math.random()*0.8);
    particles.push({p:[...p],v:mulS(d,v),life:life*(0.6+Math.random()*0.6),max:life,s:s*(0.6+Math.random()),c:cols[i%cols.length],g,kind:'spark'});
  }
}
const sfx=()=>audioOn?NM.sfx:null;

/* ===== Cheminées ===== */
function initChimGrid(){
  chimGrid=new Map();
  for(const c of city.chimneys){const k=Math.floor(c.x/64)*100003+Math.floor(c.z/64);let l=chimGrid.get(k);if(!l){l=[];chimGrid.set(k,l);}l.push(c);}
}
function chimsNear(x,z){const out=[],i0=Math.floor(x/64),j0=Math.floor(z/64);
  for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++){const l=chimGrid.get(i*100003+j);if(l)for(const c of l)out.push(c);}return out;}
function blinkPhase(c){return (game.tPlay+c.ph)%6;}
function chActive(c){
  if(!c.marked||c.done)return false;
  if(c.kind==='momo')return game.momoActive&&!game.momoDone;
  if(c.district!==game.d)return false;
  if(c.kind==='blink')return blinkPhase(c)<4;
  return true;
}
function activeChims(){return city.chimneys.filter(chActive);}

/* ===== Vol ===== */
function qFromHeading(h,pitch=0,roll=0){
  return Q.mul(Q.axis([0,1,0],-h),Q.mul(Q.axis([1,0,0],pitch),Q.axis([0,0,1],-roll)));
}
function stepSleigh(dt,thrDelta,roll,pitch,yaw,auto){
  const P=sleigh,st=P.stun>0?0.5:1;
  if(thrDelta!==0)P.thrIdle=0;else P.thrIdle+=dt;
  P.throttle=clamp(P.throttle+thrDelta,0,1);
  if(P.thrIdle>2)P.throttle+=((C.SPEED_CRUISE-C.SPEED_MIN)/(C.SPEED_MAX-C.SPEED_MIN)-P.throttle)*(1-Math.exp(-dt*0.8));
  const yrT=(roll+yaw*0.6)*C.YAW_RATE*st;
  let yrAdd=0;
  // hors zone : virage automatique vers le centre
  const px=P.pos[0],pz=P.pos[2],m=350;
  if(px<PLAY_RECT.x0-m||px>PLAY_RECT.x1+m||pz<PLAY_RECT.z0-m||pz>PLAY_RECT.z1+m||
     (px<PLAY_RECT.x0||px>PLAY_RECT.x1||pz<PLAY_RECT.z0||pz>PLAY_RECT.z1)&&auto){
    const tx=(PLAY_RECT.x0+PLAY_RECT.x1)/2-px,tz=(PLAY_RECT.z0+PLAY_RECT.z1)/2-pz,want=Math.atan2(tx,-tz);
    let df=want-P.heading;df=Math.atan2(Math.sin(df),Math.cos(df));yrAdd=clamp(df*2,-0.8,0.8);game.outMsg=true;
  }else game.outMsg=false;
  const yrTarget=yrAdd||yrT;
  P.yr+=(yrTarget-P.yr)*(1-Math.exp(-dt*6));
  P.heading+=P.yr*dt;
  let vsT=-pitch*C.VS_MAX*st;
  if(P.assist>0){vsT=C.VS_MAX;P.assist-=dt;}
  P.vs+=(vsT-P.vs)*(1-Math.exp(-dt*3.5));
  const tgt=lerp(C.SPEED_MIN,C.SPEED_MAX,P.throttle);
  P.speed+=(tgt-P.speed)*(1-Math.exp(-dt*1.2));
  const fx=Math.sin(P.heading),fz=-Math.cos(P.heading);
  P.kick=mulS(P.kick,Math.exp(-dt*3));
  P.vel=[fx*P.speed+P.kick[0],P.vs+P.kick[1],fz*P.speed+P.kick[2]];
  P.pos=add(P.pos,mulS(P.vel,dt));
  // altitude : plancher 10 m au-dessus du sol, plafond doux
  const fl=meshHeight(P.pos[0],P.pos[2])+C.ALT_MIN;
  if(P.pos[1]<fl){P.pos[1]=fl;if(P.vs<0)P.vs=0;}
  if(P.pos[1]>220&&P.vs>0)P.vs*=Math.exp(-dt*6);
  if(P.pos[1]>C.ALT_MAX){P.pos[1]=C.ALT_MAX;P.vs=Math.min(P.vs,0);}
  P.q=qFromHeading(P.heading,clamp(P.vs/C.VS_MAX,-1,1)*C.PITCH_VIS,P.yr/C.YAW_RATE*C.BANK_MAX);
  P.bob+=dt;
  if(P.inv>0)P.inv-=dt;if(P.stun>0)P.stun-=dt;
}
function fwdFlat(){return [Math.sin(sleigh.heading),0,-Math.cos(sleigh.heading)];}
function collideSleigh(){
  const P=sleigh;if(P.inv>0)return;
  const f=fwdFlat();let best=null;
  for(const [off,r] of C.SPHERES){const c=add(P.pos,mulS(f,off)),h=world.collide(c,r);if(h&&(!best||h.depth>best.depth))best=h;}
  if(best)onSleighHit(best);
}
function onSleighHit(h){
  const P=sleigh,n=h.n;
  P.pos=add(P.pos,mulS(n,h.depth+1));
  // réflexion de la vitesse
  const v=P.vel,vn=dot(v,n),r=sub(v,mulS(n,1.6*vn));
  const hx=r[0],hz=r[2];
  if(Math.hypot(n[0],n[2])>0.3&&Math.hypot(hx,hz)>1)P.heading=Math.atan2(hx,-hz);
  P.kick=mulS(n,9);
  if(n[1]>0.4)P.vs=Math.max(P.vs,C.VS_MAX*0.8);
  P.speed=Math.max(C.SPEED_MIN,P.speed*0.6);
  P.throttle=clamp((P.speed-C.SPEED_MIN)/(C.SPEED_MAX-C.SPEED_MIN),0,1);
  game.ammo=Math.max(0,game.ammo-C.HIT_AMMO);game.tLeft-=C.HIT_TIME;
  game.chain=0;game.chainT=0;
  P.stun=C.STUN;P.inv=C.INV;
  const S=game.stats[game.d];if(S)S.hits++;
  game.shake=0.5;rumble(0.6,250);
  spark(P.pos,40,[[1,1,1],[1,0.85,0.4]],14,1.2,8,0.5);
  const s=sfx();if(s){s.ko();s.tone(1900,0.3,0.05,'sine',0.05,0.7);s.tone(1500,0.35,0.04,'sine',0.12,0.7);}
  addMsg('Aïe ! On a frôlé un toit','−'+C.HIT_AMMO+' cadeaux, −'+C.HIT_TIME+' s',1.8,'#ff8a7a');
  const now=game.tPlay;game.hitTimes=game.hitTimes.filter(t=>now-t<15);game.hitTimes.push(now);
  if(game.hitTimes.length>=3){P.assist=1.5;game.hitTimes=[];addMsg('Pilote automatique','le traîneau remonte',1.8,'#9fd8ff');}
}

/* ===== Cadeaux ===== */
const WIND_K=0.35;
function gStep(p,v,h,wind){
  v[1]-=C.G*h;const f=Math.exp(-C.K*h);v[0]*=f;v[2]*=f;v[0]+=wind[0]*WIND_K*h;v[2]+=wind[1]*WIND_K*h;
  p[0]+=v[0]*h;p[1]+=v[1]*h;p[2]+=v[2]*h;
}
const SOFF=[0,-1.1,0];
function giftSpawn(){
  const P=sleigh,an=MODELS.traineau.anchors.lancer||[0,1.6,1],loc=add(SOFF,mulS(an,C.SCALE));
  return {p:add(P.pos,Q.rot(P.q,loc)),v:add(mulS(P.vel,1.0),Q.rot(P.q,[0,-2,0]))};
}
function momoNear(){
  if(!game.momoActive||game.momoDone)return false;
  const c=city.chimneys[city.landmarks.momo.chim];return Math.hypot(c.x-sleigh.pos[0],c.z-sleigh.pos[2])<140;
}
function throwGift(){
  const special=momoNear();
  if(!special&&game.ammo<=0){if(game.msgs&&game.msgs.some(m=>m.txt==='Plus de cadeaux !'))return false;addMsg('Plus de cadeaux !','Cherche un nuage magique ou le sapin',1.6,'#ffb0a0');const s=sfx();if(s)s.click();return false;}
  const sp=giftSpawn();
  const cols=[[1.0,0.35,0.35],[0.35,0.9,0.5],[0.4,0.6,1.0],[1.0,0.85,0.35],[0.9,0.5,1.0]];
  gifts.push({p:sp.p,v:sp.v,prev:[...sp.p],state:'fall',age:0,tint:special?[1.7,1.2,0.35]:cols[game.throws%cols.length],spin:Math.random()*6,special,bounces:0,fade:3});
  game.throws++;
  if(!special)game.ammo--;
  const s=sfx();if(s){s.noise(0.12,1400,0.12);s.tone(520,0.1,0.1,'triangle',0,0.5);}
  if(!game.tipsDone.throw){game.tipsDone.throw=true;if(game.d===0&&!game.tipsDone.t3){game.tipsDone.t3=true;setTip('L\'anneau blanc montre où tombera le cadeau. Il devient vert au-dessus d\'une cheminée.',5);}}
  return true;
}
function predictDrop(){
  const sp=giftSpawn(),p=sp.p,v=sp.v,h=1/60,pts=[[...p]];
  let hit=null,imp=null,nearest=null;
  const near=activeChims();
  const cap=aide().cap;
  for(let i=0;i<420;i++){
    const prevY=p[1],px=p[0],pz=p[2];
    gStep(p,v,h,game.wind);
    for(const c of near){
      if(prevY>c.y&&p[1]<=c.y){const t=(prevY-c.y)/(prevY-p[1]),x=px+(p[0]-px)*t,z=pz+(p[2]-pz)*t;
        const dd=Math.hypot(x-c.x,z-c.z);if(!nearest||dd<nearest.d)nearest={c,d:dd};
        if(dd<=c.r*cap*1.2){hit=c;}}
    }
    if(i%12===0)pts.push([...p]);
    const sf=world.surface(p[0],p[2]);
    if(p[1]<=sf){const t=clamp((prevY-sf)/Math.max(1e-6,prevY-p[1]),0,1);imp=[px+(p[0]-px)*t,sf,pz+(p[2]-pz)*t];break;}
    if(hit)break;
  }
  if(!imp){imp=hit?[hit.x,hit.y,hit.z]:[...p];}
  if(hit)imp=[hit.x,hit.y,hit.z];
  pts.push(imp);
  return {pts,impact:imp,hit,nearest};
}
function updateGifts(dt){
  gAcc+=dt;let n=0;
  while(gAcc>=1/60&&n++<10){gAcc-=1/60;for(const g of gifts)stepGift(g,1/60);}
  gifts=gifts.filter(g=>g.fade>0);
}
function stepGift(g,h){
  g.age+=h;g.spin+=h*4;
  if(g.state==='rest'){g.fade-=h;return;}
  g.prev=[...g.p];
  if(g.state==='fall'&&aide().magnet){
    for(const c of chimsNear(g.p[0],g.p[2])){if(!chActive(c))continue;const hy=g.p[1]-c.y,dx=c.x-g.p[0],dz=c.z-g.p[2],d=Math.hypot(dx,dz);
      if(hy>0&&hy<18&&d<3&&d>0.01){g.v[0]+=dx/d*6*h;g.v[2]+=dz/d*6*h;}}
  }
  gStep(g.p,g.v,h,game.wind);
  if(g.state==='fall'){
    for(const c of chimsNear(g.p[0],g.p[2])){
      if(g.prev[1]>c.y&&g.p[1]<=c.y){
        const t=(g.prev[1]-c.y)/(g.prev[1]-g.p[1]),x=g.prev[0]+(g.p[0]-g.prev[0])*t,z=g.prev[2]+(g.p[2]-g.prev[2])*t,d=Math.hypot(x-c.x,z-c.z);
        if(chActive(c)){
          const rEff=c.r*aide().cap;
          if(d<=rEff){deliver(g,c,d,rEff);g.fade=0;return;}
        }else if(d<1.4&&c.district!=null){
          addMsg('Pas d\'enfant sage ici','',1.4,'#c8d6e8');g.chainBroken=true;breakChain(true);g.fade=0;
          spark([c.x,c.y,c.z],8,[[0.9,0.9,1]],6,0.8,4,0.25);return;
        }
      }
    }
  }
  const sf=world.surface(g.p[0],g.p[2]);
  if(g.p[1]<=sf){
    g.p[1]=sf;
    if(g.state==='fall'){breakChain(false);const S=game.stats[game.d];if(S)S.miss++;spark(g.p,12,[[1,1,1],[0.8,0.9,1]],6,0.8,6,0.3);}
    g.bounces++;
    if(g.bounces>=3){g.state='rest';g.v=[0,0,0];}
    else{g.state='bounce';g.v=[g.v[0]*0.3,g.bounces===1?4:2,g.v[2]*0.3];}
  }
}
function breakChain(){game.chain=0;game.chainT=0;}
function deliver(g,c,d,rEff){
  const A=aide(),ratio=d/rEff,K=KIND[c.kind];
  const prec=ratio<0.30?['PARFAIT !',300]:ratio<0.65?['Super !',200]:['Bien !',100];
  if(game.chainT>0)game.chain++;else game.chain=1;
  game.chainT=C.CHAIN_T;
  const mult=Math.min(1+0.5*(game.chain-1),4);
  let pts=c.kind==='momo'?1000:Math.round(prec[1]*K.mult*mult*A.mult/10)*10;
  game.score+=pts;
  const S=game.stats[game.d];
  c.done=true;c.flash=0.4;c.star=3;c.deliveredAt=game.tPlay;
  game.noDeliv=0;
  if(c.kind==='momo'){game.momoDone=true;addMsg('Cadeau doré livré !','+1000',2.5,'#ffe08a');}
  else{game.deliv++;if(S){S.deliv++;S.ratio+=ratio;S.n++;if(c.kind==='or')S.or++;}addMsg(prec[0]+' +'+pts,game.chain>1?'COMBO ×'+mult.toFixed(1):(K.mult>1?'×'+K.mult:''),1.8,ratio<0.3?'#ffe08a':'#f4c95d');}
  const b=city.buildings[c.bi];
  for(const ck of city.chunks)if(ck.bld.includes(b)){rebuildGlow(city,ck);break;}
  spark([c.x,c.y+1,c.z],40,[[0.3,1,0.5],[1,0.85,0.3],[1,1,1]],16,1.4,5,0.4);
  rumble(0.35,120);
  const s=sfx();if(s){if(prec[1]===300){s.bell(1568);s.jingle();}else s.ok();if(game.chain===3||c.kind==='momo')hoho();}
  if(c.kind==='momo')setTimeout(()=>{if(game.state==='playing')finishAfterMomo();},1200);
}
function hoho(){
  const s=sfx();if(!s||!s.ctx())return;
  const c=s.ctx(),t=c.currentTime,f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=600;f.connect(s._g);
  for(let i=0;i<3;i++){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(130,t+i*0.28);o.frequency.exponentialRampToValueAtTime(110,t+i*0.28+0.22);
    g.gain.setValueAtTime(0.0001,t+i*0.28);g.gain.exponentialRampToValueAtTime(0.16,t+i*0.28+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+i*0.28+0.22);
    o.connect(g);g.connect(f);o.start(t+i*0.28);o.stop(t+i*0.28+0.26);}
}

/* ===== Réserve : nuages magiques et sapin géant ===== */
function updateRefill(dt){
  const P=sleigh;
  for(const c of city.magic){
    if(c.spent>0){c.spent-=dt;continue;}
    const inside=Math.hypot(P.pos[0]-c.x,P.pos[1]-c.y,P.pos[2]-c.z)<(c.gold?42:32);
    if(inside&&game.ammo<C.AMMO){
      c.acc=(c.acc||0)+dt*(c.gold?8:4);c.gave=true;
      while(c.acc>=1&&game.ammo<C.AMMO){c.acc-=1;game.ammo++;const s=sfx();if(s)s.tone(660*Math.pow(2,game.ammo/12),0.07,0.08,'triangle');}
      spark(P.pos,1,[[1,0.85,0.4]],6,0.8,-2,0.4);
    }
    if(c.gave&&(!inside||game.ammo>=C.AMMO)){c.gave=false;c.spent=20;c.acc=0;}
  }
  game.sapinCool=Math.max(0,game.sapinCool-dt);
  const g=city.sapinGeant;
  if(Math.hypot(P.pos[0]-g.x,P.pos[2]-g.z)<40&&P.pos[1]-g.y<70&&game.sapinCool<=0&&game.ammo<C.AMMO){
    game.ammo=C.AMMO;game.sapinCool=8;
    const s=sfx();if(s){s.jingle();hoho();}
    if(!game.sapinUsed){game.sapinUsed=true;game.tLeft+=10;addMsg('Ho ho ho !','+10 s',2,'#9dffb0');}else addMsg('Ho ho ho !','Réserve pleine',1.6,'#9dffb0');
    spark(P.pos,30,[[1,0.85,0.3],[1,0.3,0.3],[0.3,1,0.5]],14,1.4,4,0.4);
  }
}

/* ===== Nuit ===== */
let FOG=[0.05,0.08,0.18],ZEN=[0.01,0.02,0.075],MOON=norm([-0.55,0.25,-0.7]),STAR=1,AUR=1,SUNCOL=[0.28,0.34,0.55],AMBMUL=1,FOGFAR=2600,NIGHTP=0;
const NIGHT={fog:[[0.05,0.08,0.18],[0.07,0.11,0.24],[0.55,0.38,0.46]],zen:[[0.010,0.020,0.075],[0.015,0.035,0.10],[0.20,0.22,0.45]],
  moon:[[-0.55,0.25,-0.70],[0.0,0.65,-0.70],[0.60,0.20,-0.65]],star:[1,1,0.1],sun:[[0.28,0.34,0.55],[0.30,0.37,0.60],[0.70,0.55,0.50]]};
function updateNight(p,blend){
  const seg=(a)=>p<0.5?lerp3(a[0],a[1],p/0.5):lerp3(a[1],a[2],(p-0.5)/0.5);
  const fogN=p<0.5?lerp3(NIGHT.fog[0],NIGHT.fog[1],p/0.5):lerp3(NIGHT.fog[1],NIGHT.fog[2],smooth(0.5,1,p)*0.9);
  const dawn=NIGHT;
  FOG=lerp3(fogN,dawn.fog[2],blend);ZEN=lerp3(seg(dawn.zen),dawn.zen[2],blend);
  MOON=norm(lerp3(seg(dawn.moon),dawn.moon[2],blend));
  const star=(p<0.5?1:lerp(1,0.1,smooth(0.5,1,p)));STAR=lerp(star,0.1,blend);
  SUNCOL=lerp3(seg(dawn.sun),dawn.sun[2],blend);
  AUR=(1-smooth(0.75,1,p))*(1-blend);
  const aube=Math.max(blend,smooth(0.8,1,p));
  AMBMUL=lerp(1,1.4,aube);FOGFAR=lerp(2600,2200,aube);NIGHTP=p;
}
const nightProgress=()=>Math.min(1,(game.elapsedDone+game.tDist)/C.NIGHT_TOTAL);

/* ===== Quartiers ===== */
function resetDistrictTargets(d){for(const c of city.chimneys)if(c.district===d&&c.marked&&c.kind!=='momo'){c.done=false;c.flash=0;c.star=0;}
  for(const ck of city.chunks)rebuildGlow(city,ck);}
function startDistrict(d,retry){
  const D=DISTRICTS[d];
  game.d=d;game.quota=D.quota;game.tLeft=D.time;game.deliv=0;game.chain=0;game.chainT=0;game.ammo=C.AMMO;game.cool=0;
  game.dawn=false;game.dawnT=0;game.noDeliv=0;game.tDist=0;game.endPending=0;game.hitTimes=[];game.momoActive=false;
  if(retry){game.score=game.scoreAtStart;game.time=game.timeAtStart;}else{game.scoreAtStart=game.score;game.timeAtStart=game.time;}
  game.stats[d]={t:0,deliv:0,miss:0,hits:0,ratio:0,n:0,or:0,score:0};
  resetDistrictTargets(d);
  for(const c of city.magic){c.spent=0;c.acc=0;c.gave=false;}
  gifts=[];
  const s=D.start;
  sleigh.pos=[s.x,s.y,s.z];sleigh.heading=s.h;sleigh.speed=C.SPEED_CRUISE;sleigh.vs=0;sleigh.throttle=0.364;sleigh.thrIdle=0;sleigh.yr=0;sleigh.kick=[0,0,0];
  sleigh.inv=0;sleigh.stun=0;sleigh.assist=0;sleigh.q=qFromHeading(s.h);sleigh.visible=true;
  input.mx=input.my=0;
  game.wind=[0,0];
  game.state='intro';game.introT=3;game.cam=0;
  cam.off=Q.rot(sleigh.q,[0,22,34]);cam.pos=add(sleigh.pos,cam.off);
  UI.showCard(true,d);UI.hideToast();
  const sf=sfx();if(sf)sf.bell(1046);
}
function beginPlay(){game.state='playing';UI.showCard(false);requestLock();}
function checkQuota(){
  if(game.endPending>0||game.state!=='playing')return;
  if(game.deliv>=game.quota){
    if(game.d===3&&!game.momoDone&&!game.momoActive){
      game.momoActive=true;addMsg(TEXTS.momoHint,'',4,'#ff9aa8');UI.toast(TEXTS.momoToast,[{label:'Terminer la tournée (T)',onClick:finishAfterMomo}]);
      const s=sfx();if(s)s.fanfare();return;
    }
    if(game.d!==3||game.momoDone)game.endPending=1.0;
  }
}
function finishAfterMomo(){if(game.state!=='playing')return;game.momoActive=false;UI.hideToast();game.endPending=0.6;}
function finishDistrictFlow(prolonged){
  const d=game.d,S=game.stats[d];
  game.state='district_end';
  UI.hideToast();
  S.t=game.tDist;S.prolonged=!!(prolonged||game.dawn);game.prolonged[d]=S.prolonged;
  const timeB=prolonged?0:Math.round(10*Math.max(0,game.tLeft)),ammoB=20*game.ammo,perfect=(S.hits===0&&S.miss===0&&!S.prolonged)?500:0,orB=250*S.or;
  const bonus=timeB+ammoB+perfect+orB;
  game.score+=bonus;S.score=game.score-game.scoreAtStart;
  game.elapsedDone+=game.tDist;
  const s=sfx();if(s){s.fanfare();hoho();}
  UI.districtEnd({d,S,bonus,timeB,ammoB,perfect,orB,last:d===3});
}
function nextDistrict(){
  const d=game.d+1;
  if(d>3){startCinematic();return;}
  game.dawn=false;startDistrict(d,false);
}
function retryDistrict(){
  UI.closeModals();
  game.elapsedDone=DISTRICTS.slice(0,game.d).reduce((a,_,i)=>a+(game.stats[i]?game.stats[i].t:0),0);
  startDistrict(game.d,true);
}
function skipDistrict(){
  if(game.deliv<4)return;
  UI.closeModals();
  game.prolonged[game.d]=true;
  finishDistrictFlow(true);
}
function totalStars(){
  const done=game.prolonged.length&&game.stats.length>=4;
  let st=1;if(game.score>=C.STAR2)st=2;if(game.score>=C.STAR3&&!game.prolonged.some(x=>x))st=3;
  return st;
}

/* ===== Cinématique et crédits ===== */
function startCinematic(){
  game.state='cinematic';game.cardI=0;game.cardT=0;game.cam=1;
  sleigh.pos=[850,115,-485];sleigh.heading=Math.PI/2;sleigh.speed=C.SPEED_CRUISE;sleigh.vs=0;sleigh.yr=0;sleigh.kick=[0,0,0];sleigh.inv=0;sleigh.q=qFromHeading(sleigh.heading);cam.orbit=0;UI.hideToast();UI.closeModals();
  const s=sfx();if(s)s.bell(1318);
  UI.showEndCard(cardText(0),0);
  music.bpm=100;music.melodyOnly='B';
}
function cardText(i){
  if(i===3)return game.momoDone?TEXTS.endMomoDelivered:TEXTS.endMomoMissed;
  return TEXTS.endCards[i];
}
function cinematicNext(skipAll){
  if(game.state!=='cinematic')return;
  if(skipAll){startCredits();return;}
  game.cardI++;game.cardT=0;
  if(game.cardI>=TEXTS.endCards.length){startCredits();return;}
  UI.showEndCard(cardText(game.cardI),game.cardI);
}
function startCredits(){
  game.state='credits';UI.hideEndCard();UI.showCredits();
}
function endCredits(){
  if(game.state!=='credits')return;
  UI.hideCredits();finishTour();
}
function finishTour(over){
  if(game.finished)return;game.finished=true;
  const o=Object.assign({score:game.score,stars:totalStars(),temps:Math.round(game.time)},over||{});
  game.state='over';UI.closeModals();UI.hideEndCard();UI.hideCredits();
  UI.victory(o);
}

/* ===== Boucle de mise à jour ===== */
function titleStep(dt){
  const g=city.sapinGeant,t=performance.now()/1000;
  sleigh.pos=[g.x+Math.cos(t*0.15)*70,g.y+95+Math.sin(t*0.7)*2,g.z+Math.sin(t*0.15)*70];
  sleigh.heading=t*0.15+Math.PI;sleigh.speed=22;sleigh.vs=0;sleigh.yr=0.4;
  sleigh.q=qFromHeading(sleigh.heading,0,0.25);sleigh.bob+=dt;
}
function update(dt){
  pollPad();
  const thr=readInputs(dt);
  const S=game.state;
  if(S!=='paused'){
    if(S==='playing')playStep(dt,thr);
    else if(S==='intro'){stepSleigh(dt,0,0,0,0,true);game.introT-=dt;if(game.introT<=0)beginPlay();}
    else if(S==='title')titleStep(dt);
    else if(S==='cinematic'||S==='credits'||S==='district_end'||S==='over'){stepSleigh(dt,0,S==='cinematic'?0.12:0.2,0,0,true);}
    if(S==='cinematic'){game.cardT+=dt;if(game.cardT>=5)cinematicNext(false);}
    if(S==='credits')UI.creditsStep(dt);
    updateGifts(dt);
    for(const p of particles){if(p.kind==='spark')p.v[1]-=p.g*dt;else p.v[1]+=0;p.p=add(p.p,mulS(p.v,dt));p.v=mulS(p.v,Math.exp(-dt*(p.kind==='smoke'?0.4:0.8)));p.life-=dt;}
    particles=particles.filter(p=>p.life>0);
    for(const m of game.msgs)m.t-=dt;game.msgs=game.msgs.filter(m=>m.t>0);
    game.shake=Math.max(0,game.shake-dt);
    for(const c of city.chimneys){if(c.flash>0)c.flash-=dt;if(c.star>0)c.star-=dt;}
    // l'aube
    const wantDawn=(game.dawn||S==='cinematic'||S==='credits'||S==='over')?1:0;
    game.dawnBlend+=clamp(wantDawn-game.dawnBlend,-dt/10,dt/10);
    updateNight(S==='cinematic'||S==='credits'||S==='over'?1:nightProgress(),game.dawnBlend);
    if(S==='title')updateNight(0.0,0);
    spawnAmbient(dt);
  }
  ensureTerrain(sleigh.pos);
  updateCamera(dt);
  UI.audioUpdate(dt);
}
function setTip(t,dur=5){game.tip=t;game.tipT=dur;}
function playStep(dt,thr){
  game.tPlay+=dt;game.time+=dt;game.tDist+=dt;
  game.wind=game.d===3?[3.5*Math.cos(game.tPlay/9+0.7),3.5*Math.sin(game.tPlay/9)]:[0,0];
  const stunned=false;
  stepSleigh(dt,thr,input.roll,input.pitch,input.yaw,false);
  collideSleigh();
  // lancer
  game.cool-=dt;
  if(input.fireEdge){input.fireBuf=0.15;input.fireEdge=false;}
  const edge=input.fireBuf>0;input.fireBuf=Math.max(0,(input.fireBuf||0)-dt);
  if(game.cool<=0&&(edge||input.fireHeld)){
    if(throwGift())game.cool=edge?C.COOL:C.COOL_HOLD;else game.cool=0.3;
    input.fireBuf=0;
  }
  updateRefill(dt);
  // combo
  if(game.chainT>0){game.chainT-=dt;if(game.chainT<=0)game.chain=0;}
  // chrono
  if(!game.dawn){game.tLeft-=dt;if(game.tLeft<=0){game.tLeft=0;game.dawn=true;game.dawnT=0;addMsg('L\'aube approche…','plus de bonus de temps',3,'#ffb4c4');}}
  else{game.dawnT+=dt;game.noDeliv+=dt;if(game.noDeliv>=60&&!game.helpShown){game.helpShown=true;UI.helpMenu();}}
  if(game.endPending>0){game.endPending-=dt;if(game.endPending<=0)finishDistrictFlow(false);}
  else checkQuota();
  // tutoriel Q1
  if(game.d===0){
    const act=activeChims();let md=1e9;for(const c of act)md=Math.min(md,Math.hypot(c.x-sleigh.pos[0],c.z-sleigh.pos[2]));
    if(!game.tipsDone.t1&&md<300){game.tipsDone.t1=true;setTip('Pilote avec ZQSD / WASD (ou la souris). Survole le faisceau doré.',5);}
    else if(!game.tipsDone.t2&&md<120){game.tipsDone.t2=true;setTip('Appuie sur Espace pour lancer un cadeau !',5);}
    if(!game.tipsDone.t4&&game.ammo<=3&&game.tipsDone.t2){game.tipsDone.t4=true;setTip('Traverse un nuage doré pour recharger.',5);}
  }
  if(game.tipT>0){game.tipT-=dt;if(game.tipT<=0)game.tip=null;}
  if(game.d===0&&game.tPlay>180)game.tip=null;
}
/* fumée des cheminées, étincelles des nuages, flocons */
function spawnAmbient(dt){
  smokeT+=dt;
  if(smokeT>=0.25){
    smokeT=0;
    if(game.state==='title'||game.state==='intro'||game.state==='playing'||game.state==='cinematic'||game.state==='paused'||game.state==='district_end'){
      const c0=cam.pos;
      for(const c of city.chimneys){
        const dx=c.x-c0[0],dz=c.z-c0[2];
        if(dx*dx+dz*dz>420*420)continue;
        const act=chActive(c);
        if(!act&&Math.random()<0.45)continue;
        if(particles.length>600)break;
        particles.push({p:[c.x+(Math.random()-0.5)*0.4,c.y+0.3,c.z+(Math.random()-0.5)*0.4],v:[(Math.random()-0.5)*0.6,3,(Math.random()-0.5)*0.6],life:2.5,max:2.5,s:0.55,c:act?[1.0,0.85,0.55]:[0.8,0.8,0.85],g:0,kind:'smoke'});
      }
      for(const m of city.magic){if(m.spent>0)continue;if(Math.hypot(m.x-c0[0],m.z-c0[2])<700&&Math.random()<0.6)
        particles.push({p:[m.x+(Math.random()-0.5)*60,m.y+(Math.random()-0.3)*14,m.z+(Math.random()-0.5)*60],v:[0,2,0],life:1.4,max:1.4,s:0.6,c:[1,0.85,0.35],g:-1,kind:'spark'});}
    }
  }
}

/* ===== Caméra ===== */
function updateCamera(dt){
  const P=sleigh,hq=Q.axis([0,1,0],-P.heading),fwd=fwdFlat();
  let eye,f,upHint=[0,1,0],fov;
  if(game.state==='title'){
    cam.orbit+=dt*0.12;
    const o=[Math.sin(cam.orbit)*38,12+Math.sin(cam.orbit*0.7)*4,Math.cos(cam.orbit)*38];
    eye=add(P.pos,o);f=norm(sub(add(P.pos,[0,-8,0]),eye));fov=0.95;
  }else if(game.state==='cinematic'||game.state==='credits'||game.state==='over'){
    cam.orbit+=dt*0.1;
    eye=add(P.pos,[Math.sin(cam.orbit)*48,18+Math.sin(cam.orbit*0.5)*6,Math.cos(cam.orbit)*48]);f=norm(sub(add(P.pos,[0,0,0]),eye));fov=1.0;
  }else{
    let off=[0,6.5,26],look=[0,0,-40];
    let cmode=game.cam;if(game.state==='intro'){cmode=1;}
    if(cmode===1){off=[0,22,34];look=[0,0,-40];}
    else if(cmode===2){off=[0,38,14];look=[0,-30,-26];}
    const want=Q.rot(hq,off);
    cam.off=lerp3(cam.off,want,1-Math.exp(-dt*7));
    eye=add(P.pos,cam.off);
    const tgt=add(P.pos,Q.rot(hq,look));
    f=norm(sub(tgt,eye));
    if(cmode===2&&false)upHint=[0,1,0];
    fov=1.08+clamp((P.speed-22)/60,0,0.2);
    if(cmode===2)upHint=fwd;
  }
  const g=meshHeight(eye[0],eye[2])+3;if(eye[1]<g)eye[1]=g;
  if(game.shake>0){const s=game.shake*1.5;eye=add(eye,[(Math.random()-0.5)*s,(Math.random()-0.5)*s,(Math.random()-0.5)*s]);}
  cam.pos=eye;
  if(Math.abs(f[1])>0.97)upHint=fwd;
  const r=norm(cross(f,upHint));cam.f=f;cam.r=r;cam.u=cross(r,f);
  cam.fov+=(fov-cam.fov)*(1-Math.exp(-dt*4));
}

/* ===== Terrain ===== */
let terrain={mesh:null,cx:NaN,cz:NaN};
const terrainBuilder=new Builder(NCELL*NCELL*6+100);
function triColor(h,ny,x,z){
  const v=(hash2(Math.floor(x/CELL*0.5),Math.floor(z/CELL*0.5))-0.5)*0.06;
  if(ny<0.8)return [0.62+v,0.68+v,0.80+v];
  return [0.93+v,0.95+v,1.0];
}
function buildTerrain(cx,cz){
  const N=NCELL+1,H=new Float32Array(N*N),x0=cx-HALF,z0=cz-HALF;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++)H[j*N+i]=cityHeight(x0+i*CELL,z0+j*CELL);
  const b=terrainBuilder;b.n=0;
  const V=(i,j)=>[x0+i*CELL,H[j*N+i],z0+j*CELL];
  for(let j=0;j<NCELL;j++)for(let i=0;i<NCELL;i++){
    const A=V(i,j),B=V(i+1,j),Cc=V(i,j+1),D=V(i+1,j+1);
    for(const t of [[A,D,B],[A,Cc,D]]){
      const nr=norm(cross(sub(t[1],t[0]),sub(t[2],t[0])));
      b.tri(t[0],t[1],t[2],triColor((t[0][1]+t[1][1]+t[2][1])/3,Math.abs(nr[1]),t[0][0]+t[1][0],t[0][2]+t[2][2]),null,true);
    }
  }
  if(!terrain.mesh)terrain.mesh=new Mesh(b);else terrain.mesh.set(b);
  terrain.cx=cx;terrain.cz=cz;
}
function ensureTerrain(p,force){
  if(force||!(Math.abs(p[0]-terrain.cx)<900&&Math.abs(p[2]-terrain.cz)<900))buildTerrain(Math.round(p[0]/CELL)*CELL,Math.round(p[2]/CELL)*CELL);
}

/* ===== Rendu ===== */
let VP=IDENT,W=1,H=1,DPR=1;
const SUN_LAST={};
const B_beam=new Batch(4096),B_ring=new Batch(4096),B_spark=new Batch(4096),B_smoke=new Batch(4096),B_dots=new Batch(1024);
const FLAKES=[];for(let i=0;i<40;i++)FLAKES.push([Math.random()*50,Math.random()*30,Math.random()*50]);
function resize(){
  DPR=Math.min(window.devicePixelRatio||1,isTouch?1.5:1.5);W=innerWidth;H=innerHeight;
  glc.width=Math.floor(W*DPR);glc.height=Math.floor(H*DPR);const h=document.getElementById('hud');h.width=glc.width;h.height=glc.height;
}
window.addEventListener('resize',resize);window.addEventListener('orientationchange',()=>setTimeout(resize,250));resize();

function convoyMats(){
  const P=sleigh,out=[],t=performance.now()/1000;
  const sc=C.SCALE,hitch=(MODELS.traineau.anchors.attelage||[0,0.6,-1.6]);
  const hy=hitch[1]*sc+SOFF[1];
  const rn=MODELS.renne.anchors.harnais||[0,1.35,0],rOff=hy-rn[1]*sc;
  const zs=[-5.6,-8.8,-12.0,-15.2];
  let k=0;
  for(const z of zs)for(const x of [-1.3,1.3]){
    const ph=k*0.9,bob=Math.sin(t*8+ph)*0.25,tilt=Math.sin(t*8+ph+1)*0.08;k++;
    const q=Q.mul(P.q,Q.axis([1,0,0],tilt));
    out.push({m:'renne',M:trsMat(q,add(P.pos,Q.rot(P.q,[x,rOff+bob,z])),sc)});
  }
  const bob=Math.sin(t*8+0.5)*0.25,q=Q.mul(P.q,Q.axis([1,0,0],Math.sin(t*8+1.5)*0.08));
  out.push({m:'rodolphe',M:trsMat(q,add(P.pos,Q.rot(P.q,[0,rOff+bob,-19.6])),sc*1.05),nose:add(P.pos,Q.rot(P.q,[0,rOff+bob+1.7*sc,-19.6-1.25*sc]))});
  return out;
}
let M_TRACES=null;
function buildTraces(){
  const b=new Builder(256),col=[0.28,0.2,0.12],hy=(MODELS.traineau.anchors.attelage||[0,0.6,-1.6])[1]*C.SCALE+SOFF[1]+0.1;
  for(const x of [-1.3,1.3])b.box(x,hy+0.1,-11.5,0.07,0.07,19,col);
  b.box(0,hy,-11,0.08,0.08,17,col);
  b.box(0,hy,-2.3,2.6,0.07,0.07,col);
  M_TRACES=new Mesh(b);
}
function render(){
  drawStats.draws=0;drawStats.tris=0;
  gl.viewport(0,0,glc.width,glc.height);
  gl.clearColor(FOG[0],FOG[1],FOG[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const aspect=W/H,tanY=Math.tan(cam.fov/2),time=performance.now()/1000;
  gl.disable(gl.DEPTH_TEST);gl.depthMask(false);gl.disable(gl.BLEND);
  gl.useProgram(P_SKY.p);
  gl.disableVertexAttribArray(A_NRM);gl.disableVertexAttribArray(A_COL);
  gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);gl.enableVertexAttribArray(A_SKY);gl.vertexAttribPointer(A_SKY,2,gl.FLOAT,false,0,0);
  const su=P_SKY.u;
  gl.uniform3fv(su.uF,cam.f);gl.uniform3fv(su.uR,cam.r);gl.uniform3fv(su.uU,cam.u);gl.uniform3fv(su.uMoon,MOON);gl.uniform3fv(su.uFog,FOG);gl.uniform3fv(su.uZen,ZEN);
  gl.uniform2f(su.uTan,tanY*aspect,tanY);gl.uniform1f(su.uStar,STAR);gl.uniform1f(su.uAur,AUR);gl.uniform1f(su.uTime,time);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);
  gl.useProgram(P_MAIN.p);
  VP=mat4mul(perspective(cam.fov,aspect,0.4,5000),viewMat(cam.pos,cam.r,cam.u,cam.f));
  const u=P_MAIN.u;
  gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform3fv(u.uSun,MOON);gl.uniform3fv(u.uCam,cam.pos);gl.uniform3fv(u.uFog,FOG);
  gl.uniform3fv(u.uSunCol,SUNCOL);gl.uniform3fv(u.uAmbLo,[0.14*AMBMUL,0.16*AMBMUL,0.26*AMBMUL]);gl.uniform3fv(u.uAmbHi,[0.30*AMBMUL,0.38*AMBMUL,0.58*AMBMUL]);
  gl.uniform1f(u.uFogNear,300);gl.uniform1f(u.uFogFar,FOGFAR);
  if(terrain.mesh)draw(terrain.mesh,IDENT);
  gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);
  if(roadMesh)draw(roadMesh,IDENT);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  // chunks de ville
  const f=cam.f;
  for(const c of chunkList){
    const dx=c.cx-cam.pos[0],dz=c.cz-cam.pos[2],d=Math.hypot(dx,dz);
    if(d>2400)continue;
    if(d>380&&(dx*f[0]+dz*f[2])/d<-0.35)continue;
    draw(c.bodyMesh,IDENT);
    if(c.glowMesh)draw(c.glowMesh,IDENT,[1,1,1],1);
  }
  // convoi
  const P=sleigh;
  if(P.visible&&!(P.inv>0&&Math.floor(time*12)%2===0)){
    const sc=C.SCALE,Ms=trsMat(P.q,add(P.pos,Q.rot(P.q,SOFF)),sc);
    draw(MODELS.traineau.mesh,Ms);
    if(MODELS.traineau.glowMesh)draw(MODELS.traineau.glowMesh,Ms,[1,1,1],1);
    const sn=MODELS.traineau.anchors.siege||[0,1.1,0.55];
    draw(MODELS.santa.mesh,trsMat(P.q,add(P.pos,Q.rot(P.q,add(SOFF,mulS(sn,sc)))),sc));
    draw(M_TRACES,trsMat(P.q,P.pos,1));
    for(const r of convoyMats()){
      const mm=MODELS[r.m];draw(mm.mesh,r.M);
      if(mm.glowMesh)draw(mm.glowMesh,r.M,[1,1,1],1);
    }
  }
  // cadeaux
  for(const g of gifts){
    const a=g.state==='rest'?Math.min(1,g.fade/1):1;
    draw(MODELS.cadeau.mesh,trsMat(Q.axis([0,1,0],g.spin),g.p,1.1*(g.special?1.5:1)*a),g.tint);
  }
  // nuages magiques (opaques semi-lumineux) puis décor
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  // lots dynamiques
  B_beam.clear();B_ring.clear();B_spark.clear();B_smoke.clear();B_dots.clear();
  const pul=0.28+0.06*Math.sin(time*4);
  const showT=game.state==='playing'||game.state==='intro'||game.state==='paused'||game.state==='district_end';
  if(showT){
    for(const c of city.chimneys){
      if(!c.marked&&!(c.flash>0)&&!(c.star>0))continue;
      const dx=c.x-cam.pos[0],dz=c.z-cam.pos[2],dd=Math.hypot(dx,dz);if(dd>2300)continue;
      const act=chActive(c);
      if(act){
        let col=KIND[c.kind].col;
        if(c.kind==='momo'){const alt=Math.floor(time*2)%2===0;col=alt?[0.9,0.15,0.2]:[0.2,0.8,0.4];}
        let vis=1;if(c.kind==='blink'){const ph=blinkPhase(c);if(ph>3.5&&Math.floor(time*10)%2===0)vis=0.2;}
        B_beam.b.tube(c.x,c.y,c.z,0.9,70,mulS(col,vis),8);
        B_ring.b.ring(c.x,c.y+0.15,c.z,c.r*aide().cap+0.4,0.28,col,16,4,time*1.5);
        if(c.kind==='or'&&Math.random()<0.4)particles.push({p:[c.x+(Math.random()-0.5)*2,c.y+Math.random()*3,c.z+(Math.random()-0.5)*2],v:[0,1.5,0],life:1,max:1,s:0.25,c:[1,0.95,0.6],g:0,kind:'spark'});
      }
      if(c.flash>0)B_beam.b.tube(c.x,c.y,c.z,1.1,50,[0.3,1.0,0.5],8);
      if(c.star>0)B_spark.b.sphere(c.x,c.y+8+Math.sin(time*3)*0.5,c.z,0.8,[1,0.85,0.3],3,5);
    }
  }
  // boules clignotantes place du sapin
  if(Math.hypot(cam.pos[0]-city.plaza.x,cam.pos[2]-city.plaza.z)<900){
    for(let i=0;i<24;i++){const a=i/24*6.2832,r=14+(i%3)*9,y=3+(i%4)*2.2;
      const on=Math.sin(time*3+i)>-0.2,col=[[1,0.25,0.25],[0.3,1,0.5],[1,0.85,0.3],[0.4,0.6,1]][i%4];
      if(on)B_spark.b.sphere(city.plaza.x+Math.cos(a)*r*1.3,city.plaza.y!==undefined?0:y,city.plaza.z+Math.sin(a)*r*1.3,0.35,col,3,5);}
  }
  // particules
  for(const p of particles){
    const k=p.life/p.max;
    if(p.kind==='smoke')B_smoke.b.sphere(p.p[0],p.p[1],p.p[2],p.s*(2.2-k*1.2),p.c,3,5);
    else B_spark.b.sphere(p.p[0],p.p[1],p.p[2],p.s*(0.4+k),p.c,3,5);
  }
  // flocons 3D
  for(let i=0;i<FLAKES.length;i++){
    const fl=FLAKES[i];
    const x=cam.pos[0]+(((fl[0]-cam.pos[0])%50)+75)%50-25,y=cam.pos[1]+(((fl[1]-time*6-cam.pos[1])%30)+45)%30-15,z=cam.pos[2]+(((fl[2]-cam.pos[2])%50)+75)%50-25;
    B_spark.b.sphere(x,y,z,0.07,[1,1,1],2,4);
  }
  // prédicteur
  let pred=null;
  if(game.state==='playing'&&aide().pred){
    pred=predictDrop();
    const green=!!pred.hit,pulse=green?1+0.1*Math.sin(time*10):1,col=green?[0.3,1,0.5]:[1,1,1];
    B_ring.b.ring(pred.impact[0],pred.impact[1]+0.3,pred.impact[2],2.6*pulse,0.35,col,20,4,0);
    if(aide().arc)for(let i=1;i<pred.pts.length-1;i++)B_dots.ball(pred.pts[i],0.4,[1,1,1]);
  }
  game.pred=pred;
  gl.depthMask(false);
  B_beam.flush(1,pul);B_smoke.flush(0.5,0.5);B_ring.flush(0.9,0.9);B_spark.flush(1,0.9);B_dots.flush(1,0.6);
  // nuages
  for(const c of city.clouds)draw(M_CLOUD,trsMat(c.q,[c.x,c.y,c.z],c.s),[0.55,0.62,0.8],0.15,0.55);
  for(const m of city.magic){
    const sp=m.spent>0;
    const inside=Math.hypot(cam.pos[0]-m.x,cam.pos[1]-m.y,cam.pos[2]-m.z)<(m.gold?80:60);
    draw(M_CLOUD,trsMat(QI,[m.x,m.y,m.z],m.gold?0.6:0.45),sp?[0.45,0.45,0.52]:(m.gold?[1.0,0.8,0.3]:[1.0,0.85,0.75]),sp?0.1:0.6,inside?0.22:0.85);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
}
