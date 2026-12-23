'use strict';
/* La Tournée - moteur : maths, WebGL maison, constructeur de géométrie (dérivé de Ciel Libre). */
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mulS=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]);
const norm=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
const lerp=(a,b,t)=>a+(b-a)*t;
const lerp3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const Q={
  axis(ax,ang){const s=Math.sin(ang/2);return [ax[0]*s,ax[1]*s,ax[2]*s,Math.cos(ang/2)];},
  mul(a,b){const [ax,ay,az,aw]=a,[bx,by,bz,bw]=b;return [
    ax*bw+aw*bx+ay*bz-az*by, ay*bw+aw*by+az*bx-ax*bz,
    az*bw+aw*bz+ax*by-ay*bx, aw*bw-ax*bx-ay*by-az*bz];},
  rot(q,v){const [qx,qy,qz,qw]=q,[x,y,z]=v;
    const ix=qw*x+qy*z-qz*y, iy=qw*y+qz*x-qx*z, iz=qw*z+qx*y-qy*x, iw=-qx*x-qy*y-qz*z;
    return [ix*qw+iw*-qx+iy*-qz-iz*-qy, iy*qw+iw*-qy+iz*-qx-ix*-qz, iz*qw+iw*-qz+ix*-qy-iy*-qx];},
  norm(q){const l=Math.hypot(q[0],q[1],q[2],q[3])||1;return [q[0]/l,q[1]/l,q[2]/l,q[3]/l];}
};
const QI=[0,0,0,1];
/* matrice modèle avec échelle (nombre ou [sx,sy,sz]) : colonnes = axes tournés et mis à l'échelle */
function trsMat(q,p,s=1){
  const sx=s.length?s[0]:s,sy=s.length?s[1]:s,sz=s.length?s[2]:s;
  const r=Q.rot(q,[sx,0,0]),u=Q.rot(q,[0,sy,0]),f=Q.rot(q,[0,0,sz]);
  return new Float32Array([r[0],r[1],r[2],0,u[0],u[1],u[2],0,f[0],f[1],f[2],0,p[0],p[1],p[2],1]);
}
function perspective(fovy,aspect,near,far){
  const f=1/Math.tan(fovy/2),m=new Float32Array(16);
  m[0]=f/aspect;m[5]=f;m[10]=(far+near)/(near-far);m[11]=-1;m[14]=2*far*near/(near-far);return m;
}
function viewMat(eye,r,u,f){
  const b=mulS(f,-1);
  return new Float32Array([r[0],u[0],b[0],0, r[1],u[1],b[1],0, r[2],u[2],b[2],0, -dot(r,eye),-dot(u,eye),-dot(b,eye),1]);
}
function mat4mul(a,b){
  const o=new Float32Array(16);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s;}
  return o;
}
const IDENT=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash2(i,j){
  let h=Math.imul(i|0,374761393)+Math.imul(j|0,668265263)|0;
  h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;
  return (h>>>0)/4294967296;
}
function vnoise(x,z){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);
  const a=hash2(ix,iz),b=hash2(ix+1,iz),c=hash2(ix,iz+1),d=hash2(ix+1,iz+1);
  return a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz;
}

/* ---------- WebGL ---------- */
const glc=document.getElementById('gl');
const gl=glc.getContext('webgl',{antialias:true,alpha:false})||glc.getContext('experimental-webgl');
if(!gl){document.getElementById('nogl').classList.remove('hidden');throw new Error('WebGL indisponible');}
function compile(vs,fs){
  const mk=(t,s)=>{const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh;};
  const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,vs));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;u[nm]=gl.getUniformLocation(p,nm);}
  return {p,u};
}
const P_MAIN=compile(`
attribute vec3 aPos;attribute vec3 aNrm;attribute vec3 aCol;
uniform mat4 uVP;uniform mat4 uM;
varying vec3 vCol;varying vec3 vN;varying vec3 vW;
void main(){vec4 w=uM*vec4(aPos,1.0);vW=w.xyz;vN=(uM*vec4(aNrm,0.0)).xyz;vCol=aCol;gl_Position=uVP*w;}`,
`precision highp float;
varying vec3 vCol;varying vec3 vN;varying vec3 vW;
uniform vec3 uSun;uniform vec3 uSunCol;uniform vec3 uAmbLo;uniform vec3 uAmbHi;uniform vec3 uCam;uniform vec3 uFog;uniform vec3 uTint;
uniform float uFogNear;uniform float uFogFar;uniform float uEmit;uniform float uAlpha;
void main(){
  vec3 n=normalize(vN);vec3 base=vCol*uTint;
  float d=max(dot(n,uSun),0.0);
  vec3 amb=mix(uAmbLo,uAmbHi,n.y*0.5+0.5);
  vec3 c=mix(base*(amb+uSunCol*d),base,uEmit);
  float f=smoothstep(uFogNear,uFogFar,length(vW-uCam));
  c=mix(c,uFog,f*(1.0-uEmit*0.6));
  gl_FragColor=vec4(c,uAlpha);
}`);
const P_SKY=compile(`
attribute vec2 aP;varying vec2 vUV;
void main(){vUV=aP;gl_Position=vec4(aP,0.999,1.0);}`,
`precision highp float;varying vec2 vUV;
uniform vec3 uF;uniform vec3 uR;uniform vec3 uU;uniform vec3 uMoon;uniform vec3 uFog;uniform vec3 uZen;uniform vec2 uTan;
uniform float uStar;uniform float uAur;uniform float uTime;
void main(){
  vec3 d=normalize(uF+vUV.x*uTan.x*uR+vUV.y*uTan.y*uU);
  vec3 c=mix(uFog,uZen,pow(clamp(d.y,0.0,1.0),0.5));
  if(d.y<0.0)c=uFog*mix(1.0,0.85,clamp(-d.y*4.0,0.0,1.0));
  float s=max(dot(d,uMoon),0.0);
  c+=vec3(0.95,0.97,1.0)*(pow(s,2500.0)*2.2+pow(s,60.0)*0.25+pow(s,8.0)*0.05);
  vec3 p=d*210.0, ip=floor(p);
  float r=fract(sin(dot(ip,vec3(12.9898,78.233,37.719)))*43758.5453);
  float tw=0.6+0.4*sin(uTime*3.0+r*40.0);
  float st=step(0.9968,r)*smoothstep(0.42,0.05,length(fract(p)-0.5))*tw*smoothstep(0.0,0.25,d.y);
  c+=vec3(1.0,0.97,0.9)*st*uStar;
  float az=atan(d.x,-d.z);
  float band=smoothstep(0.12,0.28,d.y)*smoothstep(0.62,0.35,d.y);
  float w=0.5+0.5*sin(az*5.0+uTime*0.35+sin(az*2.3+uTime*0.2)*2.0);
  float a=band*pow(w,2.0)*smoothstep(1.6,0.2,abs(az));
  vec3 ac=mix(vec3(0.15,0.95,0.55),vec3(0.55,0.25,0.9),smoothstep(0.25,0.55,d.y));
  c+=ac*a*0.45*uAur;
  gl_FragColor=vec4(c,1.0);
}`);
const skyBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,skyBuf);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
const A_POS=gl.getAttribLocation(P_MAIN.p,'aPos'),A_NRM=gl.getAttribLocation(P_MAIN.p,'aNrm'),A_COL=gl.getAttribLocation(P_MAIN.p,'aCol');
const A_SKY=gl.getAttribLocation(P_SKY.p,'aP');

/* ---------- Constructeur de géométrie ---------- */
class Builder{
  constructor(cap=4096){this.a=new Float32Array(cap*9);this.n=0;}
  ensure(k){while((this.n+k)*9>this.a.length){const b=new Float32Array(this.a.length*2);b.set(this.a);this.a=b;}}
  grow(){this.ensure(3);}
  tri(p0,p1,p2,col,center,flipUp){
    let nr=norm(cross(sub(p1,p0),sub(p2,p0)));
    if(center){const c=mulS(add(add(p0,p1),p2),1/3);if(dot(nr,sub(c,center))<0)nr=mulS(nr,-1);}
    else if(flipUp&&nr[1]<0)nr=mulS(nr,-1);
    this.ensure(3);
    for(const p of [p0,p1,p2]){
      const o=this.n*9,a=this.a;
      a[o]=p[0];a[o+1]=p[1];a[o+2]=p[2];a[o+3]=nr[0];a[o+4]=nr[1];a[o+5]=nr[2];a[o+6]=col[0];a[o+7]=col[1];a[o+8]=col[2];
      this.n++;
    }
  }
  quad(a,b,c,d,col,center){this.tri(a,b,c,col,center);this.tri(a,c,d,col,center);}
  box(cx,cy,cz,w,h,d,col){
    const x=w/2,y=h/2,z=d/2,c=[cx,cy,cz];
    const P=(sx,sy,sz)=>[cx+sx*x,cy+sy*y,cz+sz*z];
    const v=[P(-1,-1,-1),P(1,-1,-1),P(1,1,-1),P(-1,1,-1),P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1)];
    const F=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
    for(const f of F)this.quad(v[f[0]],v[f[1]],v[f[2]],v[f[3]],col,c);
  }
  sphere(cx,cy,cz,r,col,lat=5,lon=8,sy=1){
    const c=[cx,cy,cz];
    const P=(i,j)=>{const t=Math.PI*i/lat,ph=2*Math.PI*j/lon;return [cx+r*Math.sin(t)*Math.cos(ph),cy+r*Math.cos(t)*sy,cz+r*Math.sin(t)*Math.sin(ph)];};
    for(let i=0;i<lat;i++)for(let j=0;j<lon;j++){
      const a=P(i,j),b=P(i+1,j),d=P(i,j+1),e=P(i+1,j+1);
      if(i>0)this.tri(a,b,d,col,c);if(i<lat-1)this.tri(b,e,d,col,c);
    }
  }
  /* cylindre vertical sans fond (faisceaux), r en bas et en haut */
  tube(cx,y0,cz,r,h,col,sides=8){
    const c=[cx,y0+h/2,cz];
    for(let k=0;k<sides;k++){
      const a1=k/sides*Math.PI*2,a2=(k+1)/sides*Math.PI*2;
      const A=[cx+Math.cos(a1)*r,y0,cz+Math.sin(a1)*r],B=[cx+Math.cos(a2)*r,y0,cz+Math.sin(a2)*r];
      const C=[B[0],y0+h,B[2]],D=[A[0],y0+h,A[2]];
      this.quad(A,B,C,D,col,c);
    }
  }
  /* anneau plat (tore) dans le plan XZ, centré en (cx,cy,cz) */
  ring(cx,cy,cz,R,r,col,seg=20,tseg=4,rot=0){
    for(let i=0;i<seg;i++){
      const a1=rot+i/seg*Math.PI*2,a2=rot+(i+1)/seg*Math.PI*2,am=(a1+a2)/2;
      const ctr=[cx+Math.cos(am)*R,cy,cz+Math.sin(am)*R];
      for(let j=0;j<tseg;j++){
        const b1=j/tseg*Math.PI*2,b2=(j+1)/tseg*Math.PI*2;
        const P=(a,b)=>[cx+Math.cos(a)*(R+r*Math.cos(b)),cy+r*Math.sin(b)*0.6,cz+Math.sin(a)*(R+r*Math.cos(b))];
        this.quad(P(a1,b1),P(a2,b1),P(a2,b2),P(a1,b2),col,ctr);
      }
    }
  }
  cone(x,y,z,r,h,col,sides=5,rot=0){
    const apex=[x,y+h,z],c=[x,y+h*0.3,z];
    for(let k=0;k<sides;k++){
      const a1=rot+k/sides*Math.PI*2,a2=rot+(k+1)/sides*Math.PI*2;
      this.tri([x+Math.cos(a1)*r,y,z+Math.sin(a1)*r],[x+Math.cos(a2)*r,y,z+Math.sin(a2)*r],apex,col,c);
    }
  }
  /* copie un modèle (Float32Array stride 9) transformé par M, couleur multipliée par tint */
  append(data,count,M,tint){
    this.ensure(count);
    const a=this.a;let o=this.n*9;
    const c0=[M[0],M[1],M[2]],c1=[M[4],M[5],M[6]],c2=[M[8],M[9],M[10]];
    const k0=cross(c1,c2),k1=cross(c2,c0),k2=cross(c0,c1);
    for(let i=0;i<count;i++,o+=9){
      const s=i*9,x=data[s],y=data[s+1],z=data[s+2],nx=data[s+3],ny=data[s+4],nz=data[s+5];
      a[o]=M[0]*x+M[4]*y+M[8]*z+M[12];a[o+1]=M[1]*x+M[5]*y+M[9]*z+M[13];a[o+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
      let X=k0[0]*nx+k1[0]*ny+k2[0]*nz,Y=k0[1]*nx+k1[1]*ny+k2[1]*nz,Z=k0[2]*nx+k1[2]*ny+k2[2]*nz;
      const l=Math.hypot(X,Y,Z)||1;a[o+3]=X/l;a[o+4]=Y/l;a[o+5]=Z/l;
      a[o+6]=data[s+6]*tint[0];a[o+7]=data[s+7]*tint[1];a[o+8]=data[s+8]*tint[2];
    }
    this.n+=count;
  }
}
class Mesh{
  constructor(b,dyn){this.buf=gl.createBuffer();this.dyn=!!dyn;this.set(b);}
  set(b){gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);gl.bufferData(gl.ARRAY_BUFFER,b.a.subarray(0,b.n*9),this.dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);this.count=b.n;}
}
function bindMesh(m){
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);
  gl.enableVertexAttribArray(A_POS);gl.vertexAttribPointer(A_POS,3,gl.FLOAT,false,36,0);
  gl.enableVertexAttribArray(A_NRM);gl.vertexAttribPointer(A_NRM,3,gl.FLOAT,false,36,12);
  gl.enableVertexAttribArray(A_COL);gl.vertexAttribPointer(A_COL,3,gl.FLOAT,false,36,24);
}
const drawStats={draws:0,tris:0};
function draw(m,M,tint=[1,1,1],emit=0,alpha=1){
  if(!m||!m.count)return;
  const u=P_MAIN.u;
  bindMesh(m);
  gl.uniformMatrix4fv(u.uM,false,M);gl.uniform3fv(u.uTint,tint);gl.uniform1f(u.uEmit,emit);gl.uniform1f(u.uAlpha,alpha);
  gl.drawArrays(gl.TRIANGLES,0,m.count);
  drawStats.draws++;drawStats.tris+=m.count/3;
}
/* lot dynamique : géométrie reconstruite à chaque image (faisceaux, anneaux, particules) */
class Batch{
  constructor(cap=2048){this.b=new Builder(cap);this.m=new Mesh(this.b,true);}
  clear(){this.b.n=0;}
  ball(p,r,col,lat=3,lon=5){this.b.sphere(p[0],p[1],p[2],r,col,lat,lon);}
  flush(emit,alpha){if(!this.b.n)return;this.m.set(this.b);draw(this.m,IDENT,[1,1,1],emit,alpha);}
}
function buildBall(){const b=new Builder(256);b.sphere(0,0,0,1,[1,1,1],4,6);return new Mesh(b);}
function buildCloud(){
  const b=new Builder(2048),W=[1,1,1];
  b.sphere(0,0,0,60,W,4,7,0.6);b.sphere(55,-8,10,45,W,4,7,0.6);b.sphere(-55,-10,-5,42,W,4,7,0.6);
  b.sphere(20,20,-15,38,W,4,7,0.7);b.sphere(-20,12,25,35,W,4,7,0.7);
  return new Mesh(b);
}
const M_BALL=buildBall(),M_CLOUD=buildCloud();

/* ---------- Chargement des modèles Blender (repli : boîtes) ---------- */
const MODEL_DIMS={ // largeur, hauteur, profondeur, couleur, bouche de cheminée
  'traineau':[1.6,2.3,3.3,[0.8,0.12,0.14],null],'renne':[0.7,2.2,2.0,[0.45,0.28,0.16],null],'rodolphe':[0.7,2.2,2.0,[0.5,0.28,0.16],null],
  'pere-noel':[1,1.5,0.9,[0.85,0.12,0.14],null],'maison-a':[7.6,7.2,6.6,[0.62,0.4,0.24],[1.6,7.04,1.2]],'maison-b':[6.1,9.3,6.6,[0.9,0.84,0.7],[-1.2,9.32,1.2]],
  'maison-c':[8.6,7.3,7.6,[0.42,0.52,0.68],[-2,6.75,1.4]],'immeuble':[10.4,20.3,10.4,[0.55,0.58,0.64],[2.5,20.25,2]],'eglise':[9,23.7,18,[0.78,0.74,0.68],[-2.5,10.78,9]],
  'sapin':[3.9,6.8,3.9,[0.12,0.38,0.24],null],'sapin-geant':[10,19.3,10,[0.12,0.38,0.24],null],'cadeau':[0.52,0.6,0.52,[0.9,0.9,0.95],null],'lampadaire':[0.5,4.6,0.5,[0.2,0.2,0.24],null]};
function placeholderModel(name){
  const d=MODEL_DIMS[name]||[1,1,1,[0.7,0.7,0.7],null],b=new Builder(64);
  b.box(0,d[1]/2,0,d[0],d[1],d[2],d[3]);
  const anchors={};
  if(d[4]){b.box(d[4][0],d[4][1]-0.5,d[4][2],1,1,1,[0.6,0.28,0.22]);anchors.cheminee=d[4];}
  if(name==='traineau'){anchors.siege=[0,1.1,0.55];anchors.attelage=[0,0.6,-1.6];anchors.lancer=[0,1.6,1];}
  if(name==='renne'||name==='rodolphe')anchors.harnais=[0,1.35,0];
  return {name,data:b.a.slice(0,b.n*9),count:b.n,glow:null,anchors,bounds:{min:[-d[0]/2,0,-d[2]/2],max:[d[0]/2,d[1],d[2]/2]},placeholder:true};
}
async function loadModels(onProgress){
  const names=['traineau','renne','rodolphe','pere-noel','pere-fouettard','maison-a','maison-b','maison-c','immeuble','eglise','sapin','sapin-geant','cadeau','lampadaire','montagne-a','montagne-b','montagne-c'];
  const out={};let done=0,fails=0;
  await Promise.all(names.map(async n=>{
    try{const r=await NM_MODELS.load([n]);out[n]=r[n];}
    catch(e){out[n]=placeholderModel(n);fails++;}
    done++;onProgress&&onProgress(done/names.length);
  }));
  out._fails=fails;return out;
}
