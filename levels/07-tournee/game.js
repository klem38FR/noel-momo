'use strict';
/* La Tournée - logique de jeu : vol simulateur (modèle de Ciel Libre), cadeaux, cheminées, quartiers, secrets, nuit, caméra, rendu. */

/* ===== TEXTES MODIFIABLES (Momo est la joueuse : on s'adresse à elle au féminin / avec « tu ») ===== */
const TEXTS={
  player:'Momo',
  momoHint:'Ta maison brille, Momo ! Livre-lui un cadeau spécial.',
  momoToast:'Quota atteint ! La maison de Momo t\'attend avec un cadeau doré.',
  endCards:[
    'Dans toute la ville, des fenêtres s\'allument. Les enfants dorment encore, mais les cheminées chantent.',
    'À côté de toi, le Père Fouettard serre le sac de cadeaux contre lui. Pour la première fois de l\'année, il sourit un tout petit peu.',
    'Rodolphe ralentit. Les neuf rennes soufflent des nuages de buée. Le Père Noël s\'étire : « Ho ho ho ! Tout est livré. »',
    null, // carte Momo (voir ci-dessous)
    'Au Pôle Nord, les lutins ont préparé le chocolat chaud. Le traîneau tourne, le soleil se lève sur les glaces.',
    'Joyeux Noël, Momo !'],
  endMomoDelivered:'Et chez toi, Momo, un cadeau tout doré t\'attend sous le sapin. Il y a des surprises qu\'on n\'oublie pas.',
  endMomoMissed:'Quelque part, ta petite lettre, Momo, n\'a pas encore reçu de réponse. Il reste un peu de nuit pour y penser.',
  creditsThanks:'Merci d\'avoir joué, Momo. Joyeux Noël !',
  victoryTitle:'Joyeux Noël, Momo !',
};

/* ===== Objectifs secrets (mêmes identifiants et titres que secrets.json ; jamais annoncés avant d'être trouvés) ===== */
const SEC={sansfaute:['sans-faute','Livraison sans faute'],arche:['arche','Sous l\'arche'],parfait:['tir-parfait','Droit au cœur'],
  tonneau:['tonneau','Tonneau de Noël'],nuages:['nuages','La tête dans les nuages']};
const CHAPTER_ID='07-tournee';
function secret(k){const s=SEC[k];return NM.findSecret(CHAPTER_ID,s[0],s[1]);}

/* ===== Constantes réglables ===== */
const C={
  // modèle de vol (celui de Ciel Libre, remis à l'échelle de la ville)
  STALL:15,LIFT0:8,THRUST:12,VMAX:42,GRAV:6.5,SINK:14,PITCH:1.0,ROLL:2.1,YAW:0.5,TURNK:14,ALT_MAX:420,THR0:0.3,
  G:14,K:0.12,COOL:0.35,COOL_HOLD:0.5,AMMO:12,CHAIN_T:12,SCALE:1.4,INV:2.5,STUN:0.8,
  SPHERES:[[0,3.0],[9,3.0],[18,2.5]],  // décalage vers l'avant (m) et rayon
  LOCK_T:1,LOCK_DIST:230,LOCK_KEEP:330,  // verrouillage : durée dans le viseur (s), portée pour verrouiller / garder la cible (m)
  NIGHT_TOTAL:DISTRICTS.reduce((a,d)=>a+d.time,0),STAR2:7000,STAR3:16000,
};
C.DRAG=C.THRUST/(C.VMAX*C.VMAX);
const AIDE={
  complete:{label:'Complète',pred:true,arc:true,magnet:true,cap:1,mult:1},
  standard:{label:'Standard',pred:true,arc:false,magnet:false,cap:0.8,mult:1.15},
  expert:{label:'Expert',pred:false,arc:false,magnet:false,cap:0.55,mult:1.3},
};
/* Difficulté (NM.settings().difficulte) : temps, tolérance des cheminées, vent, pénalité de collision, stabilisation du roulis */
const DIFFS={
  facile:{time:1.3,tol:1.25,wind:0,wind0:0,hitAmmo:0,hitTime:0,level:0.3},
  normal:{time:1,tol:1,wind:2.5,wind0:0,hitAmmo:2,hitTime:3,level:0.12},
  difficile:{time:0.8,tol:0.8,wind:4.5,wind0:1.8,hitAmmo:3,hitTime:5,level:0},
};
let NS=NM.settings();addEventListener('nm:settings',()=>{NS=NM.settings();});
const diff=()=>DIFFS[NS.difficulte]||DIFFS.normal;
/* options propres au chapitre (écran titre) : en plus des paramètres communs */
const settings=Object.assign({invert:false,aide:'complete',vue:3},((NM.load().settings||{}).tournee)||{});
function saveSettings(){NM.save({settings:Object.assign({},NM.load().settings,{tournee:{invert:settings.invert,aide:settings.aide,vue:settings.vue}})});}
/* aide à la visée : NM.settings().aideVisee (désactivable) + niveau choisi à l'écran titre */
const aide=()=>NS.aideVisee?(AIDE[settings.aide]||AIDE.complete):AIDE.expert;
const capOf=()=>aide().cap*diff().tol;

/* ===== État ===== */
const game={state:'title',d:0,time:0,tPlay:0,tDist:0,elapsedDone:0,tLeft:150,score:0,scoreAtStart:0,timeAtStart:0,deliv:0,quota:8,chain:0,chainT:0,
  ammo:12,cool:0,dawn:false,dawnT:0,dawnBlend:0,noDeliv:0,cam:0,shake:0,msgs:[],momoActive:false,momoDone:false,sapinUsed:false,sapinCool:0,
  stats:[],finished:false,endPending:0,wind:[0,0],tip:null,tipsDone:{},introT:0,hitTimes:[],prolonged:[false,false],
  throws:0,cardT:0,cardI:0,creditsY:0,anyKey:0,outMsg:false,helpShown:false,tipT:0,noFire:0,slowT:0};
const sleigh={pos:[0,80,0],q:[0,0,0,1],heading:0,speed:23,vs:0,throttle:0.3,pr:0,rr:0,yr:0,lift:1,vel:[23,0,0],visible:true,inv:0,stun:0,kick:[0,0,0],assist:0,rec:0,bob:0};
let gifts=[],particles=[],gAcc=0,smokeT=0;
let MODELS=null,city=null,world=null,roadMesh=null,chunkList=[],chimGrid=new Map();
const cam={pos:[0,80,0],off:[0,6,24],up:[0,1,0],f:[0,0,-1],r:[1,0,0],u:[0,1,0],fov:1.08,orbit:0};
let audioOn=false;
/* suivi des secrets de vol */
const sec={prevBank:0,rollAcc:0,rollIdle:0,prevPos:null};

/* ===== Entrées ===== */
const keys=new Set();
const input={pitch:0,roll:0,yaw:0,kPitch:0,kRoll:0,kYaw:0,mx:0,my:0,gPitch:0,gRoll:0,gYaw:0,gThr:0,fireEdge:false,fireHeld:false,padFire:false,fireBuf:0,device:'clavier',touchUI:false};
let mouseDown=false,mousePos=[0,0],locked=false,wheelAcc=0;
const pad={connected:false,id:'',prev:[]};
const isTouch=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches);
const touch={sx:0,sy:0,yaw:0,fire:false,stickId:null,thrId:null,ox:0,oy:0};
const settingsOpen=()=>!!document.querySelector('.nm-settings-overlay');
window.addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','PageUp','PageDown'].includes(e.code)&&(game.state==='playing'||game.state==='intro'))e.preventDefault();
  if(e.repeat){keys.add(e.code);return;}
  keys.add(e.code);input.device='clavier';
  onKeyAction(e.code,e);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();if(game.state==='playing')setPause(true);});
glc.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch')return;
  if(e.button===2){if(game.state==='playing')cycleCamera();return;}
  mouseDown=true;input.device='souris';
  if(game.state==='playing'){
    if(!locked){requestLock();if(!('requestPointerLock' in glc))input.fireEdge=true;}
    else input.fireEdge=true;
  }
});
window.addEventListener('mouseup',()=>{mouseDown=false;});
glc.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('mousemove',e=>{
  mousePos=[e.clientX,e.clientY];
  if(locked&&game.state==='playing'){
    /* manche virtuel : le déplacement de la souris pousse le manche, qui revient doucement au centre */
    const k=0.0035*NS.sensibilite;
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
  if(!gp){input.gPitch=input.gRoll=input.gYaw=input.gThr=0;input.padFire=false;pad.connected=false;return;}
  pad.connected=true;pad.id=gp.id;
  const ax=gp.axes,bt=gp.buttons,bv=i=>bt[i]?(typeof bt[i]==='object'?bt[i].value:bt[i]):0,pressed=i=>bt[i]&&(bt[i].pressed||bv(i)>0.5);
  /* stick gauche : roulis (x) et tangage (y) ; stick droit ou LB/RB : lacet ; RT/LT (ou croix haut/bas) : gaz ; A : cadeau */
  const gain=clamp(NS.sensibilite,0.5,1.6);
  input.gRoll=dz(ax[0]||0)*gain;input.gPitch=dz(ax[1]||0)*gain;
  input.gYaw=dz(ax[2]||0)*gain+(pressed(5)?1:0)-(pressed(4)?1:0);
  input.gThr=bv(7)-bv(6)+bv(12)-bv(13);
  input.padFire=pressed(0);
  const any=Math.abs(input.gRoll)+Math.abs(input.gPitch)+Math.abs(input.gYaw)+Math.abs(input.gThr)>0.05;
  const edges=[];for(let i=0;i<bt.length;i++){const p=pressed(i);if(p&&!pad.prev[i])edges.push(i);pad.prev[i]=p;}
  if(any||edges.length)input.device='manette';
  for(const b of edges)onPadButton(b);
  pad.gp=gp;
}
const rumble=(s,ms)=>NM.rumble(s,ms);
function readInputs(dt){
  const k=c=>keys.has(c)?1:0;
  /* S / flèche bas = tirer le manche (cabrer) ; W / flèche haut = piquer, comme sur un vrai manche */
  const tP=(k('KeyS')||k('ArrowDown'))-(k('KeyW')||k('ArrowUp'));
  const tR=(k('KeyD')||k('ArrowRight'))-(k('KeyA')||k('ArrowLeft'));
  const tY=k('KeyE')-k('KeyQ');
  const ramp=(v,t)=>v+clamp(t-v,-dt*4,dt*4);
  input.kPitch=ramp(input.kPitch,tP);input.kRoll=ramp(input.kRoll,tR);input.kYaw=ramp(input.kYaw,tY);
  if(locked){const d=Math.exp(-dt*1.1);input.mx*=d;input.my*=d;}
  const inv=(settings.invert||NS.inverserY)?-1:1,tc=v=>v*(0.35+0.65*Math.abs(v));
  input.pitch=clamp(input.kPitch+input.my+input.gPitch+tc(touch.sy),-1,1)*inv;
  input.roll=clamp(input.kRoll+input.mx+input.gRoll+tc(touch.sx),-1,1);
  input.yaw=clamp(input.kYaw+input.gYaw+touch.yaw,-1,1);
  input.fireHeld=!!(keys.has('Space')||keys.has('Enter')||mouseDown&&locked||input.padFire||touch.fire);
  let thr=(k('KeyR')||k('ShiftLeft')||k('ShiftRight')||k('PageUp')||k('NumpadAdd'))-(k('KeyF')||k('PageDown')||k('NumpadSubtract'));
  thr+=input.gThr||0;
  const w=wheelAcc;wheelAcc=0;
  return thr*0.55*dt+w;
}
function onKeyAction(c,e){
  if(game.state==='playing'){
    if(c==='KeyC')cycleCamera();
    else if(c==='KeyP'||c==='Escape')setPause(true);
    else if(c==='KeyH')toggleAide();
    else if(c==='Space'||c==='Enter')input.fireEdge=true;
    else if(c==='KeyT'&&game.momoActive)finishAfterMomo();
  }else if(game.state==='paused'){
    if(c==='Escape'||c==='KeyP'){
      const ov=document.querySelector('.nm-settings-overlay');
      if(ov){const b=ov.querySelector('.nm-row button');if(b)b.click();}else setPause(false);
    }
  }else if(game.state==='cinematic'){
    if(c==='Escape')cinematicNext(true);else if(c==='Enter'||c==='Space')cinematicNext(false);
  }else if(game.state==='credits'){
    if(c==='Escape'||c==='Enter'||c==='Space')endCredits();
  }else if(game.state==='title'){
    const t=e&&e.target&&e.target.tagName;
    if(c==='Enter'&&UI.canStart()&&!settingsOpen()&&!/BUTTON|SELECT|INPUT/.test(t||''))UI.start();
  }
}
function onPadButton(b){
  if(game.state==='playing'){if(b===3)cycleCamera();else if(b===9||b===8)setPause(true);else if(b===0)input.fireEdge=true;}
  else if(game.state==='paused'){if(b===9&&!settingsOpen())setPause(false);}
  else if(game.state==='cinematic'){if(b===0||b===9)cinematicNext(false);else if(b===1||b===8)cinematicNext(true);}
  else if(game.state==='credits'){if(b===0||b===9||b===1)endCredits();}
  else if(game.state==='title'){if((b===9||b===0&&!/SELECT|INPUT/.test((document.activeElement||{}).tagName||''))&&UI.canStart()&&!settingsOpen())UI.start();}
}
/* Vues : 3 = plongeante (par défaut : traîneau et toits vus d'en haut, pour viser), 0 = poursuite, 1 = large, 2 = cockpit */
const VUES=[3,0,1,2],VUE_NOM={3:'Vue plongeante',0:'Vue poursuite',1:'Vue large',2:'Vue cockpit'};
function cycleCamera(){
  game.cam=VUES[(VUES.indexOf(game.cam)+1)%VUES.length];settings.vue=game.cam;saveSettings();
  game.msgs=game.msgs.filter(m=>!m.vue);addMsg(VUE_NOM[game.cam],'',1,'#9fd8ff');game.msgs[game.msgs.length-1].vue=true;
}
function toggleAide(){NM.setSetting('aideVisee',!NM.settings().aideVisee);addMsg('Aide à la visée : '+(NM.settings().aideVisee?aide().label:'désactivée'),'',1.4,'#9fd8ff');}
function setPause(p){
  if(p&&game.state==='playing'){game.state='paused';UI.showPause(true);if(document.pointerLockElement)document.exitPointerLock();}
  else if(!p&&game.state==='paused'){game.state='playing';UI.showPause(false);game.noFire=0.5;requestLock();}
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

/* ===== Vol : modèle de Ciel Libre (quaternions, virage coordonné, portance, décrochage) ===== */
function qFromHeading(h,pitch=0,roll=0){
  return Q.mul(Q.axis([0,1,0],-h),Q.mul(Q.axis([1,0,0],pitch),Q.axis([0,0,1],-roll)));
}
const fwdOf=q=>Q.rot(q,[0,0,-1]);
function bankAngle(q=sleigh.q){const r=Q.rot(q,[1,0,0]),u=Q.rot(q,[0,1,0]);return Math.atan2(-r[1],u[1]);}
function rotArc(a,b){
  const d=clamp(dot(a,b),-1,1);let ax=cross(a,b);
  if(len(ax)<1e-5){if(d>0)return QI;ax=Q.rot(sleigh.q,[1,0,0]);return Q.axis(norm(ax),Math.PI);}
  return Q.axis(norm(ax),Math.acos(d));
}
/* pilote automatique (intro, cinématique, fin de quartier) : maintient une inclinaison et une altitude */
function autoCtl(bankT=0,altT=null){
  const P=sleigh,f=fwdOf(P.q),bank=bankAngle();
  const t=altT===null?0:clamp((altT-P.pos[1])*0.012,-0.2,0.2);
  return {pitch:clamp((t-f[1])*3,-1,1),roll:clamp((bankT-bank)*2.5,-1,1),yaw:0};
}
function stepSleigh(dt,thrDelta,ctl,auto){
  const P=sleigh,st=P.stun>0?0.5:1;
  P.throttle=clamp(P.throttle+thrDelta,0,1);
  const auth=clamp(P.speed/22,0.3,1.2),sm=1-Math.exp(-dt*6);
  P.pr+=(ctl.pitch*C.PITCH*auth*st-P.pr)*sm;
  P.rr+=(ctl.roll*C.ROLL*auth*st-P.rr)*sm;
  P.yr+=(ctl.yaw*C.YAW*auth*st-P.yr)*sm;
  P.q=Q.mul(P.q,Q.axis([1,0,0],P.pr*dt));
  P.q=Q.mul(P.q,Q.axis([0,0,1],-P.rr*dt));
  P.q=Q.mul(P.q,Q.axis([0,1,0],-P.yr*dt));
  let fwd=fwdOf(P.q);const right=Q.rot(P.q,[1,0,0]);
  const lift=clamp((P.speed-C.LIFT0)/(C.STALL-C.LIFT0),0,1);P.lift=lift;
  // virage coordonné : l'inclinaison fait tourner le traîneau (plus serré quand on ralentit)
  P.q=Q.mul(Q.axis([0,1,0],right[1]*C.TURNK/clamp(P.speed,12,40)*lift*dt),P.q);
  // décrochage doux : le nez tombe
  if(lift<1){const ax=cross(fwd,[0,-1,0]);if(len(ax)>0.05)P.q=Q.mul(Q.axis(norm(ax),(1-lift)*1.1*dt),P.q);}
  // hors de la zone de jeu : le traîneau est ramené doucement vers la ville
  const px=P.pos[0],pz=P.pos[2];
  game.outMsg=false;
  if(px<PLAY_RECT.x0||px>PLAY_RECT.x1||pz<PLAY_RECT.z0||pz>PLAY_RECT.z1){
    const tx=(PLAY_RECT.x0+PLAY_RECT.x1)/2-px,tz=(PLAY_RECT.z0+PLAY_RECT.z1)/2-pz,want=Math.atan2(tx,-tz);
    const f2=fwdOf(P.q);let df=want-Math.atan2(f2[0],-f2[2]);df=Math.atan2(Math.sin(df),Math.cos(df));
    P.q=Q.mul(Q.axis([0,1,0],-clamp(df*1.5,-0.8,0.8)*dt),P.q);game.outMsg=true;
  }
  // plafond doux
  if(P.pos[1]>C.ALT_MAX-25){
    const f2=fwdOf(P.q);if(f2[1]>0){const ax=cross(f2,[0,-1,0]);if(len(ax)>0.05)P.q=Q.mul(Q.axis(norm(ax),clamp((P.pos[1]-(C.ALT_MAX-25))/25,0,1)*1.2*dt),P.q);}
  }
  P.q=Q.norm(P.q);
  fwd=fwdOf(P.q);
  const acc=P.throttle*C.THRUST-C.DRAG*P.speed*P.speed-C.GRAV*fwd[1];
  P.speed=Math.max(0,P.speed+acc*dt);
  P.vs+=(-(1-lift)*C.SINK-P.vs)*(1-Math.exp(-dt*1.6));
  P.kick=mulS(P.kick,Math.exp(-dt*3));
  P.vel=[fwd[0]*P.speed+P.kick[0],fwd[1]*P.speed+P.vs+P.kick[1],fwd[2]*P.speed+P.kick[2]];
  P.pos=add(P.pos,mulS(P.vel,dt));
  if(P.pos[1]>C.ALT_MAX)P.pos[1]=C.ALT_MAX;
  P.heading=Math.atan2(fwd[0],-fwd[2]);
  P.bob+=dt;
  if(P.inv>0)P.inv-=dt;if(P.stun>0)P.stun-=dt;if(P.rec>0)P.rec-=dt;
}
function collideSleigh(){
  const P=sleigh;
  if(P.inv<=0){
    const f=fwdOf(P.q);let best=null;
    for(const [off,r] of C.SPHERES){const c=add(P.pos,mulS(f,off)),h=world.collide(c,r);if(h&&(!best||h.depth>best.depth))best=h;}
    if(best)onSleighHit(best);
  }
  // plancher dur : on ne traverse jamais le sol
  const fl=meshHeight(P.pos[0],P.pos[2])+4;if(P.pos[1]<fl){P.pos[1]=fl;if(P.vs<0)P.vs=0;}
}
/* collision : on rebondit (jamais de mort), petite pénalité selon la difficulté */
function onSleighHit(h){
  const P=sleigh,n=h.n,D=diff();
  P.pos=add(P.pos,mulS(n,h.depth+1));
  const f=fwdOf(P.q),v=mulS(f,P.speed),vn=dot(v,n);
  let r=sub(v,mulS(n,1.6*Math.min(vn,0)));
  if(n[1]>0.4)r[1]=Math.max(r[1],P.speed*0.35);
  if(len(r)<1)r=[n[0],0.4,n[2]];
  P.q=Q.norm(Q.mul(rotArc(f,norm(r)),P.q));
  P.kick=mulS(n,9);P.vs=0;P.rec=1.4;
  P.speed=Math.max(C.STALL+5,P.speed*0.7);
  game.ammo=Math.max(0,game.ammo-D.hitAmmo);game.tLeft-=D.hitTime;
  game.chain=0;game.chainT=0;
  P.stun=C.STUN;P.inv=C.INV;
  const S=game.stats[game.d];if(S)S.hits++;
  game.shake=0.5;rumble(0.6,250);
  spark(P.pos,40,[[1,1,1],[1,0.85,0.4]],14,1.2,8,0.5);
  const s=sfx();if(s){s.ko();s.tone(1900,0.3,0.05,'sine',0.05,0.7);s.tone(1500,0.35,0.04,'sine',0.12,0.7);}
  addMsg('Aïe ! On a frôlé un obstacle',(D.hitAmmo||D.hitTime)?'−'+D.hitAmmo+' cadeaux, −'+D.hitTime+' s':'',1.8,'#ff8a7a');
  const now=game.tPlay;game.hitTimes=game.hitTimes.filter(t=>now-t<15);game.hitTimes.push(now);
  if(game.hitTimes.length>=3){P.assist=1.5;game.hitTimes=[];addMsg('Pilote automatique','le traîneau remonte',1.8,'#9fd8ff');}
}

/* ===== Secrets de vol : arche, tonneau, nuages hauts ===== */
function secretsStep(dt){
  const P=sleigh;
  // arche
  const pp=sec.prevPos;
  if(pp){
    const a=pp[0]-ARCH.x,b=P.pos[0]-ARCH.x;
    if(a*b<0){
      const t=a/(a-b),y=pp[1]+(P.pos[1]-pp[1])*t,z=pp[2]+(P.pos[2]-pp[2])*t;
      if(Math.abs(z-ARCH.z)<ARCH.gap-1&&y>meshHeight(ARCH.x,ARCH.z)+5&&y<ARCH.under-2)secret('arche');
    }
  }
  sec.prevPos=[...P.pos];
  // tonneau complet : un tour entier d'inclinaison dans le même sens
  const bank=bankAngle();let d=bank-sec.prevBank;d=Math.atan2(Math.sin(d),Math.cos(d));sec.prevBank=bank;
  if(Math.abs(P.rr)>0.8){sec.rollIdle=0;if(sec.rollAcc===0||Math.sign(d)===Math.sign(sec.rollAcc))sec.rollAcc+=d;else sec.rollAcc=d;}
  else{sec.rollIdle+=dt;if(sec.rollIdle>0.8)sec.rollAcc=0;}
  if(Math.abs(sec.rollAcc)>=Math.PI*2-0.35){secret('tonneau');sec.rollAcc=0;}
  // nuages les plus hauts : les toucher tous les trois
  for(const c of city.high){
    if(c.touched)continue;
    const dx=P.pos[0]-c.x,dz=P.pos[2]-c.z,dy=P.pos[1]-c.y;
    if(dx*dx+dz*dz<(78*c.s)**2&&Math.abs(dy)<42*c.s){
      c.touched=true;spark(P.pos,50,[[1,0.95,0.6],[1,1,1],[0.7,0.85,1]],18,1.6,-1,0.7);
      const s=sfx();if(s)s.bell(1760);
    }
  }
  if(city.high.every(c=>c.touched))secret('nuages');
}
function checkNoMiss(){
  const S0=game.stats[0],S1=game.stats[1];
  if(!S0||!S1)return;
  if(S0.miss+S1.miss===0&&game.deliv>=DISTRICTS[1].quota&&game.stats[0].deliv>=DISTRICTS[0].quota&&!game.prolonged[0]&&!game.prolonged[1])secret('sansfaute');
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
  return {p:add(P.pos,Q.rot(P.q,loc)),v:add(mulS(P.vel,1.0),[0,-2,0])};
}
function momoNear(){
  if(!game.momoActive||game.momoDone)return false;
  const c=city.chimneys[city.landmarks.momo.chim];return Math.hypot(c.x-sleigh.pos[0],c.z-sleigh.pos[2])<140;
}
const giftKey=()=>input.device==='manette'?'A':input.device==='souris'?'clic gauche':'Espace';
/* ===== Verrouillage : une cheminée gardée 1 s dans le viseur devient la cible ; le cadeau suivant y va tout seul ===== */
const lock={cand:null,t:0,target:null,lost:0,ring:null};
function resetLock(){lock.cand=lock.target=null;lock.t=lock.lost=0;lock.ring=null;}
/* cible encore valable, même pendant l'extinction d'une cheminée clignotante */
function lockable(c){return c&&c.marked&&!c.done&&!c.incoming&&(c.kind==='momo'?game.momoActive&&!game.momoDone:c.district===game.d);}
/* viseur à l'écran : point de chute prévu en vue plongeante ; sinon un cercle sous le centre, là où passent les toits */
function aimRing(){
  const m=Math.min(W,H);
  if(game.cam!==3)return {x:W/2,y:H*[0.70,0.66,0.66][game.cam],r:m*0.13};
  const p=(game.pred||predictDrop()).impact,s=project(p);
  return {x:clamp((s.x*0.5+0.5)*W,m*0.2,W-m*0.2),y:clamp((0.5-s.y*0.5)*H,m*0.2,H-m*0.28),r:m*0.13};
}
function updateLock(dt){
  const P=sleigh,f=fwdOf(P.q),R=lock.ring=aimRing();
  if(lock.target){
    const c=lock.target,dx=c.x-P.pos[0],dz=c.z-P.pos[2],d=Math.hypot(dx,dz),back=dx*f[0]+dz*f[2]<-45;
    if(!lockable(c)||d>C.LOCK_KEEP)lock.target=null;
    else{lock.lost=back?lock.lost+dt:0;if(lock.lost>1)lock.target=null;}
    if(!lock.target){lock.cand=null;lock.t=0;lock.lost=0;}
    else return;
  }
  let best=null,bs=1e9;
  for(const c of city.chimneys){
    if(!lockable(c)||Math.hypot(c.x-P.pos[0],c.z-P.pos[2])>C.LOCK_DIST||P.pos[1]<c.y+4)continue;
    const s=project([c.x,c.y,c.z]);if(s.w<=0)continue;
    let q=Math.hypot((s.x*0.5+0.5)*W-R.x,(0.5-s.y*0.5)*H-R.y)/R.r;
    if(c===lock.cand)q*=0.8;               // on garde la même candidate tant qu'elle reste dans le viseur
    if(q<=1&&q<bs){bs=q;best=c;}
  }
  if(best&&best===lock.cand){
    lock.t+=dt;
    if(lock.t>=C.LOCK_T){lock.target=best;lock.lost=0;lock.n=(lock.n||0)+1;rumble(0.3,90);const s=sfx();if(s){s.tone(1320,0.08,0.09,'square');s.tone(1760,0.12,0.09,'square',0.09);}}
  }else if(!best&&lock.cand&&lockable(lock.cand)&&lock.t>0){lock.t-=dt*2;if(lock.t<=0){lock.cand=null;lock.t=0;}}   // sortie brève du viseur : la jauge redescend sans repartir de zéro
  else{lock.cand=best;lock.t=0;}
}
/* cadeau guidé : arc de cercle du traîneau jusqu'à la cheminée verrouillée */
function guideGift(g){
  const c=g.target,k=Math.min(1,g.age/g.T),e=k*(0.55+0.45*k);
  g.p=[lerp(g.from[0],c.x,e),lerp(g.from[1],c.y,k*k)+Math.sin(k*Math.PI)*g.arc,lerp(g.from[2],c.z,e)];
  if(k<1)return;
  c.incoming=false;g.fade=0;
  if(!c.done)deliver(g,c,c.r*capOf()*0.45,c.r*capOf());
}
function throwGift(){
  const target=lockable(lock.target)?lock.target:null,special=target?target.kind==='momo':momoNear();
  if(!special&&game.ammo<=0){if(game.msgs&&game.msgs.some(m=>m.txt==='Plus de cadeaux !'))return false;addMsg('Plus de cadeaux !','Cherche un nuage doré ou le grand sapin',1.6,'#ffb0a0');const s=sfx();if(s)s.click();return false;}
  const sp=giftSpawn();
  const cols=[[1.0,0.35,0.35],[0.35,0.9,0.5],[0.4,0.6,1.0],[1.0,0.85,0.35],[0.9,0.5,1.0]];
  gifts.push({p:sp.p,v:sp.v,prev:[...sp.p],state:'fall',age:0,tint:special?[1.7,1.2,0.35]:cols[game.throws%cols.length],spin:Math.random()*6,special,bounces:0,fade:3});
  if(target){const g=gifts[gifts.length-1],d=Math.hypot(target.x-sp.p[0],target.z-sp.p[2]);
    Object.assign(g,{state:'guide',target,from:[...sp.p],T:clamp(d/65,1.1,3.6),arc:4+d*0.05});target.incoming=true;resetLock();}
  game.throws++;
  if(!special)game.ammo--;
  const s=sfx();if(s){s.noise(0.12,1400,0.12);s.tone(520,0.1,0.1,'triangle',0,0.5);}
  if(!game.tipsDone.throw){game.tipsDone.throw=true;if(game.d===0&&!game.tipsDone.t3){game.tipsDone.t3=true;setTip('L\'anneau montre où tombera le cadeau. Il devient vert au-dessus d\'une cheminée.',5);}}
  return true;
}
function predictDrop(){
  const sp=giftSpawn(),p=sp.p,v=sp.v,h=1/60,pts=[[...p]];
  let hit=null,imp=null,hitPos=null;
  const near=activeChims(),cap=capOf();
  for(let i=0;i<420;i++){
    const prevY=p[1],px=p[0],pz=p[2];
    gStep(p,v,h,game.wind);
    for(const c of near){
      if(prevY>c.y&&p[1]<=c.y){const t=(prevY-c.y)/(prevY-p[1]),x=px+(p[0]-px)*t,z=pz+(p[2]-pz)*t;
        if(Math.hypot(x-c.x,z-c.z)<=c.r*cap*1.2){hit=c;hitPos=[x,c.y,z];}}
    }
    if(i%12===0)pts.push([...p]);
    const sf=world.surface(p[0],p[2]);
    if(p[1]<=sf){const t=clamp((prevY-sf)/Math.max(1e-6,prevY-p[1]),0,1);imp=[px+(p[0]-px)*t,sf,pz+(p[2]-pz)*t];break;}
    if(hit)break;
  }
  if(!imp)imp=[...p];
  if(hit)imp=hitPos;
  pts.push(imp);
  return {pts,impact:imp,hit};
}
function updateGifts(dt){
  gAcc+=dt;let n=0;
  while(gAcc>=1/60&&n++<10){gAcc-=1/60;for(const g of gifts)stepGift(g,1/60);}
  gifts=gifts.filter(g=>g.fade>0);
}
function missGift(){const S=game.stats[game.d];if(S)S.miss++;}
function stepGift(g,h){
  g.age+=h;g.spin+=h*4;
  if(g.state==='rest'){g.fade-=h;return;}
  g.prev=[...g.p];
  if(g.state==='guide'){guideGift(g);return;}
  if(g.state==='fall'&&aide().magnet&&!g.special){
    for(const c of chimsNear(g.p[0],g.p[2])){if(!chActive(c))continue;const hy=g.p[1]-c.y,dx=c.x-g.p[0],dz=c.z-g.p[2],d=Math.hypot(dx,dz);
      if(hy>0&&hy<18&&d<3&&d>0.01){g.v[0]+=dx/d*6*h;g.v[2]+=dz/d*6*h;}}
  }
  gStep(g.p,g.v,h,game.wind);
  if(g.state==='fall'){
    for(const c of chimsNear(g.p[0],g.p[2])){
      if(g.prev[1]>c.y&&g.p[1]<=c.y){
        const t=(g.prev[1]-c.y)/(g.prev[1]-g.p[1]),x=g.prev[0]+(g.p[0]-g.prev[0])*t,z=g.prev[2]+(g.p[2]-g.prev[2])*t,d=Math.hypot(x-c.x,z-c.z);
        if(chActive(c)){
          const rEff=c.r*capOf();
          if(d<=rEff){deliver(g,c,d,rEff);g.fade=0;return;}
        }else if(d<1.4&&c.district!=null){
          addMsg('Pas d\'enfant sage ici','',1.4,'#c8d6e8');breakChain();missGift();g.fade=0;
          spark([c.x,c.y,c.z],8,[[0.9,0.9,1]],6,0.8,4,0.25);return;
        }
      }
    }
  }
  const sf=world.surface(g.p[0],g.p[2]);
  if(g.p[1]<=sf){
    g.p[1]=sf;
    if(g.state==='fall'){breakChain();missGift();spark(g.p,12,[[1,1,1],[0.8,0.9,1]],6,0.8,6,0.3);}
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
  if(c.kind==='momo'){game.momoDone=true;addMsg('Cadeau doré livré !','+1000',2.5,'#ffe08a');if(d<=0.8&&!g.target)secret('parfait');}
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
  for(const c of city.chimneys)c.incoming=false;resetLock();
  for(const ck of city.chunks)rebuildGlow(city,ck);}
function startDistrict(d,retry){
  const D=DISTRICTS[d];
  game.d=d;game.quota=D.quota;game.tLeft=D.time*diff().time;game.deliv=0;game.chain=0;game.chainT=0;game.ammo=C.AMMO;game.cool=0;
  game.dawn=false;game.dawnT=0;game.noDeliv=0;game.tDist=0;game.endPending=0;game.hitTimes=[];game.momoActive=false;game.slowT=0;
  if(retry){game.score=game.scoreAtStart;game.time=game.timeAtStart;}else{game.scoreAtStart=game.score;game.timeAtStart=game.time;}
  game.stats[d]={t:0,deliv:0,miss:0,hits:0,ratio:0,n:0,or:0,score:0};
  resetDistrictTargets(d);
  for(const c of city.magic){c.spent=0;c.acc=0;c.gave=false;}
  gifts=[];
  const s=D.start;
  sleigh.pos=[s.x,s.y,s.z];sleigh.q=qFromHeading(s.h);sleigh.heading=s.h;sleigh.speed=C.VMAX*Math.sqrt(C.THR0);sleigh.vs=0;sleigh.throttle=C.THR0;
  sleigh.pr=sleigh.rr=sleigh.yr=0;sleigh.kick=[0,0,0];sleigh.inv=0;sleigh.stun=0;sleigh.assist=0;sleigh.rec=0;sleigh.visible=true;
  sleigh.vel=mulS(fwdOf(sleigh.q),sleigh.speed);
  sec.prevPos=null;sec.rollAcc=0;sec.prevBank=0;
  input.mx=input.my=0;
  game.wind=[0,0];
  game.state='intro';game.introT=3;game.cam=1;
  cam.off=Q.rot(sleigh.q,[0,13,42]);cam.pos=add(sleigh.pos,cam.off);cam.up=[0,1,0];
  UI.showCard(true,d);UI.hideToast();
  const sf=sfx();if(sf)sf.bell(1046);
}
function beginPlay(){game.state='playing';game.cam=VUES.includes(settings.vue)?settings.vue:3;UI.showCard(false);requestLock();}
function checkQuota(){
  if(game.endPending>0||game.state!=='playing')return;
  if(game.deliv>=game.quota){
    if(game.d===1&&!game.momoDone&&!game.momoActive){
      game.momoActive=true;addMsg(TEXTS.momoHint,'',4,'#ff9aa8');UI.toast(TEXTS.momoToast,[{label:'Terminer la tournée (T)',onClick:finishAfterMomo}]);
      const s=sfx();if(s)s.fanfare();return;
    }
    if(game.d!==1||game.momoDone)game.endPending=1.0;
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
  UI.districtEnd({d,S,bonus,timeB,ammoB,perfect,orB,last:d===DISTRICTS.length-1});
}
function nextDistrict(){
  const d=game.d+1;
  if(d>=DISTRICTS.length){startCinematic();return;}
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
  let st=1;if(game.score>=C.STAR2)st=2;if(game.score>=C.STAR3&&!game.prolonged.some(x=>x))st=3;
  return st;
}

/* ===== Cinématique et crédits ===== */
function startCinematic(){
  checkNoMiss();
  game.state='cinematic';game.cardI=0;game.cardT=0;game.cam=1;
  sleigh.pos=[640,125,-500];sleigh.q=qFromHeading(Math.PI/2);sleigh.speed=C.VMAX*Math.sqrt(C.THR0);sleigh.throttle=C.THR0;sleigh.vs=0;sleigh.pr=sleigh.rr=sleigh.yr=0;sleigh.kick=[0,0,0];sleigh.inv=0;sleigh.visible=true;cam.orbit=0;UI.hideToast();UI.closeModals();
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
  checkNoMiss();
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
  sleigh.vel=mulS(fwdOf(sleigh.q),sleigh.speed);
}
function update(dt){
  pollPad();
  const thr=readInputs(dt);
  const S=game.state;
  if(S!=='paused'){
    if(S==='playing')playStep(dt,thr);
    else if(S==='intro'){stepSleigh(dt,0,autoCtl(0,DISTRICTS[game.d].start.y),true);game.introT-=dt;if(game.introT<=0)beginPlay();}
    else if(S==='title')titleStep(dt);
    else if(S==='cinematic'||S==='credits'||S==='over')stepSleigh(dt,0,autoCtl(0.2,125),true);
    else if(S==='district_end')stepSleigh(dt,0,autoCtl(0.2,Math.max(sleigh.pos[1],95)),true);
    if(S==='cinematic'){game.cardT+=dt;if(game.cardT>=5)cinematicNext(false);}
    if(S==='credits')UI.creditsStep(dt);
    updateGifts(dt);
    for(const p of particles){if(p.kind==='spark')p.v[1]-=p.g*dt;p.p=add(p.p,mulS(p.v,dt));p.v=mulS(p.v,Math.exp(-dt*(p.kind==='smoke'?0.4:0.8)));p.life-=dt;}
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
function windVec(){
  const amp=game.d===1?diff().wind:diff().wind0;
  return [amp*Math.cos(game.tPlay/9+0.7),amp*Math.sin(game.tPlay/9)];
}
function playStep(dt,thr){
  game.tPlay+=dt;game.time+=dt;game.tDist+=dt;game.noFire=Math.max(0,game.noFire-dt);
  game.wind=windVec();
  const P=sleigh;
  // commandes : manche (clavier / souris / manette) + stabilisation douce du roulis selon la difficulté
  const ctl={pitch:input.pitch,roll:input.roll,yaw:input.yaw};
  const bank=bankAngle();let lv=diff().level;if(P.rec>0)lv=Math.max(lv,1.2);
  if(Math.abs(ctl.roll)<0.04&&Math.abs(bank)<1.25)ctl.roll=-bank*lv;
  let tdelta=thr;
  if(P.assist>0){P.assist-=dt;ctl.pitch=Math.max(ctl.pitch,0.5);tdelta+=0.6*dt;}
  stepSleigh(dt,tdelta,ctl,false);
  collideSleigh();
  secretsStep(dt);
  updateLock(dt);
  // lancer
  game.cool-=dt;
  if(input.fireEdge){input.fireBuf=0.15;input.fireEdge=false;}
  const edge=input.fireBuf>0;input.fireBuf=Math.max(0,input.fireBuf-dt);
  if(game.noFire>0)input.fireBuf=0;
  else if(game.cool<=0&&(edge||input.fireHeld)){
    if(throwGift())game.cool=edge?C.COOL:C.COOL_HOLD;else game.cool=0.3;
    input.fireBuf=0;
  }
  updateRefill(dt);
  if(game.chainT>0){game.chainT-=dt;if(game.chainT<=0)game.chain=0;}
  // chrono
  if(!game.dawn){game.tLeft-=dt;if(game.tLeft<=0){game.tLeft=0;game.dawn=true;game.dawnT=0;addMsg('L\'aube approche…','plus de bonus de temps',3,'#ffb4c4');}}
  else{game.dawnT+=dt;game.noDeliv+=dt;if(game.noDeliv>=60&&!game.helpShown){game.helpShown=true;UI.helpMenu();}}
  if(game.endPending>0){game.endPending-=dt;if(game.endPending<=0)finishDistrictFlow(false);}
  else checkQuota();
  // petits conseils discrets au tout début (le level design fait le reste)
  if(game.d===0){
    const act=activeChims();let md=1e9;for(const c of act)md=Math.min(md,Math.hypot(c.x-P.pos[0],c.z-P.pos[2]));
    if(!game.tipsDone.t2&&md<130){game.tipsDone.t2=true;setTip('Garde une cheminée éclairée 1 seconde dans le grand cercle : elle se verrouille. Puis lance : '+giftKey()+'.',6);}
  }
  if(P.speed<C.STALL+2&&P.pos[1]>0){game.slowT+=dt;if(game.slowT>3&&!game.tipsDone.gaz){game.tipsDone.gaz=true;setTip('Trop lent ! Augmente les gaz ('+(input.device==='manette'?'RT':'R')+') ou pique le nez.',5);}}else game.slowT=0;
  if(game.tipT>0){game.tipT-=dt;if(game.tipT<=0)game.tip=null;}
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
  const P=sleigh,fwd=fwdOf(P.q),up=Q.rot(P.q,[0,1,0]);
  let eye,f,upHint=[0,1,0],fov;
  if(game.state==='title'){
    cam.orbit+=dt*0.12;
    const o=[Math.sin(cam.orbit)*38,12+Math.sin(cam.orbit*0.7)*4,Math.cos(cam.orbit)*38];
    eye=add(P.pos,o);f=norm(sub(add(P.pos,[0,-8,0]),eye));fov=0.95;
  }else if(game.state==='cinematic'||game.state==='credits'||game.state==='over'){
    cam.orbit+=dt*0.1;
    eye=add(P.pos,[Math.sin(cam.orbit)*48,18+Math.sin(cam.orbit*0.5)*6,Math.cos(cam.orbit)*48]);f=norm(sub(P.pos,eye));fov=1.0;
  }else{
    const cmode=game.state==='intro'?1:game.cam;
    if(cmode===3){
      // vue plongeante : cap seul (ni roulis ni tangage), au-dessus du traîneau, le point de chute au centre
      const h=P.heading;let dh=h-(cam.hdg===undefined?h:cam.hdg);dh=Math.atan2(Math.sin(dh),Math.cos(dh));
      cam.hdg=(cam.hdg===undefined?h:cam.hdg)+dh*(1-Math.exp(-dt*5));
      const fl=[Math.sin(cam.hdg),0,-Math.cos(cam.hdg)];
      cam.off=lerp3(cam.off,[-fl[0]*17,62,-fl[2]*17],1-Math.exp(-dt*6));cam.up=fl;
      eye=add(P.pos,cam.off);const ang=0.87;                       // 50° sous l'horizon
      f=norm(lerp3(cam.f,[fl[0]*Math.cos(ang),-Math.sin(ang),fl[2]*Math.cos(ang)],1-Math.exp(-dt*9)));upHint=fl;
      fov=1.24;
    }else if(cmode===2&&P.visible){
      // cockpit : œil de la conductrice, le convoi devant
      eye=add(P.pos,Q.rot(P.q,[0,1.3,0.3]));f=fwd;upHint=up;fov=1.3;
      cam.off=Q.rot(P.q,[0,6,24]);cam.up=up;
    }else{
      const want=Q.rot(P.q,cmode===1?[0,13,42]:[0,6,24]);
      cam.off=lerp3(cam.off,want,1-Math.exp(-dt*7));
      cam.up=norm(lerp3(cam.up,up,1-Math.exp(-dt*4)));
      eye=add(P.pos,cam.off);
      f=norm(sub(add(P.pos,mulS(fwd,cmode===1?32:36)),eye));upHint=cam.up;
      fov=1.08+clamp((P.speed-22)/70,0,0.2);
    }
  }
  const g=meshHeight(eye[0],eye[2])+3;if(eye[1]<g)eye[1]=g;
  if(game.shake>0){const s=game.shake*1.5;eye=add(eye,[(Math.random()-0.5)*s,(Math.random()-0.5)*s,(Math.random()-0.5)*s]);}
  cam.pos=eye;
  if(Math.abs(dot(f,upHint))>0.97)upHint=[0,0,-1];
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
  // montagnes à mi-distance (modèles Blender)
  for(const m of city.mounts){
    const dx=m.x-cam.pos[0],dz=m.z-cam.pos[2],d=Math.hypot(dx,dz);
    if((dx*f[0]+dz*f[2])/d<-0.35&&f[1]>-0.7)continue;
    const md=MODELS[m.m];draw(md.mesh,m.M,[1.55,1.5,1.45]);if(md.glowMesh)draw(md.glowMesh,m.M,[1,1,1],1);
  }
  // arche de Noël (secret) : visible de loin, sans indication
  if(city.arch&&Math.hypot(cam.pos[0]-ARCH.x,cam.pos[2]-ARCH.z)<2200){draw(city.arch.mesh,IDENT);draw(city.arch.glow,IDENT,[1,1,1],1);}
  // convoi
  const P=sleigh;
  if(P.visible&&!(P.inv>0&&Math.floor(time*12)%2===0)){
    const sc=C.SCALE,Ms=trsMat(P.q,add(P.pos,Q.rot(P.q,SOFF)),sc),cockpit=game.cam===2&&game.state==='playing';
    if(!cockpit){
      draw(MODELS.traineau.mesh,Ms);
      if(MODELS.traineau.glowMesh)draw(MODELS.traineau.glowMesh,Ms,[1,1,1],1);
      const sn=MODELS.traineau.anchors.siege||[0,1.1,0.55];
      // les deux compères côte à côte : le Père Noël conduit, le Père Fouettard tient le sac
      const assis=(m,dx,dy,teinte)=>{if(m&&!m.placeholder)draw(m.mesh,trsMat(P.q,add(P.pos,Q.rot(P.q,add(SOFF,[(sn[0]+dx)*sc,sn[1]*sc+dy,sn[2]*sc]))),sc*0.9),teinte);};
      assis(MODELS.santa,-0.37,0);assis(MODELS.fouettard,0.37,Math.sin(time*5)*0.03,[1.6,1.55,1.5]);
    }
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
        if(c===lock.target){col=[0.3,1,0.45];vis=1;}
        B_beam.b.tube(c.x,c.y,c.z,0.9,game.cam===3&&game.state==='playing'?26:70,mulS(col,vis),8);
        B_ring.b.ring(c.x,c.y+0.15,c.z,c.r*capOf()+0.4,0.28,col,16,4,time*1.5);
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
  for(const c of city.high){const near=Math.hypot(cam.pos[0]-c.x,cam.pos[1]-c.y,cam.pos[2]-c.z)<110*c.s;draw(M_CLOUD,trsMat(QI,[c.x,c.y,c.z],c.s*0.8),c.touched?[1,0.95,0.7]:[0.75,0.82,1.0],c.touched?0.5:0.3,near?0.25:0.6);}
  for(const c of city.clouds)draw(M_CLOUD,trsMat(c.q,[c.x,c.y,c.z],c.s),[0.55,0.62,0.8],0.15,0.55);
  for(const m of city.magic){
    const sp=m.spent>0;
    const inside=Math.hypot(cam.pos[0]-m.x,cam.pos[1]-m.y,cam.pos[2]-m.z)<(m.gold?80:60);
    draw(M_CLOUD,trsMat(QI,[m.x,m.y,m.z],m.gold?0.6:0.45),sp?[0.45,0.45,0.52]:(m.gold?[1.0,0.8,0.3]:[1.0,0.85,0.75]),sp?0.1:0.6,inside?0.22:0.85);
  }
  gl.depthMask(true);gl.disable(gl.BLEND);
}
