'use strict';
/* La Tournée - audio (musique originale), HUD, écrans, démarrage. */

/* ===== Musique : sol majeur, 112 BPM, 16 mesures bouclées ===== */
const mtof=m=>440*Math.pow(2,(m-69)/12);
const CHORDS=[{b:43,n:[55,59,62]},{b:40,n:[55,59,64]},{b:36,n:[55,60,64]},{b:38,n:[54,57,62]},{b:45,n:[57,60,64]},{b:47,n:[55,59,62]}];
const PROG=[0,1,2,3,0,1,4,3, 2,5,4,3,2,0,4,0];
const ARP=[0,1,2,1,2,0,1,2];
const MELODY=[
  [[0,67,2],[2,71,2],[4,74,4],[8,72,2],[10,71,2],[12,69,4]],[[0,67,2],[2,71,2],[4,76,4],[8,74,2],[10,71,2],[12,67,4]],
  [[0,72,3],[3,76,1],[4,79,4],[8,76,2],[10,74,2],[12,72,4]],[[0,74,3],[3,78,1],[4,76,2],[6,74,2],[8,74,4],[12,78,4]],
  [[0,67,2],[2,71,2],[4,74,4],[8,79,4],[12,76,2],[14,74,2]],[[0,76,3],[3,74,1],[4,71,4],[8,74,2],[10,71,2],[12,67,4]],
  [[0,69,2],[2,72,2],[4,76,4],[8,74,2],[10,72,2],[12,69,4]],[[0,74,2],[2,72,2],[4,69,2],[6,72,2],[8,74,4],[12,78,4]],
  [[0,79,4],[4,76,2],[6,72,2],[8,76,4],[12,72,4]],[[0,79,3],[3,78,1],[4,74,4],[8,71,4],[12,74,4]],
  [[0,76,2],[2,79,2],[4,76,2],[6,72,2],[8,69,4],[12,72,4]],[[0,74,4],[4,78,4],[8,81,4],[12,78,4]],
  [[0,79,3],[3,76,1],[4,72,4],[8,76,2],[10,79,2],[12,84,4]],[[0,79,2],[2,83,2],[4,79,4],[8,74,4],[12,71,4]],
  [[0,72,2],[2,76,2],[4,74,2],[6,69,2],[8,78,4],[12,74,4]],[[0,74,4],[4,71,4],[8,67,8]]];
const music={bpm:112,step:0,next:0,timer:null,ctx:null,out:null,mode:'game',melodyOnly:null,
  start(){
    const c=NM.sfx.ctx();if(!c||this.ctx)return;this.ctx=c;
    this.out=c.createGain();this.out.gain.value=0.0;this.out.connect(NM.sfx._mus);
    this.next=c.currentTime+0.2;this.timer=setInterval(()=>this.tick(),25);
  },
  tick(){
    const c=this.ctx;if(!c||c.state!=='running')return;
    const bpm=(this.mode==='title'?100:this.bpm)*(game.dawn&&this.mode==='game'?1.06:1),sd=60/bpm/4;
    if(this.next<c.currentTime-0.05)this.next=c.currentTime+0.05;
    while(this.next<c.currentTime+0.15){this.play(this.step,this.next+((this.step%2)?0.03:0),sd);this.next+=sd;this.step=(this.step+1)%256;}
  },
  env(node,t,peak,dec,att=0.006){const g=this.ctx.createGain();g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+att);g.gain.exponentialRampToValueAtTime(0.0001,t+dec);node.connect(g);g.connect(this.out);return g;},
  osc(type,f,t,dur){const o=this.ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.start(t);o.stop(t+dur+0.05);return o;},
  noise(t,dur){const s=this.ctx.createBufferSource();s.buffer=NM.sfx._n;s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);return s;},
  filt(src,type,f,q=0.7){const b=this.ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;src.connect(b);return b;},
  bass(m,t,d){const o=this.osc('sine',mtof(m),t,d),o2=this.osc('triangle',mtof(m),t,d),mix=this.ctx.createGain();o.connect(mix);o2.connect(mix);
    this.env(this.filt(mix,'lowpass',500),t,0.2,d);},
  stab(ns,t){for(const m of ns){const o=this.osc('triangle',mtof(m),t,0.2);this.env(o,t,0.035,0.18);}},
  hat(t,acc){this.env(this.filt(this.noise(t,0.08),'highpass',9000),t,acc?0.05:0.025,0.05);},
  kick(t){const o=this.osc('sine',120,t,0.25);o.frequency.exponentialRampToValueAtTime(45,t+0.1);this.env(o,t,0.4,0.22);},
  clap(t){this.env(this.filt(this.noise(t,0.12),'bandpass',2000),t,0.08,0.1);},
  pluck(m,t){this.env(this.filt(this.osc('square',mtof(m),t,0.14),'lowpass',2600),t,0.012,0.12);},
  lead(m,t,d){const f=mtof(m),o=this.osc('sine',f,t,d),o2=this.osc('sine',f*4,t,d),g=this.ctx.createGain();g.gain.value=0.15;o2.connect(g);
    const mix=this.ctx.createGain();o.connect(mix);g.connect(mix);this.env(mix,t,0.07,Math.min(d,0.35)+0.1);},
  play(s,t,sd){
    const bar=Math.floor(s/16)%16,st=s%16;let ci=PROG[bar];if(bar===14&&st>=8)ci=3;const ch=CHORDS[ci];
    const solo=this.melodyOnly==='B',title=this.mode==='title';
    if(st===0||st===8)this.bass(ch.b,t,sd*3);
    if(st===4||st===12)this.bass(ch.b+7,t,sd*3);
    if(!solo&&!title){
      if(st===4||st===12)this.stab(ch.n,t);
      if(st%2===0)this.hat(t,st===0||st===8);
      if(st===2||st===10)this.env(this.osc('triangle',3000,t,0.05),t,0.012,0.04);
      if(st===0||st===8)this.kick(t);
      if((st===4||st===12)&&bar>=4)this.clap(t);
    }
    if(!solo&&(bar>=4&&bar<8||title))this.pluck(ch.n[ARP[st%8]]+12,t);
    if(solo&&bar>=4)this.pluck(ch.n[ARP[st%8]]+12,t);
    if(!title&&(solo?bar>=8:bar>=2)){for(const [p,m,d] of MELODY[bar])if(p===st)this.lead(m,t,d*sd*0.95);}
  }
};
let windNode=null,bellT=0,stallT=0;
function initAudio(){
  const c=NM.sfx.ctx();if(!c)return;audioOn=true;
  music.start();
  if(!windNode){
    const src=c.createBufferSource();src.buffer=NM.sfx._n;src.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;
    const g=c.createGain();g.gain.value=0;src.connect(f);f.connect(g);g.connect(NM.sfx._g);src.start();windNode={f,g};
  }
}

/* ===== HUD ===== */
const hud=document.getElementById('hud'),hx=hud.getContext('2d');
const SA={t:0,r:0,b:0,l:0};
const safeEl=document.createElement('div');
safeEl.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
document.body.appendChild(safeEl);
function readSafe(){const c=getComputedStyle(safeEl);SA.t=parseFloat(c.paddingTop)||0;SA.r=parseFloat(c.paddingRight)||0;SA.b=parseFloat(c.paddingBottom)||0;SA.l=parseFloat(c.paddingLeft)||0;}
readSafe();window.addEventListener('resize',readSafe);
const fmtTime=t=>{t=Math.max(0,t);const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+String(s).padStart(2,'0');};
const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function project(p){
  const x=VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],y=VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];
  return {x:x/w,y:y/w,w};
}
function roundRect(x,y,w,h,r){hx.beginPath();hx.moveTo(x+r,y);hx.arcTo(x+w,y,x+w,y+h,r);hx.arcTo(x+w,y+h,x,y+h,r);hx.arcTo(x,y+h,x,y,r);hx.arcTo(x,y,x+w,y,r);hx.closePath();}
function panel(x,y,w,h){hx.fillStyle='rgba(8,16,34,0.58)';roundRect(x,y,w,h,10);hx.fill();}
function txt(s,x,y,size,col='#f5f7fb',align='left',weight=700){size=Math.max(10,size);hx.font=`${weight} ${size}px Nunito,system-ui,Segoe UI,sans-serif`;hx.fillStyle=col;hx.textAlign=align;hx.fillText(s,x,y);}
const rgb=c=>'rgb('+Math.round(clamp(c[0],0,1)*255)+','+Math.round(clamp(c[1],0,1)*255)+','+Math.round(clamp(c[2],0,1)*255)+')';
let scoreShown=0;
const devLabel=()=>({clavier:'Clavier',souris:'Clavier + souris',manette:'Manette',tactile:'Tactile'}[input.device]||'Clavier');
function helpLines(){
  if(input.device==='manette')return ['Stick G : piloter · LB/RB ou stick D : lacet · RT/LT : gaz','A : cadeau · Y : caméra · Start : pause'];
  if(input.device==='souris')return ['Souris : manche · molette ou R/F : gaz · clic : cadeau','A/E : palonnier · C : caméra · Échap : pause'];
  return ['ZQSD/WASD ou flèches : piloter · A/E : lacet · R/F : gaz','Espace : cadeau · C : caméra · H : aide visée · Échap : pause'];
}
function drawHorizon(ox,oy,R,pitch,bank){
  hx.save();hx.beginPath();hx.arc(ox,oy,R,0,Math.PI*2);hx.clip();
  hx.translate(ox,oy);hx.rotate(-bank);
  const off=pitch*R*1.6;
  hx.fillStyle='#3d7fcf';hx.fillRect(-R*2,-R*4+off,R*4,R*4);
  hx.fillStyle='#7a5636';hx.fillRect(-R*2,off,R*4,R*4);
  hx.strokeStyle='#fff';hx.lineWidth=1.5;hx.beginPath();hx.moveTo(-R*2,off);hx.lineTo(R*2,off);
  for(let p=-30;p<=30;p+=10){if(!p)continue;const y=off-p*Math.PI/180*R*1.6,w=p%20===0?R*0.35:R*0.2;hx.moveTo(-w,y);hx.lineTo(w,y);}
  hx.stroke();hx.restore();
  hx.strokeStyle='rgba(255,255,255,0.4)';hx.lineWidth=3;hx.beginPath();hx.arc(ox,oy,R,0,Math.PI*2);hx.stroke();
  hx.strokeStyle='#ffb547';hx.lineWidth=3;hx.beginPath();hx.moveTo(ox-R*0.55,oy);hx.lineTo(ox-R*0.18,oy);hx.lineTo(ox,oy+R*0.1);hx.lineTo(ox+R*0.18,oy);hx.lineTo(ox+R*0.55,oy);hx.stroke();
}
function drawHUD(){
  hx.setTransform(DPR,0,0,DPR,0,0);hx.clearRect(0,0,W,H);hx.textBaseline='alphabetic';
  const st=game.state;
  if(st==='title'||st==='cinematic'||st==='credits'||st==='over')return;
  const S=clamp(Math.min(W,H)/800,0.62,1.3),TU=input.touchUI,P=sleigh,D=DISTRICTS[game.d];
  const L=12+SA.l,T=10+SA.t,R=W-12-SA.r;
  const fwd=fwdOf(P.q),pitch=Math.asin(clamp(fwd[1],-1,1)),bank=bankAngle();
  const blink=Math.floor(performance.now()/300)%2===0;
  // échelle de tangage en vue cockpit
  if(game.cam===2&&st==='playing'){
    hx.save();hx.translate(W/2,H/2);hx.rotate(-bank);
    const ppd=H/(cam.fov*180/Math.PI);
    hx.strokeStyle='rgba(140,255,170,0.85)';hx.fillStyle='rgba(140,255,170,0.9)';hx.lineWidth=1.5;
    for(let p=-60;p<=60;p+=10){
      const y=(pitch*180/Math.PI-p)*ppd;if(Math.abs(y)>H*0.42)continue;
      const w=p===0?W*0.6:70*S;
      hx.beginPath();if(p<0)hx.setLineDash([8,6]);else hx.setLineDash([]);
      hx.moveTo(-w,y);hx.lineTo(-w*0.3,y);hx.moveTo(w*0.3,y);hx.lineTo(w,y);hx.stroke();
      if(p!==0){txt(String(Math.abs(p)),-w-8,y+4,12*S,'rgba(140,255,170,0.9)','right');txt(String(Math.abs(p)),w+8,y+4,12*S,'rgba(140,255,170,0.9)','left');}
    }
    hx.setLineDash([]);hx.restore();
    hx.strokeStyle='rgba(140,255,170,0.95)';hx.lineWidth=2;hx.beginPath();
    hx.moveTo(W/2-28,H/2);hx.lineTo(W/2-10,H/2);hx.lineTo(W/2,H/2+8);hx.lineTo(W/2+10,H/2);hx.lineTo(W/2+28,H/2);hx.stroke();
  }
  // haut gauche : quartier et livraisons
  const pw=Math.min(250*S+20,W*0.3),ph=62*S;panel(L,T,pw,ph);
  txt('Quartier '+(game.d+1)+' : '+D.name,L+10*S,T+20*S,13*S,'#f4c95d');
  txt('Livrées',L+10*S,T+44*S,12*S,'#a9b8cf');txt(game.deliv+' / '+game.quota,L+pw-10*S,T+46*S,20*S,game.deliv>=game.quota?'#9dffb0':'#f5f7fb','right');
  // haut centre : barre de nuit et chrono
  const bw=Math.min(300*S,W*0.28),bx=W/2-bw/2,by=T+8*S;
  panel(bx-8,T,bw+16,50*S);
  hx.fillStyle='rgba(255,255,255,0.14)';hx.fillRect(bx,by+6*S,bw,4*S);
  const p=nightProgress();hx.fillStyle='#f4c95d';hx.fillRect(bx,by+6*S,bw*p,4*S);
  let cum=0;for(let i=0;i<DISTRICTS.length;i++){cum+=DISTRICTS[i].time;const x=bx+bw*cum/C.NIGHT_TOTAL;hx.fillStyle=i<game.d?'#9dffb0':'#a9b8cf';hx.fillRect(x-1,by+2*S,2,12*S);}
  hx.fillStyle='#f5f7fb';hx.beginPath();hx.arc(bx+bw*p,by+8*S,6*S,0,7);hx.fill();hx.fillStyle='#16294a';hx.beginPath();hx.arc(bx+bw*p+2.5*S,by+7*S,5*S,0,7);hx.fill();
  const dawn=game.dawn;
  txt(dawn?'Aube':fmtTime(game.tLeft),W/2,T+42*S,18*S,dawn?'#ffb4c4':(game.tLeft<20?'#ff8a7a':'#f5f7fb'),'center');
  if(dawn)txt('+'+fmtTime(game.dawnT),W/2+bw/2-2,T+42*S,12*S,'#a9b8cf','right',600);
  // cap (compas) sous le chrono, si la place le permet
  if(H>=480&&W>=700){
    const cw=Math.min(240*S,W*0.26),cx=W/2-cw/2,ty=T+56*S;
    let hdg=(Math.atan2(fwd[0],-fwd[2])*180/Math.PI+360)%360;
    panel(cx,ty,cw,26*S);hx.save();hx.beginPath();hx.rect(cx,ty,cw,26*S);hx.clip();
    for(let d=-60;d<=60;d+=5){const a=Math.round(hdg/5)*5+d,x=W/2+(a-hdg)*cw/120,an=((a%360)+360)%360;
      hx.fillStyle='rgba(238,243,250,0.6)';hx.fillRect(x,ty+(an%15===0?3:6)*S,1,(an%15===0?7:4)*S);
      if(an%45===0){const lb={0:'N',45:'NE',90:'E',135:'SE',180:'S',225:'SO',270:'O',315:'NO'}[an];txt(lb,x,ty+22*S,11*S,an%90===0?'#ffb547':'#c8d6e8','center',700);}}
    hx.restore();hx.fillStyle='#ffb547';hx.beginPath();hx.moveTo(W/2-5,ty);hx.lineTo(W/2+5,ty);hx.lineTo(W/2,ty+6);hx.fill();
  }
  // haut droite : score, combo
  scoreShown+=(game.score-scoreShown)*0.2;if(Math.abs(game.score-scoreShown)<1)scoreShown=game.score;
  const rw=Math.min(200*S,W*0.2);panel(R-rw,T,rw,game.chain>1?66*S:46*S);
  txt('SCORE',R-rw+10*S,T+18*S,11*S,'#a9b8cf');txt(String(Math.round(scoreShown)),R-10*S,T+36*S,22*S,'#f4c95d','right');
  let my=T+(game.chain>1?66:46)*S+8;
  if(game.chain>1){
    const mult=Math.min(1+0.5*(game.chain-1),4);
    txt('COMBO ×'+mult.toFixed(1),R-rw+10*S,T+57*S,13*S,'#ffd27a');
    hx.fillStyle='rgba(255,255,255,0.15)';hx.fillRect(R-rw+10*S,T+60*S,rw-20*S,3*S);hx.fillStyle='#ffd27a';hx.fillRect(R-rw+10*S,T+60*S,(rw-20*S)*clamp(game.chainT/C.CHAIN_T,0,1),3*S);
  }
  // mini-carte
  const ms=Math.round(clamp(150*S,86,150));
  if(R-ms>pw+L+bw+60){
    const mx0=R-ms,my0=my;panel(mx0,my0,ms,ms);
    const dw=D.x1-D.x0,dh=D.z1-D.z0,sc=(ms-8)/Math.max(dw,dh)*1,ox=mx0+4+((ms-8)-dw*sc)/2,oz=my0+4+((ms-8)-dh*sc)/2;
    const mp=(x,z)=>[ox+(x-D.x0)*sc,oz+(z-D.z0)*sc];
    hx.save();hx.beginPath();hx.rect(mx0+2,my0+2,ms-4,ms-4);hx.clip();
    hx.strokeStyle='rgba(160,180,220,0.35)';hx.lineWidth=1;hx.beginPath();
    for(const r of city.roads)if(r.d===game.d){const a=mp(r.x0,r.z0),b=mp(r.x1,r.z1);hx.moveTo(a[0],a[1]);hx.lineTo(b[0],b[1]);}
    hx.stroke();
    for(const c of city.magic){if(c.d!==game.d&&!(Math.hypot(c.x-P.pos[0],c.z-P.pos[2])<600))continue;const a=mp(c.x,c.z);hx.strokeStyle=c.spent>0?'#666':'#f4c95d';hx.lineWidth=1.5;hx.beginPath();hx.arc(a[0],a[1],5*S,0,7);hx.stroke();}
    {const a=mp(city.sapinGeant.x,city.sapinGeant.z);hx.fillStyle='#4be07a';hx.font=`700 ${12*S}px sans-serif`;hx.textAlign='center';hx.fillText('★',a[0],a[1]+4);}
    for(const c of city.chimneys){if(!chActive(c))continue;const a=mp(c.x,c.z);hx.fillStyle=rgb(KIND[c.kind].col);hx.beginPath();hx.arc(a[0],a[1],2.6*S,0,7);hx.fill();}
    const a=mp(P.pos[0],P.pos[2]);hx.translate(a[0],a[1]);hx.rotate(P.heading);hx.fillStyle='#fff';hx.beginPath();hx.moveTo(0,-6*S);hx.lineTo(4*S,5*S);hx.lineTo(-4*S,5*S);hx.closePath();hx.fill();
    hx.restore();
    my+=ms+6;
  }
  // vent
  const wsp=Math.hypot(game.wind[0],game.wind[1]);
  if(wsp>0.2&&st==='playing'){
    const wx=R-30*S,wy=my+22*S;
    panel(R-70*S,my,70*S,44*S);hx.save();hx.translate(wx-8*S,wy);hx.rotate(Math.atan2(game.wind[0],-game.wind[1]));hx.strokeStyle='#9fd8ff';hx.lineWidth=2.5;hx.beginPath();hx.moveTo(0,10*S);hx.lineTo(0,-10*S);hx.lineTo(-5*S,-4*S);hx.moveTo(0,-10*S);hx.lineTo(5*S,-4*S);hx.stroke();hx.restore();
    txt('Vent',R-8*S,my+16*S,10*S,'#a9b8cf','right',600);txt(wsp.toFixed(1)+' m/s',R-8*S,my+34*S,13*S,'#f5f7fb','right');
  }
  // bas centre : réserve de cadeaux
  const iw=18*S,gap=4*S,tw=C.AMMO*(iw+gap),ax=W/2-tw/2,ay=H-(TU?20:16)-SA.b-iw;
  panel(ax-8,ay-6,tw+12,iw+12);
  for(let i=0;i<C.AMMO;i++){
    const x=ax+i*(iw+gap),full=i<game.ammo;
    hx.fillStyle=full?['#d7263d','#1f7a4d','#3a7bd5','#f4c95d'][i%4]:'rgba(255,255,255,0.12)';hx.fillRect(x,ay,iw,iw);
    if(full){hx.fillStyle='#f5f7fb';hx.fillRect(x+iw/2-1.5*S,ay,3*S,iw);hx.fillRect(x,ay+iw/2-1.5*S,iw,3*S);}
  }
  // bas gauche : horizon artificiel + tableau de vol (vitesse, altitude, sol, vario, gaz)
  const agl=P.pos[1]-meshHeight(P.pos[0],P.pos[2]),Rh=(TU?40:50)*S,hxc=L+Rh+4,hyc=H-14-SA.b-Rh;
  drawHorizon(hxc,hyc,Rh,pitch,bank);
  const fw=Math.min(158*S,Math.max(120,W*0.2)),fh=82*S,fx=L+Rh*2+14,fy=H-12-SA.b-fh,row=15*S,F=10.5*S;
  panel(fx,fy,fw,fh);
  const stall=P.lift<0.92;
  txt('VITESSE',fx+8*S,fy+row,F,'#9fb2cc',"left",600);txt(Math.round(P.speed*3.6)+' km/h',fx+fw-8*S,fy+row,13*S,stall?'#ff6a5a':'#f5f7fb','right');
  txt('ALTITUDE',fx+8*S,fy+row*2,F,'#9fb2cc',"left",600);txt(Math.round(P.pos[1])+' m',fx+fw-8*S,fy+row*2,13*S,'#f5f7fb','right');
  txt('SOL',fx+8*S,fy+row*3,F,'#9fb2cc',"left",600);txt(Math.round(agl)+' m',fx+fw-8*S,fy+row*3,13*S,agl<25?'#ffb547':'#f5f7fb','right');
  txt('VARIO',fx+8*S,fy+row*4,F,'#9fb2cc',"left",600);txt((P.vel[1]>=0?'+':'')+P.vel[1].toFixed(1)+' m/s',fx+fw-8*S,fy+row*4,13*S,'#f5f7fb','right');
  txt('GAZ',fx+8*S,fy+row*5+2*S,F,'#9fb2cc',"left",600);
  const gbx=fx+44*S,gbw=fw-54*S;hx.fillStyle='rgba(255,255,255,0.12)';hx.fillRect(gbx,fy+row*5-6*S,gbw,8*S);
  hx.fillStyle='#ffb547';hx.fillRect(gbx,fy+row*5-6*S,gbw*P.throttle,8*S);
  // bas droite : rappel des touches du périphérique utilisé
  if(!TU&&(game.tPlay<150||st==='intro')){
    const a=st==='intro'?1:clamp(1-(game.tPlay-120)/30,0.35,1),hl=helpLines();hx.globalAlpha=a;
    txt(hl[0],R,H-34-SA.b,11*S,'#c8d6e8','right',600);
    txt(hl[1],R,H-18-SA.b,11*S,'#c8d6e8','right',600);hx.globalAlpha=1;
  }
  // flèche vers la cible active la plus proche
  if(st==='playing'&&!lock.target){
    let best=null,bd=1e9;for(const c of city.chimneys){if(!chActive(c)||c.incoming)continue;const d=Math.hypot(c.x-P.pos[0],c.z-P.pos[2]);if(d<bd){bd=d;best=c;}}
    if(best){
      const pr=project([best.x,best.y+10,best.z]),on=pr.w>0&&Math.abs(pr.x)<0.9&&Math.abs(pr.y)<0.85;
      const col=rgb(KIND[best.kind].col);
      if(on&&best===lock.cand){}
      else if(on){const sx=(pr.x*0.5+0.5)*W,sy=(0.5-pr.y*0.5)*H;txt(Math.round(bd)+' m',sx,sy-18*S,12*S,col,'center');hx.fillStyle=col;hx.beginPath();hx.moveTo(sx,sy-8*S);hx.lineTo(sx-7*S,sy-18*S+2);hx.lineTo(sx+7*S,sy-18*S+2);hx.fill();}
      else{
        let dx=pr.x,dy=pr.y;if(pr.w<0){dx=-dx;dy=-dy;}if(Math.abs(dx)<1e-3&&Math.abs(dy)<1e-3)dy=-1;
        const a=Math.atan2(-dy*H,dx*W),Rr=Math.min(W,H)*0.38,cx=W/2+Math.cos(a)*Rr*1.2,cy=H/2+Math.sin(a)*Rr;
        hx.save();hx.translate(clamp(cx,40,W-40),clamp(cy,60,H-60));hx.rotate(a);hx.fillStyle=col;hx.beginPath();hx.moveTo(16*S,0);hx.lineTo(-8*S,-11*S);hx.lineTo(-3*S,0);hx.lineTo(-8*S,11*S);hx.closePath();hx.fill();hx.restore();
        txt(Math.round(bd)+' m',clamp(cx,40,W-40),clamp(cy,60,H-60)+26*S,11*S,col,'center');
      }
    }
  }
  // avertissements : décrochage, relief
  let wy=H*0.24;
  if(st==='playing'){
    if(stall&&blink){txt('DÉCROCHAGE : pique le nez et mets les gaz !',W/2,wy,20*S,'#ff6a5a','center',800);wy+=28*S;}
    const tAhead=meshHeight(P.pos[0]+P.vel[0]*3,P.pos[2]+P.vel[2]*3);
    if(((agl<40&&P.vel[1]<-4)||P.pos[1]+P.vel[1]*3<tAhead+8)&&blink&&P.inv<=0)txt('RELIEF : remonte !',W/2,wy,20*S,'#ffb547','center',800);
  }
  // manche virtuel de la souris / viseur
  if(st==='playing'){
    if(locked){const rr=60*S;hx.strokeStyle='rgba(255,255,255,0.3)';hx.lineWidth=1.5;hx.beginPath();hx.arc(W/2,H/2,rr,0,7);hx.stroke();hx.fillStyle='rgba(244,201,93,0.9)';hx.beginPath();hx.arc(W/2+input.mx*rr,H/2+input.my*rr,5,0,7);hx.fill();}
    else if(game.cam!==2&&game.cam!==3){hx.strokeStyle='rgba(255,255,255,0.35)';hx.lineWidth=1.5;hx.beginPath();hx.arc(W/2,H/2,4,0,7);hx.stroke();}
    if(!locked&&!TU&&input.device==='souris'&&game.tPlay<12)txt('Clique dans le jeu pour piloter à la souris',W/2,H*0.7,13*S,'rgba(238,243,250,0.7)','center',600);
  }
  // viseur et verrouillage de cible
  if(st==='playing'&&lock.ring){
    const R=lock.ring,tg=lock.target,cd=lock.cand;
    // trait foncé dessous, clair dessus : lisible sur la neige comme sur la nuit
    const trait=(col,w,f)=>{hx.strokeStyle='rgba(8,16,34,0.75)';hx.lineWidth=w+3;f();hx.strokeStyle=col;hx.lineWidth=w;f();};
    if(!tg){
      trait(cd?'#f4c95d':'#ffffff',3,()=>{for(let i=0;i<4;i++){hx.beginPath();hx.arc(R.x,R.y,R.r,i*Math.PI/2+0.25,(i+1)*Math.PI/2-0.25);hx.stroke();}});
      if((lock.n||0)<3)txt(cd?'Garde-la dans le cercle…':'Place une cheminée éclairée dans le cercle',R.x,R.y-R.r-12*S,14*S,cd?'#f4c95d':'#ffffff','center',800);
    }
    const c=tg||cd;
    if(c){const s=project([c.x,c.y,c.z]);if(s.w>0){
      const x=(s.x*0.5+0.5)*W,y=(0.5-s.y*0.5)*H,k=tg?1:clamp(lock.t/C.LOCK_T,0,1),q=(tg?17:30-13*k)*S;
      const col=tg?'#5dff8a':'#f4c95d';
      trait(col,4,()=>{for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){hx.beginPath();hx.moveTo(x+a*q,y+b*q*0.45);hx.lineTo(x+a*q,y+b*q);hx.lineTo(x+a*q*0.45,y+b*q);hx.stroke();}});
      if(tg){const m='VERROUILLÉE · '+giftKey(),w=176*S;panel(x-w/2,y+q+6*S,w,24*S);txt(m,x,y+q+23*S,14*S,'#5dff8a','center',800);}
      else trait(col,5,()=>{hx.beginPath();hx.arc(x,y,q+9*S,-Math.PI/2,-Math.PI/2+k*Math.PI*2);hx.stroke();});
    }}
  }
  // messages
  let yy=H*0.3+(st==='playing'&&P.lift<0.92?30*S:0);
  for(const m of game.msgs){const a=clamp(m.t/0.5,0,1);hx.globalAlpha=a;txt(m.txt,W/2,yy,26*S,m.col,'center',800);if(m.sub)txt(m.sub,W/2,yy+22*S,15*S,'#9dffb0','center');hx.globalAlpha=1;yy+=m.sub?54*S:38*S;}
  if(game.outMsg&&st==='playing')txt('Retour vers la ville !',W/2,H*0.2,22*S,'#ffb547','center',800);
  if(game.tip&&st==='playing'){const w=Math.min(W-40,640*S);panel(W/2-w/2,H*0.62,w,36*S);txt(game.tip,W/2,H*0.62+24*S,14*S,'#f5f7fb','center',700);}
  if(game.ammo===0&&st==='playing'&&Math.floor(performance.now()/400)%2===0)txt('Plus de cadeaux : cherche un nuage doré ou le grand sapin',W/2,H-70*S-SA.b,14*S,'#ffb0a0','center');
  if(sleigh.inv>0&&st==='playing'){hx.fillStyle='rgba(255,120,100,'+(0.12*Math.min(1,sleigh.inv)).toFixed(2)+')';hx.fillRect(0,0,W,H);}
}

/* ===== Écrans HTML ===== */
const $=id=>document.getElementById(id);
const modals=[];
const UI={
  ready:false,
  canStart(){return UI.ready&&game.state==='title';},
  start(){
    if(!UI.canStart())return;
    initAudio();$('title').remove();music.mode='game';music.melodyOnly=null;music.bpm=112;
    game.score=0;game.time=0;game.elapsedDone=0;game.tPlay=0;game.stats=[];game.prolonged=[false,false];game.finished=false;game.sapinUsed=false;game.momoDone=false;game.dawnBlend=0;game.tipsDone={};
    for(const c of city.chimneys)c.done=false;
    startDistrict(0,false);
  },
  /* pause : fenêtre commune NM.modal (navigable clavier, souris et manette). B / Échap = Reprendre (premier bouton .alt). */
  pauseEl:null,
  showPause(on){
    if(UI.pauseEl){UI.pauseEl.remove();UI.pauseEl=null;}
    if(!on)return;
    const soft='background:var(--nuit-2);color:var(--neige);border:1px solid var(--ligne)';
    const m=NM.modal('<h2>Pause</h2><p style="margin:4px 0 0">La nuit attend, rien ne presse.</p>',[
      {label:'Reprendre',alt:true,keep:true,onClick:()=>setPause(false)},
      {label:'Paramètres',keep:true,onClick:()=>NM.openSettings(()=>{const b=UI.pauseEl&&UI.pauseEl.querySelector('.nm-row button:nth-child(2)');if(b)b.focus();})},
      {label:'Recommencer le quartier',keep:true,onClick:()=>{game.state='playing';UI.showPause(false);retryDistrict();}},
      {label:'Retour au hub',keep:true,onClick:()=>NM.goHub()}]);
    const bs=m.querySelectorAll('.nm-row button');
    bs[0].style.cssText='background:var(--or);color:var(--nuit)';for(let i=1;i<bs.length;i++)bs[i].style.cssText=soft;
    m.querySelector('.nm-row').style.cssText='flex-direction:column;align-items:stretch';m.querySelector('.nm-panel').style.maxWidth='400px';
    m.id='pause';UI.pauseEl=m;
  },
  showCard(on,d){
    const el=$('card');el.classList.toggle('hidden',!on);
    if(on){const D=DISTRICTS[d];el.innerHTML='<div class="n">Quartier '+(d+1)+' sur '+DISTRICTS.length+'</div><h2>'+escapeHtml(D.name)+'</h2><p>Livre '+D.quota+' cadeaux dans les cheminées éclairées avant l\'aube.</p>';}
  },
  toast(msg,btns){const el=$('toast');el.innerHTML='<div>'+escapeHtml(msg)+'</div><div class="nm-row"></div>';const row=el.querySelector('.nm-row');
    for(const b of btns){const x=document.createElement('button');x.className='nm-btn'+(b.alt?' alt':'');x.textContent=b.label;x.onclick=()=>{b.onClick&&b.onClick();};row.appendChild(x);}el.classList.remove('hidden');},
  hideToast(){$('toast').classList.add('hidden');},
  helpMenu(){
    UI.toast('Un coup de main ?',[{label:'Continuer',onClick:()=>{UI.hideToast();game.noDeliv=0;game.helpShown=false;}},
      {label:'Réessayer le quartier',alt:true,onClick:()=>{UI.hideToast();game.helpShown=false;retryDistrict();}},
      {label:game.deliv>=4?'Passer ce quartier (1 étoile max)':'Passer (4 livraisons minimum)',alt:true,onClick:()=>{UI.hideToast();game.helpShown=false;skipDistrict();}}]);
  },
  closeModals(){while(modals.length){const m=modals.pop();if(m.parentNode)m.remove();}},
  districtEnd(o){
    const {d,S,bonus,timeB,ammoB,perfect,orB,last}=o;
    const prec=S.n?Math.round(100*(1-clamp(S.ratio/S.n,0,1))):0;
    const rows=[['Cadeaux livrés',game.deliv+' / '+DISTRICTS[d].quota],['Temps',fmtTime(S.t)+(S.prolonged?' (aube)':'')],['Précision moyenne',prec+' %'],
      ['Bonus de temps',timeB],['Bonus de cadeaux restants',ammoB],['Tournée parfaite',perfect?perfect:'—'],['Cheminées dorées',orB||'—'],['Score total',game.score]];
    const html='<h2>Quartier '+(d+1)+' terminé !</h2><p>'+escapeHtml(DISTRICTS[d].name)+'</p><table class="bilan">'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>').join('')+'</table>';
    const m=NM.modal(html,[{label:last?'La suite…':'Quartier suivant',alt:true,onClick:()=>nextDistrict()},{label:'Retour au hub',onClick:()=>NM.goHub()}]);
    {const bs=m.querySelectorAll('.nm-row button');bs[0].style.cssText='background:var(--or);color:var(--nuit)';bs[1].style.cssText='background:var(--nuit-2);color:var(--neige);border:1px solid var(--ligne)';}
    modals.push(m);
  },
  showEndCard(t,i){const el=$('endcard');el.classList.remove('hidden');el.style.animation='none';void el.offsetWidth;el.style.animation='';el.innerHTML='<p>'+escapeHtml(t)+'</p>'+(i===5?'':'<small>Entrée / clic / A : suivant · Échap / B : passer</small>');},
  hideEndCard(){$('endcard').classList.add('hidden');},
  showCredits(){
    const d=NM.load().done||{},stars=n=>n?'★'.repeat(n):'';
    const row=(i)=>{const c=NM.CHAPTERS[i],r=d[c.id];return '<div class="cr">Chapitre '+c.n+' : '+escapeHtml(c.title)+' <span>'+(r&&r.score!=null?r.score:'—')+' '+(r&&r.stars?stars(r.stars):'')+'</span></div>';};
    const cur={score:game.score,stars:totalStars()};
    let rows='';for(let i=0;i<7;i++){if(i===6&&!(d[CHAPTER_ID]))rows+='<div class="cr">Chapitre 7 : La Tournée <span>'+cur.score+' '+stars(cur.stars)+'</span></div>';else rows+=row(i);}
    const el=$('credits');el.classList.remove('hidden');
    el.innerHTML='<div id="crIn"><h1>NOËL MOMO</h1><p>Un jeu de Noël, fait avec amour.</p><br>'+rows+'<br><p>'+escapeHtml(TEXTS.creditsIdea)+'</p><p>Game design et level design : l\'équipe de rédaction</p><p>Programmation : l\'équipe de développement</p><p>Modèles 3D : Blender (scripts maison)</p><p>Musique et sons : synthèse WebAudio, composition originale</p><p>Moteur de vol : Ciel Libre ; moteur de tennis : Balle de Break</p><br><p>Remerciements : le Père Noël, Rodolphe, Tornade, Danseur, Furie, Fringant, Comète, Cupidon, Éclair, Tonnerre, et le Père Fouettard (bon joueur).</p><br><h2>'+escapeHtml(TEXTS.creditsThanks)+'</h2><p class="hint">Appuie sur Entrée pour continuer</p></div>';
    game.creditsY=H;UI.creditsStep(0);
  },
  creditsStep(dt){const inn=$('crIn');if(!inn)return;game.creditsY-=40*dt*(keys.has('ArrowDown')?4:1);inn.style.transform='translateY('+game.creditsY+'px)';
    if(game.creditsY<-inn.offsetHeight-20)endCredits();},
  hideCredits(){$('credits').classList.add('hidden');},
  victory(o){
    const m=NM.victory(CHAPTER_ID,o,{title:TEXTS.victoryTitle,body:'Tous les cadeaux sont livrés. Score : '+o.score+' · '+'★'.repeat(o.stars)+' · '+fmtTime(o.temps)});
    modals.push(m);
  },
  audioUpdate(dt){
    if(!audioOn||!music.ctx)return;
    const c=music.ctx,t=c.currentTime,st=game.state;
    const mv=st==='paused'?0.2:(st==='district_end'||st==='cinematic'||st==='credits'||st==='over')?0.6:st==='title'?0.35:0.45;
    music.out.gain.setTargetAtTime(mv,t,0.15);
    music.mode=st==='title'?'title':'game';
    if(windNode){windNode.g.gain.setTargetAtTime((st==='playing'||st==='intro')?0.02*sleigh.speed/36:0,t,0.3);windNode.f.frequency.setTargetAtTime(300+sleigh.speed*6,t,0.3);}
    if(st==='playing'&&sleigh.lift<0.92){stallT-=dt;if(stallT<=0){stallT=0.45;NM.sfx.tone(660,0.14,0.07,'sine');}}
    if(st==='playing'||st==='intro'){
      bellT-=dt;
      if(bellT<=0){bellT=1/lerp(4,8,clamp((sleigh.speed-14)/22,0,1));NM.sfx.noise(0.04,8500,0.03,'highpass');NM.sfx.tone(2600+Math.random()*600,0.05,0.012,'triangle');}
    }
  },
};

/* ===== Tactile ===== */
function setTouchMode(on){input.touchUI=on;document.body.classList.toggle('touch',on);}
setTouchMode(isTouch);
window.addEventListener('touchstart',()=>{if(!input.touchUI)setTouchMode(true);},{passive:true});
(function touchInit(){
  const tZone=$('tStickZone'),tBase=$('tBase'),tKnob=$('tKnob'),tThr=$('tThr'),tThrFill=$('tThrFill'),tThrVal=$('tThrVal');
  function stickMove(e){const R=60;let dx=e.clientX-touch.ox,dy=e.clientY-touch.oy;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l;}touch.sx=dx/R;touch.sy=dy/R;tKnob.style.transform=`translate(${dx}px,${dy}px)`;}
  function stickEnd(e){if(e.pointerId!==touch.stickId)return;touch.stickId=null;touch.sx=touch.sy=0;tKnob.style.transform='';tBase.classList.remove('on');tBase.style.left='';tBase.style.top='';}
  tZone.addEventListener('pointerdown',e=>{e.preventDefault();if(touch.stickId!==null)return;touch.stickId=e.pointerId;try{tZone.setPointerCapture(e.pointerId);}catch(_){}
    touch.ox=e.clientX;touch.oy=e.clientY;tBase.style.left=e.clientX+'px';tBase.style.top=e.clientY+'px';tBase.classList.add('on');stickMove(e);input.device='tactile';});
  tZone.addEventListener('pointermove',e=>{if(e.pointerId===touch.stickId){e.preventDefault();stickMove(e);}});
  tZone.addEventListener('pointerup',stickEnd);tZone.addEventListener('pointercancel',stickEnd);
  const thrSet=e=>{const r=tThr.getBoundingClientRect();sleigh.throttle=clamp(1-(e.clientY-r.top-8)/(r.height-16),0,1);sleigh.thrIdle=0;};
  tThr.addEventListener('pointerdown',e=>{e.preventDefault();touch.thrId=e.pointerId;try{tThr.setPointerCapture(e.pointerId);}catch(_){}thrSet(e);});
  tThr.addEventListener('pointermove',e=>{if(e.pointerId===touch.thrId){e.preventDefault();thrSet(e);}});
  const thrEnd=e=>{if(e.pointerId===touch.thrId)touch.thrId=null;};tThr.addEventListener('pointerup',thrEnd);tThr.addEventListener('pointercancel',thrEnd);
  const hold=(id,fn,off)=>{const b=$(id);const on=e=>{e.preventDefault();fn(true);b.classList.add('on');input.device='tactile';try{b.setPointerCapture(e.pointerId);}catch(_){}};
    const of=()=>{fn(false);b.classList.remove('on');};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',of);b.addEventListener('pointercancel',of);b.addEventListener('lostpointercapture',of);};
  hold('tYawL',v=>{if(v)touch.yaw=-1;else if(touch.yaw===-1)touch.yaw=0;});hold('tYawR',v=>{if(v)touch.yaw=1;else if(touch.yaw===1)touch.yaw=0;});
  hold('tFire',v=>{touch.fire=v;if(v)input.fireEdge=true;});
  $('tCam').addEventListener('pointerdown',e=>{e.preventDefault();if(game.state==='playing')cycleCamera();});
  $('tPause').addEventListener('pointerdown',e=>{e.preventDefault();setPause(true);});
  document.addEventListener('gesturestart',e=>e.preventDefault());
  let shown=false;
  UI.touchTick=()=>{const show=input.touchUI&&game.state==='playing';if(show!==shown){shown=show;$('touch').classList.toggle('hidden',!show);if(!show){touch.sx=touch.sy=touch.yaw=0;touch.fire=false;}}
    if(show){const p=Math.round(sleigh.throttle*100);tThrFill.style.height=p+'%';tThrVal.textContent=p+'%';}};
})();

/* ===== Démarrage ===== */
let loopOn=true,lastT=performance.now(),ready=false;
function frame(now){
  if(!loopOn)return;
  const dt=Math.min(0.05,(now-lastT)/1000);lastT=now;
  if(ready){if(game.state!=='paused')update(dt);else{pollPad();UI.audioUpdate(dt);}UI.touchTick();render();drawHUD();}
  requestAnimationFrame(frame);
}
function wireUI(){
  $('btnStart').onclick=()=>UI.start();
  $('btnSettings').onclick=()=>NM.openSettings(()=>{if($('btnSettings'))$('btnSettings').focus();});
  $('oInv').checked=settings.invert;$('oInv').onchange=e=>{settings.invert=e.target.checked;saveSettings();};
  $('oAide').value=settings.aide==='expert'?'standard':settings.aide;$('oAide').onchange=e=>{settings.aide=e.target.value;saveSettings();};
  $('endcard').addEventListener('pointerdown',()=>cinematicNext(false));
  $('credits').addEventListener('pointerdown',()=>{if(game.state==='credits'&&game.creditsY<H*0.2)endCredits();});
  $('btnFull').onclick=()=>{try{const el=document.documentElement,rq=el.requestFullscreen||el.webkitRequestFullscreen;const p=rq&&rq.call(el);if(p&&p.catch)p.catch(()=>{});}catch(e){}};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.state==='playing')setPause(true);});
}
async function boot(){
  NM.snow({count:90,z:1});
  wireUI();
  NM.debugButton(()=>finishTour({score:12345,stars:2,temps:540}));
  if(NM.debug){
    const b=document.createElement('button');b.id='nm-debug-cine';b.textContent='Aller à la cinématique (debug)';b.className='nm-btn';
    b.style.cssText='position:fixed;right:10px;bottom:48px;z-index:9999;font-size:12px;padding:6px 10px';b.onclick=()=>startCinematic();document.body.appendChild(b);
  }
  const prog=$('loadbar');
  MODELS=await loadModels(p=>{prog.style.width=Math.round(p*100)+'%';});
  for(const n of Object.keys(MODELS)){const m=MODELS[n];if(!m||!m.data)continue;m.mesh=new Mesh({a:m.data,n:m.count});if(m.glow)m.glowMesh=new Mesh({a:m.glow.data,n:m.glow.count});}
  MODELS.santa=MODELS['pere-noel'];MODELS.traineau.mesh=MODELS.traineau.mesh;
  MODELS.renne.mesh=MODELS.renne.mesh;
  city=genCity(MODELS);city.mounts=genMountains(MODELS);world=buildWorld(city);
  city.landmarks.momo.lit=true;city.landmarks.eglise.lit=true;
  roadMesh=bakeRoads(city);chunkList=bakeChunks(city);initChimGrid();buildTraces();
  titleStep(0);updateNight(0,0);ensureTerrain(sleigh.pos,true);
  for(const c of city.magic)c.spent=0;
  ready=true;UI.ready=true;
  $('loadwrap').classList.add('hidden');$('loadnote').textContent='';$('btnStart').classList.remove('hidden');$('btnStart').disabled=false;$('btnStart').focus();
  if(MODELS._fails)$('loadnote').textContent='Certains modèles 3D sont absents : formes simples utilisées.';
  window.__tournee_ready=true;
  if(NM.debug)exposeDebug();
}
function exposeDebug(){
  window.__tournee={game,city,sleigh,cam,settings,C,KIND,DISTRICTS,world,drawStats,particles:()=>particles,gifts:()=>gifts,
    skipTo(q){if(game.state==='title')UI.start();game.finished=false;UI.closeModals();game.dawn=false;startDistrict(q,false);game.introT=0;beginPlay();},
    keys,input,sec,ARCH,setPause,secret,checkNoMiss,SEC,cycleCamera,bankAngle,fwdOf,diff,
    tp(x,y,z,h,sp){sleigh.pos=[x,y,z];sleigh.q=qFromHeading(h);sleigh.heading=h;sleigh.pr=sleigh.rr=sleigh.yr=0;sleigh.vs=0;sleigh.inv=0;sleigh.kick=[0,0,0];if(sp)sleigh.speed=sp;sec.prevPos=null;cam.off=Q.rot(sleigh.q,[0,6,24]);ensureTerrain(sleigh.pos);},
    finishDistrict(){game.deliv=game.quota;},
    setAmmo(n){game.ammo=n;},
    
    cinematic(){startCinematic();},
    throwGift,giftSpawn,predictDrop,activeChims,chimsNear,chActive,deliver,startDistrict,beginPlay,finishTour,startCredits,endCredits,nextDistrict,retryDistrict,update,render,drawHUD,qFromHeading,nightProgress,
    step(n,dt=1/60){for(let i=0;i<n;i++)update(dt);},
    stop(){loopOn=false;},resume(){if(!loopOn){loopOn=true;lastT=performance.now();requestAnimationFrame(frame);}},
    view(){render();drawHUD();},
  };
}
requestAnimationFrame(frame);
boot();
