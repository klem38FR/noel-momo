'use strict';
/* La Bataille de Boules de Neige - monde : cartes en grille, géométrie statique, collisions, champ de distances. */
const CELL=2;                                   // 1 case = 2 m
const WALL_H={'#':3.4,'T':7,'h':6.5,'f':4.6,'y':1.1,'X':3.2};
const MOVE_SOLID='#ThyX';
const nrm3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];};
const THEMES={
  village:{fog:[.52,.60,.78],zen:[.17,.25,.48],moon:nrm3([.35,.55,.25]),sunCol:[.40,.42,.50],ambLo:[.46,.52,.68],ambHi:[.80,.86,.97],star:.5,aur:0,fogN:24,fogF:125,
    snow:[.93,.95,1],path:[.96,.88,.68],wall:[.86,.90,.98],low:[.90,.93,1]},
  foret:{fog:[.10,.17,.28],zen:[.03,.06,.19],moon:nrm3([-.3,.6,.4]),sunCol:[.32,.40,.60],ambLo:[.28,.34,.50],ambHi:[.58,.68,.92],star:1,aur:1,fogN:9,fogF:64,
    snow:[.80,.88,1],path:[.95,.86,.62],wall:[.20,.26,.32],low:[.84,.90,1]},
  fort:{fog:[.66,.80,.92],zen:[.34,.54,.86],moon:nrm3([.2,.7,-.3]),sunCol:[.42,.46,.54],ambLo:[.42,.52,.68],ambHi:[.72,.82,.96],star:0,aur:.3,fogN:26,fogF:105,
    snow:[.80,.92,1],path:[.95,.88,.70],wall:[.58,.80,.95],low:[.70,.88,1]},
};
const hash=(a,b,s=0)=>hash2(a*7+s*131,b*13+s*17);
const cellsOf=(g,ch)=>{const o=[];for(let r=0;r<g.length;r++)for(let c=0;c<g[r].length;c++)if(g[r][c]===ch)o.push([c,r]);return o;};

class World{
  constructor(def,models){
    this.def=def;this.theme=THEMES[def.theme];this.g=def.map.map(r=>r.split(''));
    this.H=this.g.length;this.W=this.g[0].length;this.models=models;
    this.gateOpen=false;this.houses=[];this.lamps=[];this.spawns=[];this.pickups=[];this.start=[0,0];this.gate=[];this.cascade=[];this.snowman=null;
    for(let r=0;r<this.H;r++)for(let c=0;c<this.W;c++){
      const ch=this.g[r][c],x=(c+.5)*CELL,z=(r+.5)*CELL;
      if('lscoB'.includes(ch)){this.spawns.push({type:ch==='o'?'l':ch,opt:ch==='o',x,z,c,r});this.g[r][c]='.';}
      else if('nvm'.includes(ch)){this.pickups.push({kind:ch,x,z,c,r,cd:0});this.g[r][c]='.';}
      else if(ch==='S'){this.start=[x,z];this.g[r][c]='+';}
      else if(ch==='X')this.gate.push([c,r]);
      else if(ch==='f')this.lamps.push([x,z]);
      else if(ch==='w')this.cascade.push([c,r]);
      else if(ch==='K'){this.snowman=[x,z];this.g[r][c]='.';}
    }
    this.build();
    this.dist=new Int16Array(this.W*this.H);this.lastFlowCell=-1;
  }
  ch(c,r){return (c<0||r<0||c>=this.W||r>=this.H)?'#':this.g[r][c];}
  solid(c,r){const ch=this.ch(c,r);if(ch==='X')return !this.gateOpen;return MOVE_SOLID.includes(ch);}
  /* hauteur d'obstacle pour les boules (0 si libre) */
  hAt(x,z){const c=Math.floor(x/CELL),r=Math.floor(z/CELL),ch=this.ch(c,r);
    if(ch==='X')return this.gateOpen?0:3.2;if(ch==='f')return 0;if(ch==='h'){const h=this.houseAt(c,r);return h?h.h:6.5;}return WALL_H[ch]||0;}
  houseAt(c,r){for(const h of this.houses)if(c>=h.c0&&c<=h.c1&&r>=h.r0&&r<=h.r1)return h;return null;}
  /* le disque (x,z,rad) touche-t-il une case pleine ? */
  blocked(x,z,rad){
    const c0=Math.floor((x-rad)/CELL),c1=Math.floor((x+rad)/CELL),r0=Math.floor((z-rad)/CELL),r1=Math.floor((z+rad)/CELL);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)if(this.solid(c,r))return true;return false;
  }
  /* déplace un disque en glissant le long des murs */
  move(p,dx,dz,rad){
    if(!this.blocked(p[0]+dx,p[1],rad))p[0]+=dx;else if(Math.abs(dx)>0.001){const h=dx*.5;if(!this.blocked(p[0]+h,p[1],rad))p[0]+=h;}
    if(!this.blocked(p[0],p[1]+dz,rad))p[1]+=dz;else if(Math.abs(dz)>0.001){const h=dz*.5;if(!this.blocked(p[0],p[1]+h,rad))p[1]+=h;}
  }
  /* ligne de vue : les murs bas (muret, <1,5 m) ne gênent pas la vue */
  los(x0,z0,x1,z1,minH=1.6){
    const d=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(d/0.8));
    for(let i=1;i<n;i++){const t=i/n;if(this.hAt(x0+(x1-x0)*t,z0+(z1-z0)*t)>=minH)return false;}
    return true;
  }
  /* distances (en cases) jusqu'à la joueuse, pour que les lutins la poursuivent autour des maisons */
  flow(px,pz){
    const c0=Math.floor(px/CELL),r0=Math.floor(pz/CELL),key=r0*this.W+c0;if(key===this.lastFlowCell)return;this.lastFlowCell=key;
    const d=this.dist;d.fill(-1);if(c0<0||r0<0||c0>=this.W||r0>=this.H)return;
    const q=[key];d[key]=0;
    for(let i=0;i<q.length;i++){const k=q[i],c=k%this.W,r=(k/this.W)|0;
      for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=c+dc,b=r+dr;if(a<0||b<0||a>=this.W||b>=this.H)continue;const kk=b*this.W+a;if(d[kk]>=0||this.solid(a,b))continue;d[kk]=d[k]+1;q.push(kk);}}
  }
  /* meilleure case voisine (vers la joueuse) ; renvoie le centre monde */
  nextStep(x,z){
    const c=Math.floor(x/CELL),r=Math.floor(z/CELL),d=this.dist;let best=null,bd=d[r*this.W+c];if(bd<0)bd=9999;
    for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
      const a=c+dc,b=r+dr;if(a<0||b<0||a>=this.W||b>=this.H||this.solid(a,b))continue;
      if(dc&&dr&&(this.solid(c+dc,r)||this.solid(c,r+dr)))continue;
      const v=d[b*this.W+a];if(v>=0&&v<bd){bd=v;best=[(a+.5)*CELL,(b+.5)*CELL];}}
    return best;
  }
  /* ---------- géométrie statique ---------- */
  build(){
    const T=this.theme,B=new Builder(65536),GL=new Builder(2048),M=this.models,W=this.W,H=this.H;
    const lampD=(x,z)=>{let m=99;for(const l of this.lamps)m=Math.min(m,Math.hypot(l[0]-x,l[1]-z));return m;};
    // sol immense, puis cases (variations de blanc, chemin éclairé, glace)
    const R=400;B.quad([-R,-0.05,-R],[-R,-0.05,R],[R,-0.05,R],[R,-0.05,-R],T.snow.map(v=>v*.97),[0,-5,0]);
    for(let r=0;r<H;r++)for(let c=0;c<W;c++){
      const ch=this.g[r][c];if(ch==='#'||ch==='h')continue;
      const x=c*CELL,z=r*CELL,j=0.94+0.06*hash(c,r,1);
      let col=T.snow.map(v=>v*j);
      if(ch==='+'){col=T.path.map(v=>v*(0.92+0.08*hash(c,r,2)));}
      else if(ch==='~'){const s=hash(c,r,3);col=[.55+.1*s,.78+.08*s,.93].map(v=>v*(this.def.theme==='fort'?1:.95));}
      const ld=lampD(x+1,z+1);if(ld<5.5){const k=(1-ld/5.5)*.55;col=[col[0]+(1-col[0])*k*.4+.18*k,col[1]+.10*k,col[2]-.2*k];}
      B.quad([x,0,z],[x,0,z+CELL],[x+CELL,0,z+CELL],[x+CELL,0,z],col.map(v=>Math.min(1,Math.max(0,v))),[x+1,-3,z+1]);
    }
    // bosses de neige décoratives sur les cases libres loin du chemin
    for(let r=1;r<H-1;r++)for(let c=1;c<W-1;c++){
      if(this.g[r][c]!=='.')continue;const h=hash(c,r,4);if(h>0.07)continue;
      const x=(c+.2+.6*hash(c,r,5))*CELL,z=(r+.2+.6*hash(c,r,6))*CELL,s=.4+.35*hash(c,r,7);
      B.sphere(x,0,z,s,T.snow.map(v=>v*.99),3,6,.45);
    }
    // murs, murets, arbres, lampadaires, maisons
    const hv=(c,r,s)=>hash(c,r,s);
    const comp=new Set();
    for(let r=0;r<H;r++)for(let c=0;c<W;c++){
      const ch=this.g[r][c],x=c*CELL,z=r*CELL,cx=x+1,cz=z+1;
      if(ch==='#'){const t=.94+.1*hv(c,r,8),col=T.wall.map(v=>Math.min(1,v*t));
        B.box(cx,WALL_H['#']/2,cz,CELL,WALL_H['#'],CELL,col);
        if(this.def.theme==='fort'&&hv(c,r,9)<.35)B.cone(cx,WALL_H['#'],cz,.55,1.4+hv(c,r,10),[.85,.95,1],5);
        else if(this.def.theme!=='fort'&&hv(c,r,9)<.6)B.sphere(cx,WALL_H['#']-.1,cz,1.05,T.snow,3,6,.5);}
      else if(ch==='y'){B.box(cx,.45,cz,CELL*.92,.9,CELL*.92,T.low.map(v=>v*(.95+.05*hv(c,r,11))));B.sphere(cx,.85,cz,1,T.low,3,7,.3);}
      else if(ch==='T'){
        // seuls les sapins proches d'un passage reçoivent le vrai modèle ; plus loin, de simples cônes
        let near=99;for(let dr=-3;dr<=3&&near>1;dr++)for(let dc=-3;dc<=3;dc++){const a=c+dc,b=r+dr;if(a<0||b<0||a>=W||b>=H)continue;const k=this.g[b][a];if(k!=='T'&&k!=='#'&&k!=='h')near=Math.min(near,Math.max(Math.abs(dc),Math.abs(dr)));}
        const s=.78+.3*hv(c,r,12),jx=(hv(c,r,13)-.5)*.5,jz=(hv(c,r,14)-.5)*.5;
        if(near<=1)B.append(M.sapin.data,M.sapin.count,trsMat(Q.axis([0,1,0],hv(c,r,15)*6.28),[cx+jx,0,cz+jz],s),[1,1,1]);
        else if(near<=3){const g=.9+.2*hv(c,r,16);B.cone(cx+jx,0,cz+jz,1.5*s,6.2*s,[.10*g,.30*g,.20*g],6);B.cone(cx+jx,2.4*s,cz+jz,1.15*s,4.6*s,[.14*g,.38*g,.25*g],6);}
      }
      else if(ch==='f'){B.append(M.lampadaire.data,M.lampadaire.count,trsMat(QI,[cx,0,cz],1.0),[1,1,1]);if(M.lampadaire.glow)GL.append(M.lampadaire.glow.data,M.lampadaire.glow.count,trsMat(QI,[cx,0,cz],1.0),[1,1,1]);}
      else if(ch==='h'&&!comp.has(r*W+c)){
        const q=[[c,r]];comp.add(r*W+c);let c0=c,c1=c,r0=r,r1=r;
        for(let i=0;i<q.length;i++){const [a,b]=q[i];c0=Math.min(c0,a);c1=Math.max(c1,a);r0=Math.min(r0,b);r1=Math.max(r1,b);
          for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){const aa=a+dc,bb=b+dr;if(aa<0||bb<0||aa>=W||bb>=H||this.g[bb][aa]!=='h'||comp.has(bb*W+aa))continue;comp.add(bb*W+aa);q.push([aa,bb]);}}
        const name=['maison-a','maison-b','maison-c'][(this.houses.length+(this.def.id||0))%3],m=M[name],bd=m.bounds;
        const bw=(c1-c0+1)*CELL-.2,bdp=(r1-r0+1)*CELL-.2,sx=bw/(bd.max[0]-bd.min[0]),sz=bdp/(bd.max[2]-bd.min[2]),sy=(sx+sz)/2*.92;
        let south=false;for(let k=1;k<=5;k++){const rr=r1+k;if(rr<H&&this.g[rr].slice(c0,c1+1).some(x=>x==='+'))south=true;}
        const rot=south?0:Math.PI,mx=((c0+c1+1)/2)*CELL,mz=((r0+r1+1)/2)*CELL;
        const Mx=trsMat(Q.axis([0,1,0],rot),[mx,0,mz],[sx,sy,sz]);
        B.append(m.data,m.count,Mx,[1,1,1]);if(m.glow)GL.append(m.glow.data,m.glow.count,Mx,[1,1,1]);
        this.houses.push({c0,c1,r0,r1,h:bd.max[1]*sy,x:mx,z:mz});
      }
    }
    this.mesh=new Mesh(B);this.glow=GL.n?new Mesh(GL):null;
    // cascade gelée (translucide, dessinée à part) : colonnes bleutées + glaçons
    const A=new Builder(512);
    for(const [c,r] of this.cascade){const x=c*CELL,z=r*CELL;
      for(let k=0;k<5;k++){const xx=x+.2+k*.4,h=3.5;A.box(xx,h/2,z+1+(k%2)*.1,.34,h,.5,[.62+.06*k%3,.86,1]);}
      for(let k=0;k<4;k++)A.cone(x+.3+k*.5,3.2,z+1,.14,-.9,[.9,.97,1],4);
    }
    this.alpha=A.n?new Mesh(A):null;
  }
  free(){for(const m of [this.mesh,this.glow,this.alpha])if(m&&m.buf)gl.deleteBuffer(m.buf);}
}
