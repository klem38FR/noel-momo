'use strict';
/* La Tournée - la ville : plan fixe de 4 quartiers, remplissage déterministe (graine 1224), collisions, cuisson en chunks. */
const CITY_SEED=1224;
const DISTRICTS=[
  {id:0,name:'Village des Flocons',x0:-400,x1:300,z0:-500,z1:0,quota:8,time:170,best:130,start:{x:-540,z:-250,h:Math.PI/2,y:80}},
  {id:1,name:'Centre-Ville Scintillant',x0:450,x1:1150,z0:-700,z1:0,quota:12,time:220,best:170,start:{x:330,z:-357,h:Math.PI/2,y:75}},
];
const PLAY_RECT={x0:-700,x1:1350,z0:-860,z1:260};
const BUTTE={x:1082,z:-640};
const SAPIN_GEANT={x:794,z:-357};
/* Arche de Noël : enjambe l'avenue est-ouest, juste avant la place du grand sapin (secret). */
const ARCH={x:626,z:-357,gap:13,under:38,top:46};
const MAGIC_CLOUDS=[
  {x:-250,y:75,z:-120,d:0},{x:200,y:90,z:-400,d:0},{x:560,y:95,z:-150,d:1},{x:1040,y:95,z:-540,d:1},{x:1050,y:95,z:-130,d:1}];
/* nuages les plus hauts (secret) */
const HIGH_CLOUDS=[{x:-60,y:360,z:-250,s:0.95},{x:800,y:372,z:-120,s:1.0},{x:1010,y:366,z:-560,s:0.95}];
const KIND={ // couleur du faisceau, rayon de capture (mode Complète), multiplicateur
  std:{col:[1.0,0.80,0.30],r:1.8,mult:1},tour:{col:[0.40,0.90,1.0],r:2.2,mult:1.5},blink:{col:[0.70,0.50,1.0],r:1.8,mult:1.5},
  or:{col:[1.0,0.95,0.70],r:1.6,mult:3},momo:{col:[0.9,0.15,0.2],r:2.0,mult:5},plain:{col:[0,0,0],r:0,mult:0}};

/* ---------- relief ---------- */
function rectDist(r,x,z){const dx=Math.max(r.x0-x,0,x-r.x1),dz=Math.max(r.z0-z,0,z-r.z1);return Math.hypot(dx,dz);}
function cityHeight(x,z){
  let dm=1e9;for(const r of DISTRICTS){const d=rectDist(r,x,z);if(d<dm)dm=d;}
  const edge=smooth(0,60,dm);
  const base=(vnoise(x/450+11.3,z/450+7.7)*14+vnoise(x/140,z/140)*3)*edge;
  const db=(x-BUTTE.x)*(x-BUTTE.x)+(z-BUTTE.z)*(z-BUTTE.z);
  return base+8*Math.exp(-db/(2*28*28));
}
const CELL=48,NCELL=100,HALF=NCELL*CELL/2;
function meshHeight(x,z){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),fx=x/CELL-i,fz=z/CELL-j;
  const hA=cityHeight(i*CELL,j*CELL),hD=cityHeight((i+1)*CELL,(j+1)*CELL);
  if(fx>=fz){const hB=cityHeight((i+1)*CELL,j*CELL);return hA+(hB-hA)*fx+(hD-hB)*fz;}
  const hC=cityHeight(i*CELL,(j+1)*CELL);return hA+(hC-hA)*fz+(hD-hC)*fx;
}
const groundAt=meshHeight;

/* ---------- types de bâtiments (échelles sur les modèles Blender) ---------- */
const BT={
  maison_a:{m:'maison-a',s:[1.15,1.15,1.15],tint:[1,1,1]},
  maison_b:{m:'maison-b',s:[1.1,1.1,1.1],tint:[1,1,1]},
  maison_c:{m:'maison-c',s:[1.1,1.1,1.1],tint:[1,1,1]},
  immeuble_a:{m:'immeuble',s:[1.3,1.5,1.3],tint:[1,0.95,0.95]},
  immeuble_b:{m:'immeuble',s:[1.15,2.27,1.15],tint:[0.72,0.9,1.25]},
  eglise:{m:'eglise',s:[1.6,1.6,1.6],tint:[1,1,1]},
  momo:{m:'maison-a',s:[1.35,1.35,1.35],tint:[1.45,1.1,1.15]},
};
const CHURCH_BOXES=[[-4.5,4.5,-7.7,-3.5,23.7,23.2],[-4,4,-3.5,8,14.6,14.1],[-4.5,4.5,8,10.4,12.5,9.8]];

function distSeg(px,pz,x0,z0,x1,z1){
  const dx=x1-x0,dz=z1-z0,l2=dx*dx+dz*dz;let t=l2?((px-x0)*dx+(pz-z0)*dz)/l2:0;t=clamp(t,0,1);
  return Math.hypot(px-(x0+dx*t),pz-(z0+dz*t));
}

function genCity(M){
  const rng=mulberry32(CITY_SEED);
  const city={landmarks:{},buildings:[],chimneys:[],trees:[],lamps:[],roads:[],clouds:[],magic:MAGIC_CLOUDS.map(c=>Object.assign({},c)),M,
    plaza:{x:SAPIN_GEANT.x,z:SAPIN_GEANT.z,h:65},pond:{x:-100,z:-420,a:35,b:25},arch:null,high:HIGH_CLOUDS.map(c=>Object.assign({touched:false},c)),sapinGeant:{x:SAPIN_GEANT.x,z:SAPIN_GEANT.z,R:14,H:64}};
  const R=city.roads;
  const road=(d,x0,z0,x1,z1,w,o={})=>{R.push(Object.assign({d,x0,z0,x1,z1,w},o));};
  const roadDist=(x,z)=>{let m=1e9;for(const r of R){const d=distSeg(x,z,r.x0,r.z0,r.x1,r.z1)-r.w/2;if(d<m)m=d;}return m;};
  const inPlaza=(x,z,m=0)=>Math.abs(x-city.plaza.x)<city.plaza.h+m&&Math.abs(z-city.plaza.z)<city.plaza.h+m;
  const inPond=(x,z,m=0)=>{const p=city.pond;return ((x-p.x)/(p.a+m))**2+((z-p.z)/(p.b+m))**2<1;};
  const inD=(d,x,z,m=0)=>{const r=DISTRICTS[d];return x>r.x0+m&&x<r.x1-m&&z>r.z0+m&&z<r.z1-m;};

  function makeArch(){
    const A=ARCH,g=A.gap,pw=5,boxes=[
      {x0:A.x-pw/2,x1:A.x+pw/2,z0:A.z-g-pw,z1:A.z-g,top:A.top,land:A.top,base:-2},
      {x0:A.x-pw/2,x1:A.x+pw/2,z0:A.z+g,z1:A.z+g+pw,top:A.top,land:A.top,base:-2},
      {x0:A.x-pw/2-0.5,x1:A.x+pw/2+0.5,z0:A.z-g-pw-1,z1:A.z+g+pw+1,top:A.top,land:A.top,base:A.under}];
    const b=new Builder(1024),gb=new Builder(1024),RED=[0.80,0.13,0.18],WH=[0.96,0.96,0.98],GOLD=[1.0,0.82,0.3];
    for(const sgn of [-1,1]){
      const cz=A.z+sgn*(g+pw/2);
      for(let y=0;y<A.under;y+=4)b.box(A.x,y+2,cz,pw,4,pw,(y/4)%2?WH:RED);
      b.box(A.x,A.under-1,cz,pw+1.2,2,pw+1.2,GOLD);
    }
    b.box(A.x,(A.under+A.top)/2,A.z,pw+1,A.top-A.under,2*(g+pw)+2,RED);
    b.box(A.x,A.top+0.4,A.z,pw+1.4,0.8,2*(g+pw)+2.6,WH);
    // guirlande lumineuse sous le linteau et le long des piliers
    const cols=[[1,0.3,0.3],[0.3,1,0.5],[1,0.85,0.3],[0.4,0.6,1]];
    for(let k=0;k<=16;k++){const t=k/16,z=A.z-g+2*g*t,y=A.under-0.8-Math.sin(t*Math.PI)*3.2;gb.sphere(A.x-pw/2-0.5,y,z,0.55,cols[k%4],3,5);gb.sphere(A.x+pw/2+0.5,y,z,0.55,cols[(k+2)%4],3,5);}
    for(const sgn of [-1,1])for(let y=3;y<A.under-3;y+=4.5)gb.sphere(A.x,y,A.z+sgn*(g-0.2),0.5,cols[Math.floor(y/4.5)%4],3,5);
    // étoile au sommet
    gb.sphere(A.x,A.top+3.2,A.z,1.8,[1,0.9,0.4],3,6);
    return {boxes,mesh:new Mesh(b),glow:new Mesh(gb)};
  }
  function makeB(type,x,z,yaw,d){
    const T=BT[type],m=M[T.m],s=T.s,bn=m.bounds,an=m.anchors.cheminee||[0,bn.max[1],0];
    const q=Q.axis([0,1,0],yaw),cs=Math.cos(yaw),sn=Math.sin(yaw);
    const locals=type==='eglise'?CHURCH_BOXES:[[bn.min[0],bn.max[0],bn.min[2],bn.max[2],bn.max[1],Math.min(bn.max[1],an[1]-0.8)]];
    const boxes=locals.map(b=>{
      let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
      for(const [lx,lz] of [[b[0],b[2]],[b[1],b[2]],[b[0],b[3]],[b[1],b[3]]]){
        const sx=lx*s[0],sz=lz*s[2],wx=sx*cs+sz*sn,wz=-sx*sn+sz*cs;
        x0=Math.min(x0,wx);x1=Math.max(x1,wx);z0=Math.min(z0,wz);z1=Math.max(z1,wz);}
      return {x0:x+x0,x1:x+x1,z0:z+z0,z1:z+z1,top:b[4]*s[1],land:b[5]*s[1]};
    });
    const w=(bn.max[0]-bn.min[0])*s[0],dd=(bn.max[2]-bn.min[2])*s[2];
    const b={type,mdl:T.m,x,z,yaw,q,s,tint:T.tint,d,boxes,r:0.5*Math.hypot(w,dd)*0.8,hw:w/2,hd:dd/2,lit:rng()<0.7,blue:rng()<0.1,chim:-1,mouthL:[an[0]*s[0],an[1]*s[1],an[2]*s[2]],y:0,found:0};
    // altitude : point le plus bas du maillage sous l'emprise
    let lo=1e9,hi=-1e9;for(const [ox,oz] of [[0,0],[1,1],[-1,1],[1,-1],[-1,-1]]){const h=meshHeight(x+ox*b.hw*0.8,z+oz*b.hd*0.8);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    b.y=lo-0.15;b.found=hi-lo+0.4;
    for(const bx of boxes){bx.top+=b.y;bx.land+=b.y;}
    return b;
  }
  function free(b,d){
    if(!inD(d,b.x,b.z,10))return false;
    if(roadDist(b.x,b.z)<b.r+1.5)return false;
    if(inPlaza(b.x,b.z,b.r+6)||inPond(b.x,b.z,b.r+4))return false;
    if(Math.hypot(b.x-BUTTE.x,b.z-BUTTE.z)<22&&b.type!=='momo')return false;
    if(Math.abs(b.x-ARCH.x)<b.r+14&&Math.abs(b.z-ARCH.z)<b.r+26)return false;
    if(b.type!=='eglise'&&city.landmarks.eglise&&Math.hypot(b.x-city.landmarks.eglise.x,b.z-city.landmarks.eglise.z)<b.r+city.landmarks.eglise.r)return false;
    for(const o of city.buildings)if(Math.hypot(o.x-b.x,o.z-b.z)<(o.r+b.r)*0.95)return false;
    return true;
  }
  function tryPlace(type,x,z,yaw,d){const b=makeB(type,x,z,yaw,d);if(!free(b,d))return null;city.buildings.push(b);return b;}
  const pickW=(list)=>{let t=rng()*list.reduce((a,b)=>a+b[1],0);for(const [k,w] of list){t-=w;if(t<=0)return k;}return list[0][0];};
  function tree(x,z,s){city.trees.push({x,z,s,y:meshHeight(x,z)-0.3});}
  function lots(r,spacing,pick,opts={}){
    const dx=r.x1-r.x0,dz=r.z1-r.z0,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
    for(let t=spacing/2;t<L;t+=spacing)for(const side of (opts.sides||[-1,1])){
      if(opts.fill&&rng()>opts.fill)continue;
      const type=pick(r),T=BT[type],bn=M[T.m].bounds;
      const depth=(bn.max[2]-bn.min[2])/2*T.s[2],off=Math.max(opts.off||14,r.w/2+depth+5);
      const cx=r.x0+ux*t+nx*side*off,cz=r.z0+uz*t+nz*side*off;
      const fdx=-nx*side,fdz=-nz*side,yaw=Math.atan2(-fdx,-fdz)+(rng()-0.5)*0.14;
      if(rng()<0.15){if(inD(r.d,cx,cz,12)&&roadDist(cx,cz)>6&&!inPlaza(cx,cz,6)){tree(cx,cz,1+rng()*0.6);if(rng()<0.5)tree(cx+(rng()-0.5)*8,cz+(rng()-0.5)*8,0.9+rng()*0.5);}continue;}
      tryPlace(type,cx,cz,yaw,r.d);
    }
  }
  const L1=[['maison_a',60],['maison_b',40]];
  /* ---- Quartier 1 : village ---- */
  road(0,-400,-250,300,-250,8,{main:true});
  for(const x of [-250,-20,150])road(0,x,-500,x,0,5);
  for(const r of R.filter(r=>r.d===0))lots(r,26,()=>pickW(L1));
  /* ---- Quartier 2 : centre-ville, grille 6x6 de blocs de 100 m, rues de 14 m, place du grand sapin au centre ---- */
  const bx0=462,bz0=-692,P3=114;
  for(let i=0;i<=6;i++){const x=bx0+i*P3-7+(i===3?-3:0),w=i===3?18:14;road(1,x,-700,x,0,w,{main:i===3||i===0});}
  for(let j=0;j<=6;j++){const z=bz0+j*P3-7;road(1,450,z,1150,z,14,{main:j%2===0});}
  city.arch=makeArch();
  city.landmarks.eglise=(()=>{const b=makeB('eglise',1082,-414,Math.PI/2,1);city.buildings.push(b);return b;})();
  city.landmarks.momo=(()=>{const b=makeB('momo',BUTTE.x,BUTTE.z,-Math.PI/2,1);city.buildings.push(b);return b;})();
  for(let i=0;i<6;i++)for(let j=0;j<6;j++){
    const cx=bx0+i*P3+50,cz=bz0+j*P3+50,central=i>=1&&i<=4&&j>=1&&j<=4;
    if(central){const t=rng()<0.5?'immeuble_a':'immeuble_b';tryPlace(t,cx,cz,Math.floor(rng()*4)*Math.PI/2,1);}
    else{
      const n=rng()<0.6?2:1;
      for(let k=0;k<n;k++){const ox=(k?1:-1)*(n===2?24:0),oz=(rng()-0.5)*30;
        const faceRoad=Math.floor(rng()*4)*Math.PI/2;
        tryPlace('maison_c',cx+ox,cz+oz,faceRoad,1);}
    }
  }
  /* ---- arbres : jardins déjà plantés, plus zones tampon ---- */
  for(const r of DISTRICTS){
    const n=[38,60][r.id];let tries=0,got=0;
    while(got<n&&tries++<3000){
      const x=r.x0-190+rng()*(r.x1-r.x0+380),z=r.z0-190+rng()*(r.z1-r.z0+380);
      const inside=inD(r.id,x,z,0);
      if(inside&&rng()<0.8)continue;
      if(inD((r.id+1)%2,x,z,-20))continue;
      if(roadDist(x,z)<10||inPlaza(x,z,10)||inPond(x,z,8))continue;
      let ok=true;for(const b of city.buildings)if(Math.hypot(b.x-x,b.z-z)<b.r+5){ok=false;break;}
      if(!ok)continue;
      tree(x,z,0.9+rng()*0.8);got++;
    }
  }
  /* ---- lampadaires ---- */
  for(const r of R){
    if(!r.main||r.hill)continue;
    const dx=r.x1-r.x0,dz=r.z1-r.z0,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
    const step=r.d===1?80:40;let k=0;
    for(let t=20;t<L;t+=step,k++){
      const side=k%2?1:-1,x=r.x0+ux*t+nx*side*(r.w/2+1.5),z=r.z0+uz*t+nz*side*(r.w/2+1.5);
      if(inPlaza(x,z,0))continue;
      city.lamps.push({x,z,y:meshHeight(x,z)});
    }
  }
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2;city.lamps.push({x:SAPIN_GEANT.x+Math.cos(a)*48,z:SAPIN_GEANT.z+Math.sin(a)*48,y:0});}
  /* ---- cheminées : toutes ; puis cibles ---- */
  city.buildings.forEach((b,i)=>{
    const m=Q.rot(b.q,b.mouthL);
    const ch={id:city.chimneys.length,x:b.x+m[0],y:b.y+m[1],z:b.z+m[2],kind:'plain',r:0,district:b.d,bi:i,marked:false,done:false,ph:rng()*6,baseMouthY:m[1]};
    b.chim=ch.id;city.chimneys.push(ch);
  });
  const nearRefill=(x,z)=>{
    for(const c of city.magic)if(Math.hypot(c.x-x,c.z-z)<430)return true;
    return Math.hypot(SAPIN_GEANT.x-x,SAPIN_GEANT.z-z)<430;};
  function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function choose(d,kind,n,filter){
    const chosen=city.chimneys.filter(c=>c.marked&&c.district===d);
    let pool=shuffle(city.chimneys.filter(c=>c.district===d&&!c.marked&&filter(city.buildings[c.bi],c)));
    const take=(strict)=>{for(const c of pool){
      if(n<=0)break;if(c.marked)continue;
      if(strict&&!nearRefill(c.x,c.z))continue;
      if(chosen.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<55))continue;
      c.marked=true;c.kind=kind;c.r=KIND[kind].r;chosen.push(c);n--;}};
    take(true);if(n>0)take(false);
    return n;
  }
  const notEdge=(b,c)=>true;
  const isH=b=>b.type.startsWith('maison');
  const mo=city.chimneys[city.landmarks.momo.chim];mo.marked=true;mo.kind='momo';mo.r=KIND.momo.r;mo.district=1;
  // Village
  choose(0,'std',10,isH);
  // Centre-ville
  const ch=city.chimneys[city.landmarks.eglise.chim];ch.marked=true;ch.kind='tour';ch.r=KIND.tour.r;
  choose(1,'or',2,isH);
  choose(1,'tour',3,(b)=>b.type.startsWith('immeuble'));
  choose(1,'blink',3,isH);
  choose(1,'std',6,isH);
  /* ---- nuages décoratifs ---- */
  for(let i=0;i<24;i++)city.clouds.push({x:-900+rng()*2900,y:230+rng()*90,z:-1100+rng()*1500,s:0.3+rng()*0.4,q:Q.axis([0,1,0],rng()*6.28)});
  return city;
}

/* ---------- montagnes : couronne à mi-distance, hors de la zone de jeu (décor, aucune collision) ---------- */
const MONTS={cx:325,cz:-300,rx:1400,rz:1050,n:14,marge:60};
function genMountains(M){
  const rng=mulberry32(77),kinds=['montagne-a','montagne-c','montagne-b','montagne-c'],out=[];
  for(let k=0;k<MONTS.n;k++){
    const m=kinds[k%4];if(!M[m]||M[m].placeholder){continue;}
    const a=(k+(rng()-0.5)*0.55)/MONTS.n*Math.PI*2,s=2.5+rng()*1.0,sy=s*(0.95+rng()*0.4),ext=1+rng()*0.16;
    let x=MONTS.cx+Math.cos(a)*MONTS.rx*ext,z=MONTS.cz+Math.sin(a)*MONTS.rz*ext;
    // jamais sur la zone de jeu : on repousse si le pied de la montagne en est trop proche
    const need=100*s+MONTS.marge;
    for(let i=0;i<40&&rectDist(PLAY_RECT,x,z)<need;i++){x+=(x-MONTS.cx)*0.03;z+=(z-MONTS.cz)*0.03;}
    out.push({m,x,z,s,M:trsMat(Q.axis([0,1,0],rng()*6.283),[x,-4*s,z],[s,sy,s])});
  }
  return out;
}

/* ---------- collisions ---------- */
function buildWorld(city){
  const CS=64,grid=new Map();
  const key=(i,j)=>i*100003+j;
  const w={grid,
    add(box,b){for(let i=Math.floor(box.x0/CS);i<=Math.floor(box.x1/CS);i++)for(let j=Math.floor(box.z0/CS);j<=Math.floor(box.z1/CS);j++){
      const k=key(i,j);let l=grid.get(k);if(!l){l=[];grid.set(k,l);}l.push(box);}},
    boxesAt(x,z){return grid.get(key(Math.floor(x/CS),Math.floor(z/CS)))||[];},
    collide(p,r){
      let best=null;
      const gh=meshHeight(p[0],p[2]);
      if(p[1]-r<gh)best={n:[0,1,0],depth:gh-(p[1]-r)};
      const seen=new Set();
      for(let i=Math.floor((p[0]-r)/CS);i<=Math.floor((p[0]+r)/CS);i++)for(let j=Math.floor((p[2]-r)/CS);j<=Math.floor((p[2]+r)/CS);j++){
        const l=grid.get(key(i,j));if(!l)continue;
        for(const b of l){
          if(seen.has(b))continue;seen.add(b);
          const cx=clamp(p[0],b.x0,b.x1),cy=clamp(p[1],b.base,b.top),cz=clamp(p[2],b.z0,b.z1);
          const dx=p[0]-cx,dy=p[1]-cy,dz=p[2]-cz,d2=dx*dx+dy*dy+dz*dz;
          if(d2<r*r){
            let n,depth;
            if(d2>1e-6){const d=Math.sqrt(d2);n=[dx/d,dy/d,dz/d];depth=r-d;}
            else{n=[0,1,0];depth=r+(b.top-p[1]);}
            if(!best||depth>best.depth)best={n,depth};
          }
        }
      }
      const s=city.sapinGeant,hx=p[0]-s.x,hz=p[2]-s.z,hd=Math.hypot(hx,hz),yy=p[1]-meshHeight(s.x,s.z);
      if(yy<s.H+r){const rad=s.R*(1-clamp(yy,0,s.H)/s.H)+r;if(hd<rad){const dd=rad-hd,n=norm([hx||0.01,0.25,hz]);if(!best||dd>best.depth)best={n,depth:dd};}}
      return best;
    },
    /* hauteur de la surface (sol, toit, sapin) pour l'atterrissage des cadeaux */
    surface(x,z){
      let h=meshHeight(x,z);
      for(const b of w.boxesAt(x,z))if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&b.land>h)h=b.land;
      const s=city.sapinGeant,d=Math.hypot(x-s.x,z-s.z);if(d<s.R){const t=meshHeight(s.x,s.z)+s.H*(1-d/s.R);if(t>h)h=t;}
      return h;
    }};
  for(const b of city.buildings)for(const bx of b.boxes){bx.base=meshHeight(b.x,b.z)-2;w.add(bx,b);}
  if(city.arch)for(const bx of city.arch.boxes)w.add(bx,null);
  return w;
}

/* ---------- cuisson : routes (un seul mesh) et chunks de décor ---------- */
const CHUNK=384;
function bakeRoads(city){
  const b=new Builder(8192),ROAD=[0.60,0.64,0.74],WALK=[0.82,0.85,0.92];
  for(const r of city.roads){
    const dx=r.x1-r.x0,dz=r.z1-r.z0,L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
    const n=Math.max(1,Math.ceil(L/(r.hill?6:200)));
    const lift=r.hill?0.3:0.12;
    for(let k=0;k<n;k++){
      const t0=L*k/n,t1=L*(k+1)/n;
      const P=(t,o,hh)=>{const x=r.x0+ux*t+nx*o,z=r.z0+uz*t+nz*o;return [x,meshHeight(x,z)+hh,z];};
      for(const [o0,o1,col,hh] of [[-r.w/2-2,r.w/2+2,WALK,lift-0.02],[-r.w/2,r.w/2,ROAD,lift+0.02]])
        b.quad(P(t0,o0,hh),P(t1,o0,hh),P(t1,o1,hh),P(t0,o1,hh),col,null);
    }
  }
  // place du sapin (pavés) et étang gelé
  const pl=city.plaza,h=pl.h;
  b.quad([pl.x-h,0.2,pl.z-h],[pl.x+h,0.2,pl.z-h],[pl.x+h,0.2,pl.z+h],[pl.x-h,0.2,pl.z+h],[0.78,0.80,0.88],[pl.x,-1,pl.z]);
  const po=city.pond;
  for(let k=0;k<16;k++){const a0=k/16*6.2832,a1=(k+1)/16*6.2832;
    b.tri([po.x,0.22,po.z],[po.x+Math.cos(a0)*po.a,0.22,po.z+Math.sin(a0)*po.b],[po.x+Math.cos(a1)*po.a,0.22,po.z+Math.sin(a1)*po.b],[0.72,0.84,0.95],[po.x,-1,po.z]);}
  // parvis de l'église
  return new Mesh(b);
}
function bakeChunks(city){
  const M=city.M,chunks=new Map();
  const get=(x,z)=>{const i=Math.floor(x/CHUNK),j=Math.floor(z/CHUNK),k=i+','+j;let c=chunks.get(k);
    if(!c){c={i,j,cx:(i+0.5)*CHUNK,cz:(j+0.5)*CHUNK,body:new Builder(2048),gb:new Builder(1024),bld:[],lamps:[],giant:false,bodyMesh:null,glowMesh:null};chunks.set(k,c);}return c;};
  const ID=QI;
  for(const b of city.buildings){
    const c=get(b.x,b.z),m=M[b.mdl],Mx=trsMat(b.q,[b.x,b.y,b.z],b.s);
    c.body.append(m.data,m.count,Mx,b.tint);
    if(b.found>0.5){const hh=b.found+0.6;c.body.box(b.x,b.y-hh/2+0.4,b.z,b.hw*1.7,hh,b.hd*1.7,[0.5,0.52,0.58]);}
    if(m.glow)c.bld.push(b);
  }
  const ms=M['sapin'];
  for(const t of city.trees){const c=get(t.x,t.z);c.body.append(ms.data,ms.count,trsMat(Q.axis([0,1,0],hash2(Math.floor(t.x),Math.floor(t.z))*6.28),[t.x,t.y,t.z],[t.s,t.s*1.15,t.s]),[1,1,1]);}
  const ml=M['lampadaire'];
  for(const l of city.lamps){const c=get(l.x,l.z);c.body.append(ml.data,ml.count,trsMat(ID,[l.x,l.y,l.z],1.15),[1,1,1]);c.lamps.push(l);}
  const g=city.sapinGeant,mg=M['sapin-geant'],cg=get(g.x,g.z);
  const gy=meshHeight(g.x,g.z);g.y=gy;
  cg.body.append(mg.data,mg.count,trsMat(ID,[g.x,gy,g.z],[2.8,3.3,2.8]),[1,1,1]);cg.giant=true;
  g.M=trsMat(ID,[g.x,gy,g.z],[2.8,3.3,2.8]);
  const list=[...chunks.values()];
  for(const c of list){c.bodyMesh=new Mesh(c.body);c.body=null;rebuildGlow(city,c);}
  city.chunks=list;
  return list;
}
function rebuildGlow(city,c){
  const M=city.M,gb=c.gb;gb.n=0;
  for(const b of c.bld){
    const ch=city.chimneys[b.chim],on=b.lit||ch.done;if(!on)continue;
    const m=M[b.mdl];
    gb.append(m.glow.data,m.glow.count,trsMat(b.q,[b.x,b.y,b.z],b.s),b.blue&&!ch.done?[0.7,0.95,1.9]:[1,0.95+(b.x*7%1)*0.05,1]);
  }
  const ml=M['lampadaire'];if(ml.glow)for(const l of c.lamps)gb.append(ml.glow.data,ml.glow.count,trsMat(QI,[l.x,l.y,l.z],1.15),[1,1,1]);
  const mg=M['sapin-geant'];if(c.giant&&mg.glow)gb.append(mg.glow.data,mg.glow.count,city.sapinGeant.M,[1,1,1]);
  if(!c.glowMesh)c.glowMesh=new Mesh(gb);else c.glowMesh.set(gb);
  if(gb.n===0)c.glowMesh.count=0;
}
