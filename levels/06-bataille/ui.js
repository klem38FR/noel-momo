'use strict';
/* La Bataille de Boules de Neige - entrées (clavier, souris, manette), HUD, menus, boucle principale. */
const $=id=>document.getElementById(id);
/* Les fenêtres du chapitre n'ont la classe nm-overlay que lorsqu'elles sont affichées : la navigation manette du socle ne cible que la fenêtre visible. */
const showOv=e=>{e.classList.add('nm-overlay');e.classList.remove('hidden');},hideOv=e=>{e.classList.remove('nm-overlay');e.classList.add('hidden');};
const INPUT={mx:0,mz:0,fire:false,fireEdge:false,aim:false,crouch:false,sprint:false,jumpEdge:false,scoop:false,swap:0,
  keys:new Set(),mouse:{fire:false,aim:false},lookDX:0,lookDY:0,pad:null,padPrev:{},device:'kb',locked:false,
  poll(){
    const k=this.keys,pad=this.readPad();let mx=(k.has('KeyD')?1:0)-(k.has('KeyA')?1:0),mz=(k.has('KeyW')?1:0)-(k.has('KeyS')?1:0);
    let fire=this.mouse.fire||this.pendingFire||k.has('Enter')||k.has('KeyF'),aim=this.mouse.aim||k.has('KeyE'),crouch=k.has('KeyC')||k.has('ControlLeft'),sprint=k.has('ShiftLeft')||k.has('ShiftRight'),scoop=k.has('KeyR');
    if(pad){
      if(Math.abs(pad.lx)>0||Math.abs(pad.ly)>0){mx+=pad.lx;mz-=pad.ly;}
      fire=fire||pad.rt>.3;aim=aim||pad.lt>.3;crouch=crouch||pad.b;sprint=sprint||pad.rb||pad.l3;scoop=scoop||pad.x;
      if(pad.aEdge)this.jumpEdge=true;if(pad.yEdge||pad.lbEdge)this.swap=1;
    }
    this.pendingFire=false;this.mx=Math.max(-1,Math.min(1,mx));this.mz=Math.max(-1,Math.min(1,mz));
    if(fire&&!this.fire)this.fireEdge=true;this.fire=fire;this.aim=aim;this.crouch=crouch;this.sprint=sprint;this.scoop=scoop;this.pad=pad;
  },
  readPad(){
    let gp=null;try{for(const g of navigator.getGamepads?navigator.getGamepads():[])if(g&&g.connected){gp=g;break;}}catch(e){}
    if(!gp)return null;
    const b=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),v=i=>gp.buttons[i]?gp.buttons[i].value:0,ax=gp.axes||[];
    const dz=(x,y,d)=>{const m=Math.hypot(x,y);if(m<d)return [0,0];const s=(m-d)/(1-d)/m;return [x*s,y*s];};
    const [lx,ly]=dz(ax[0]||0,ax[1]||0,.2),[rx,ry]=dz(ax[2]||0,ax[3]||0,.16);
    const cur={a:b(0),b:b(1),x:b(2),y:b(3),lb:b(4),rb:b(5),lt:v(6),rt:v(7),start:b(9),l3:b(10),lx,ly,rx,ry},pv=this.padPrev;
    cur.aEdge=cur.a&&!pv.a;cur.yEdge=cur.y&&!pv.y;cur.lbEdge=cur.lb&&!pv.lb;cur.startEdge=cur.start&&!pv.start;
    if(cur.lx||cur.ly||cur.rx||cur.ry||cur.a||cur.b||cur.x||cur.y||cur.rt>.3||cur.lt>.3||cur.startEdge)this.device='pad';
    this.padPrev=cur;return cur;
  },
  look(dt,S){
    const inv=S.inverserY?-1:1,sens=S.sensibilite;
    P.yaw-=this.lookDX*.0022*sens*(P.aiming?.6:1);P.pitch-=this.lookDY*.0022*sens*inv*(P.aiming?.6:1);this.lookDX=this.lookDY=0;
    const k=this.keys,ak=((k.has('ArrowLeft')?1:0)-(k.has('ArrowRight')?1:0)),pk=((k.has('ArrowUp')?1:0)-(k.has('ArrowDown')?1:0));
    if(ak||pk){P.yaw+=ak*2.1*sens*dt;P.pitch+=pk*1.6*sens*inv*dt;}
    const pd=this.pad;
    if(pd&&(pd.rx||pd.ry)){
      const m=Math.hypot(pd.rx,pd.ry),cv=Math.pow(m,1.5)/m,sp=(P.aiming?1.7:2.9)*sens;let slow=1;
      const as=S.aideVisee?aimAssist(dt):null;if(as)slow=as.slow;
      P.yaw-=pd.rx*cv*sp*dt*slow;P.pitch-=pd.ry*cv*sp*dt*inv*slow;
    }
    if(S.aideVisee&&pd&&(pd.rx||pd.ry||this.fire||P.aiming)){const as=aimAssist(dt);if(as){P.yaw+=as.dy*dt;P.pitch+=as.dp*dt;}}
    P.pitch=Math.max(-1.45,Math.min(1.45,P.pitch));
  },
};
/* aide à la visée à la manette : léger ralentissement et attraction vers un lutin proche du réticule */
function aimAssist(dt){
  const f=camF(),ex=P.x,ey=P.y+P.eye,ez=P.z;let best=null,ba=1;const lim=(P.aiming?.16:.1);
  for(const e of G.enemies){
    if(!e.alive)continue;const tx=e.x-ex,ty=e.T.h*.55-(ey-P.y)+0,tz=e.z-ez,d=Math.hypot(tx,ty,tz);if(d>55||d<1)continue;
    const dot=(tx*f[0]+ty*f[1]+tz*f[2])/d,ang=Math.acos(Math.min(1,dot));if(ang<lim&&ang<ba&&G.world.los(ex,ez,e.x,e.z,1.6)){ba=ang;best=[tx,ty,tz,d];}
  }
  if(!best)return null;
  const wy=Math.atan2(-best[0],-best[2]),wp=Math.atan2(best[1],Math.hypot(best[0],best[2]));
  const k=(1-ba/lim)*1.4;
  return {slow:.55,dy:angDiff(P.yaw,wy)*k,dp:(wp-P.pitch)*k};
}
addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&G.state==='playing')e.preventDefault();
  INPUT.device='kb';
  if(e.repeat)return;INPUT.keys.add(e.code);
  if(G.state==='playing'){
    if(e.code==='Space')INPUT.jumpEdge=true;
    if(e.code==='Digit1'){P.weapon=0;P.aiming=false;}if(e.code==='Digit2'&&P.hasMit){P.weapon=1;P.aiming=false;P.charge=0;}
    if(e.code==='KeyQ'||e.code==='Tab')INPUT.swap=1;
    if(e.code==='Escape'||e.code==='KeyP')UI.pause();
  }else if(G.state==='paused'&&(e.code==='Escape'||e.code==='KeyP')&&!document.querySelector('.nm-settings-overlay'))UI.resume();
});
addEventListener('keyup',e=>INPUT.keys.delete(e.code));
addEventListener('blur',()=>{INPUT.keys.clear();INPUT.mouse.fire=INPUT.mouse.aim=false;if(G.state==='playing'&&!NM.debug)UI.pause();});
addEventListener('mousemove',e=>{if(INPUT.locked){INPUT.lookDX+=e.movementX||0;INPUT.lookDY+=e.movementY||0;INPUT.device='kb';}});
addEventListener('mousedown',e=>{
  if(G.state!=='playing')return;INPUT.device='kb';
  if(!INPUT.locked&&e.target===glc)UI.lock();
  if(e.button===0){INPUT.mouse.fire=true;INPUT.pendingFire=true;}if(e.button===2){INPUT.mouse.aim=true;}
});
addEventListener('mouseup',e=>{if(e.button===0)INPUT.mouse.fire=false;if(e.button===2)INPUT.mouse.aim=false;});
addEventListener('contextmenu',e=>{if(e.target===glc)e.preventDefault();});
addEventListener('wheel',e=>{if(G.state==='playing'&&P.hasMit&&Math.abs(e.deltaY)>0)INPUT.swap=1;},{passive:true});
document.addEventListener('pointerlockchange',()=>{
  const was=INPUT.locked;INPUT.locked=document.pointerLockElement===glc;
  if(was&&!INPUT.locked&&G.state==='playing')UI.pause();
});
addEventListener('resize',resize);

const UI={
  _say:null,
  say(t,ms=2200){const m=$('msg');m.textContent=t;m.classList.add('on');clearTimeout(this._say);this._say=setTimeout(()=>m.classList.remove('on'),ms);},
  hitMarker(k){const h=$('hitm');h.className=k?'k on':'on';clearTimeout(this._hm);this._hm=setTimeout(()=>h.className='',k?380:160);},
  lock(){try{const p=glc.requestPointerLock&&glc.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}},
  releaseLock(){try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}},
  onLevelStart(n){
    const d=BAT_MAPS[n],c=$('card');c.innerHTML='<div class="n">Niveau '+(n+1)+' sur 3</div><h2>'+d.nom+'</h2><p>'+d.sous+'</p>';c.classList.remove('hidden');
    c.style.animation='none';c.offsetHeight;c.style.animation='';clearTimeout(this._c);this._c=setTimeout(()=>c.classList.add('hidden'),3800);
    $('boss').classList.add('hidden');this.hud(true);
  },
  hud(show){$('hud').classList.toggle('hidden',!show);},
  pause(){
    if(G.state!=='playing')return;G.state='paused';this.releaseLock();INPUT.mouse.fire=INPUT.mouse.aim=false;
    $('pauseKeys').innerHTML=INPUT.device==='pad'?'Manette : stick gauche se déplacer · stick droit viser · <b>RT</b> lancer · <b>LT</b> viser et charger · <b>A</b> sauter · <b>B</b> s\'accroupir / glisser · <b>X</b> ramasser de la neige · <b>Y</b> changer d\'arme'
      :'Clavier : <kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · clic gauche lancer · clic droit viser et charger · <kbd>Espace</kbd> sauter · <kbd>C</kbd> s\'accroupir · <kbd>R</kbd> ramasser de la neige';
    showOv($('pause'));if(window.NM_MUSIC)NM_MUSIC.duck(true);setTimeout(()=>$('bResume').focus(),30);
  },
  resume(){
    if(G.state!=='paused')return;hideOv($('pause'));G.state='playing';if(window.NM_MUSIC)NM_MUSIC.duck(false);if(INPUT.device!=='pad')this.lock();
  },
  onDown(){
    if(G.state!=='down')return;
    NM.modal('<h2>Tu es toute refroidie !</h2><p>Les lutins t\'ont bien eue. Rien de grave : un bon chocolat chaud et on repart.'+(NM.settings().difficulte!=='facile'?' (Tu peux aussi baisser la difficulté dans les paramètres.)':'')+'</p>',
      [{label:'Recommencer le niveau',onClick:()=>{startLevel(G.level);if(INPUT.device!=='pad')UI.lock();}},{label:'Paramètres',alt:true,keep:true,onClick:()=>NM.openSettings(()=>{})},{label:'Retour au hub',alt:true,onClick:()=>NM.goHub()}]);
  },
  onLevelDone(){
    const s=G.stats[G.level],last=G.level>=2;
    if(last){const st=chapterStats();window.__result=st;
      NM.victory('06-bataille',st,{title:'Les lutins battent en retraite !',body:'Le fort de glace du Père Fouettard est tombé et le village peut fêter Noël. Lutins gelés dans ce dernier niveau : '+s.fr+'. Score total : '+st.score+' · '+'★'.repeat(st.stars)+'☆'.repeat(3-st.stars)+'.'});
      return;}
    NM.modal('<h2>Niveau terminé !</h2><p>Lutins gelés : '+s.fr+' · Cœurs restants : '+P.hearts+' · Temps : '+Math.floor(s.t/60)+' min '+String(s.t%60).padStart(2,'0')+' s</p>',
      [{label:'Niveau suivant : '+BAT_MAPS[G.level+1].nom,onClick:()=>{startLevel(G.level+1);if(INPUT.device!=='pad')UI.lock();}},{label:'Retour au hub',alt:true,onClick:()=>NM.goHub()}]);
  },
  updateHud(){
    const h=$('hearts'),n=P.maxHearts;if(h.childElementCount!==n){h.innerHTML='';for(let i=0;i<n;i++){const s=document.createElement('span');s.textContent='♥';h.appendChild(s);}}
    for(let i=0;i<n;i++){const c=h.children[i];const on=i<P.hearts;if(c._on!==on){c._on=on;c.className=on?'on':'off';}}
    const wpn=P.weapon===1?'Lance-boules':'Boules de neige',am=P.weapon===1?P.reserve:P.ammo,t=wpn+' '+am+(P.weapon===0?'/'+P.cap:'');
    const a=$('ammo');if(a._t!==t){a._t=t;a.innerHTML='<i></i><b>'+am+'</b><small>'+wpn+'</small>';}
    a.classList.toggle('low',am<=2);
    const r=remaining(),c=$('count');if(c._r!==r){c._r=r;c.innerHTML='Lutins <b>'+r+'</b>'+(G.world&&G.world.gateOpen?'<small>La porte est ouverte !</small>':'');}
    const ch=$('charge');ch.style.setProperty('--p',P.aiming?P.charge:0);ch.classList.toggle('ready',P.aiming&&P.charge>=1);ch.classList.toggle('on',P.aiming);
    const cr=$('cross');let over=false;if(G.state==='playing'&&(G.time*10|0)%2===0){const tg=rayTarget(60);cr._over=!!tg.e;}cr.classList.toggle('over',!!cr._over);cr.classList.toggle('aim',P.aiming);
    $('frost').style.opacity=Math.min(1,G.hitFlash*.9+(P.hearts===1?.25+.1*Math.sin(G.time*4):0));
    const dm=$('dmg');if(G.hitFlash>0&&G.hitDir!=null){dm.style.opacity=Math.min(1,G.hitFlash*1.4);dm.style.transform='rotate('+(-G.hitDir)+'rad)';}else dm.style.opacity=0;
    const B=G.enemies.find(e=>e.type==='B');const bb=$('boss');
    if(B&&G.bossAlert&&B.state!=='gone'){bb.classList.remove('hidden');$('bossFill').style.width=Math.max(0,B.hp/B.maxHp*100)+'%';}else bb.classList.add('hidden');
    $('scoop').classList.toggle('on',P.scoop>.2);
  },
};

/* ---------- démarrage ---------- */
function setupTitle(){
  const t=$('title');showOv(t);
  $('btnStart').onclick=()=>{hideOv(t);G.score=0;G.hitsTotal=0;G.totalTime=0;G.stats=[];startLevel(0);if(INPUT.device!=='pad')UI.lock();if(window.NM_MUSIC)NM_MUSIC.start();};
  $('btnSet').onclick=()=>NM.openSettings(()=>$('btnStart').focus());
  $('btnStart').focus();
}
$('bResume').onclick=()=>UI.resume();
$('bRestart').onclick=()=>{hideOv($('pause'));if(window.NM_MUSIC)NM_MUSIC.duck(false);startLevel(G.level);if(INPUT.device!=='pad')UI.lock();};
$('bSet').onclick=()=>NM.openSettings(()=>$('bResume').focus());
$('bHub').onclick=()=>NM.goHub();
$('bAimHelp').onclick=()=>{NM.setSetting('aideVisee',!NM.settings().aideVisee);syncPause();};
function syncPause(){$('bAimHelp').textContent='Aide à la visée : '+(NM.settings().aideVisee?'oui':'non');}
syncPause();addEventListener('nm:settings',syncPause);

let lastT=0,manual=false;
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(now-lastT)/1000||0);lastT=now;
  INPUT.poll();
  const pd=INPUT.pad;
  if(pd&&pd.startEdge){
    if(G.state==='playing')UI.pause();
    else if(G.state==='paused'&&[...document.querySelectorAll('.nm-overlay')].filter(o=>!o.classList.contains('hidden')).pop()===$('pause'))UI.resume();
  }
  if(!manual&&G.state==='playing'){const n=Math.ceil(dt/.0334);for(let i=0;i<n;i++)update(dt/n);}
  if(G.world){render();if(G.state==='playing'||G.state==='paused'||G.state==='down'||G.state==='won')UI.updateHud();}
}
async function boot(){
  resize();buildProps();
  const bar=$('loadbar');
  MODELS=await loadModels(p=>bar.style.width=Math.round(p*100)+'%');
  MESH=buildEnemyMeshes();
  for(const n of Object.keys(MODELS)){const m=MODELS[n];if(!m||!m.data)continue;}
  {const b=new Builder(64);b.box(0,1.6,0,2,3.2,2,[.62,.85,1]);b.box(0,3.1,0,2.1,.25,2.1,[.9,.97,1]);b.cone(-.7,3.2,.0,.2,.7,[.9,.97,1],4);b.cone(.6,3.2,.4,.2,.9,[.9,.97,1],4);M_BOXICE=new Mesh(b);}
  $('loadwrap').classList.add('hidden');$('loadnote').classList.add('hidden');$('btnStart').classList.remove('hidden');
  requestAnimationFrame(frame);
  const q=new URLSearchParams(location.search),lv=parseInt(q.get('level'),10);
  NM.debugButton(()=>{if(G.state==='title'||G.state==='boot'){startLevel(0);}G.score+=1000;G.stats[G.level]=G.stats[G.level]||{t:Math.round(G.levelTime),fr:G.frozen,all:G.frozen,hits:0};hideOv($('title'));const st=chapterStats();NM.victory('06-bataille',st,{title:'Les lutins battent en retraite !',body:'(Débogage) Chapitre terminé.'});});
  if(NM.debug){
    window.__bataille={G,P,INPUT,UI,startLevel,update,render,finishLevel,checkProgress,freezeEnemy,hitEnemy,hurtPlayer,spawnBall,playerThrow,fireWeapon,rayTarget,camF,remaining,requiredTotal,chapterStats,AICTX,get world(){return G.world;},
      set manual(v){manual=!!v;},get manual(){return manual;},
      freezeAll(opt){for(const e of G.enemies)if(e.alive&&(opt||(!e.opt&&!e.extra))){e.hp=0;freezeEnemy(e,null);}},
      tp(x,z,yaw,pitch){P.x=x;P.z=z;if(yaw!=null)P.yaw=yaw;if(pitch!=null)P.pitch=pitch;},
      step(dt=.0167,n=1){for(let i=0;i<n;i++)update(dt);},
      reload(){setupTitle();}};
  }
  if(NM.debug&&lv>=1&&lv<=3){hideOv($('title'));G.score=0;startLevel(lv-1);}
  else{G.state='title';setupTitle();}
}
boot().catch(e=>{console.error(e);const n=$('nogl');if(n){n.classList.remove('hidden');n.querySelector('p').textContent='Une erreur est survenue au chargement : '+e.message;}});
