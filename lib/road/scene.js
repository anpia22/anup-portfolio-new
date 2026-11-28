// The 3D road: WebGL scene, scroll-driven camera and rider.
// Works directly on the DOM rendered by the page (sections, rail, odometer).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/addons/shaders/VerticalTiltShiftShader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAutoRickshaw, createBus } from './vehicles';
import { createPeople, walk } from './people';
import { createParkedBikes } from './bikes';
import { blockGeometry, createFacades, createStreetHouses } from './buildings';
import { createHoarding, readSkills } from './hoardings';
import { createRider } from './rider';

/**
 * @param {{ setLoad: (percent: number, message?: string) => void, ready: () => void }} ui
 * @returns {() => void} cleanup
 */
export function startRoad({ setLoad, ready }) {
const controller=new AbortController();
const {signal}=controller;
let raf=0;
const $=id=>document.getElementById(id);
const TEST=location.search.includes('test');
const sections=[...document.querySelectorAll('main section')];
const rail=$('rail');
rail.addEventListener('click',e=>{const b=e.target.closest('button');if(b)sections[+b.dataset.go].scrollIntoView();},{signal});

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let activeIdx=-1;
let smoothY=0;
function scrollState(){
  const y=smoothY+1;
  let i=0;
  for(let k=0;k<sections.length;k++) if(sections[k].offsetTop<=y) i=k;
  const s=sections[i], next=sections[i+1];
  const t=next?(y-s.offsetTop)/(next.offsetTop-s.offsetTop):0;
  return {i,t:Math.min(1,Math.max(0,t))};
}
function markActive(i){
  if(i===activeIdx)return;
  activeIdx=i;
  sections.forEach((s,k)=>s.classList.toggle('on',k===i));
  rail.querySelectorAll('button').forEach((b,k)=>b.classList.toggle('on',k===i));
}
markActive(0);

const canvas=$('scene');
let renderer=null;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(e){renderer=null;}
if(!renderer){
  canvas.style.display='none';$('fallback').style.display='grid';
  addEventListener('scroll',()=>{smoothY=scrollY;const q=scrollState();markActive(q.t<.18||!sections[q.i+1]?q.i:q.t>.9?q.i+1:-1);},{passive:true,signal});
  ready();
  return ()=>controller.abort();
}

  document.body.classList.add('road-live');
  setLoad(45,'Laying the road');
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const lowEnd=innerWidth<700||(navigator.hardwareConcurrency||8)<=4;
  renderer.setPixelRatio(Math.min(devicePixelRatio,lowEnd?1.5:2));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.0;
  renderer.shadowMap.enabled=!lowEnd||TEST;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(30,1,0.3,1400);

  // ---------- light and sky ----------
  const sunDir=V(-0.3,0.14,-1).normalize();
  const HORIZON=new THREE.Color('#E8C4A8'), TOP=new THREE.Color('#4A74AE'), SUNC=new THREE.Color('#FFD39A');
  scene.fog=new THREE.Fog(HORIZON.clone(),120,420);
  scene.add(new THREE.HemisphereLight('#B7CCF0','#7D6650',.55));
  const sun=new THREE.DirectionalLight('#FFC58A',3.6);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0003;sun.shadow.normalBias=.02;
  Object.assign(sun.shadow.camera,{left:-50,right:50,top:50,bottom:-50,near:1,far:240});
  scene.add(sun);scene.add(sun.target);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(900,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{top:{value:TOP},hor:{value:HORIZON},sunC:{value:SUNC},sunDir:{value:sunDir}},
    vertexShader:`varying vec3 vDir;void main(){vDir=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 top,hor,sunC,sunDir;varying vec3 vDir;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+17.;a*=.5;}return v;}
      void main(){vec3 d=normalize(vDir);float h=d.y;
        vec3 c=mix(hor,top,smoothstep(0.0,0.45,h));c=mix(c,hor*0.8,smoothstep(0.0,-0.2,h));
        float s=max(dot(d,sunDir),0.0);
        vec2 p=d.xz/(max(h,0.0)+0.16)*vec2(1.1,1.7);
        float cover=smoothstep(0.48,0.78,fbm(p+fbm(p*1.7)*0.6))*smoothstep(0.015,0.14,h);
        vec3 cloud=mix(vec3(0.62,0.56,0.62),vec3(1.05,0.88,0.74),smoothstep(0.45,0.85,fbm(p*2.3+5.)))+sunC*pow(s,8.)*0.5;
        c=mix(c,cloud,cover*0.85);
        c+=sunC*(pow(s,900.0)*6.0*(1.-cover*0.7)+pow(s,40.0)*0.4+pow(s,6.0)*0.16);
        gl_FragColor=vec4(c,1.0);}`
  }));
  sky.renderOrder=-1;scene.add(sky);
  {const pmrem=new THREE.PMREMGenerator(renderer),skyScene=new THREE.Scene();skyScene.add(sky.clone());
   scene.environment=pmrem.fromScene(skyScene,.02,1,1000).texture;pmrem.dispose();}

  // ---------- helpers ----------
  const mats={};
  const mat=(c,o={})=>{const k=c+JSON.stringify(o);return mats[k]||(mats[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.8,envMapIntensity:.55},o)));};
  function box(w,h,d,m,x,y,z,parent,o={}){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof m==='string'?mat(m):m);
    mesh.position.set(x,y+h/2,z);mesh.castShadow=o.cast!==false;mesh.receiveShadow=true;(parent||scene).add(mesh);return mesh;
  }
  function cyl(r,h,m,x,y,z,parent,o={}){
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(o.top??r,r,h,o.seg||20),typeof m==='string'?mat(m):m);
    mesh.position.set(x,y+h/2,z);mesh.castShadow=o.cast!==false;mesh.receiveShadow=true;(parent||scene).add(mesh);return mesh;
  }
  // capsule between two points
  const UP=V(0,1,0);
  function limb(a,b,r,m,parent){
    const d=V(...b).sub(V(...a)), len=d.length();
    const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(.01,len-r*0.6),6,14),m);
    mesh.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    mesh.quaternion.setFromUnitVectors(UP,d.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function sphere(r,m,x,y,z,parent,sx=1,sy=1,sz=1){
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,236,170,1)');r.addColorStop(.35,'rgba(255,200,110,.45)');r.addColorStop(1,'rgba(255,180,90,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  function glow(x,y,z,s,parent,col){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:col||'#fff',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sp.position.set(x,y,z);sp.scale.set(s,s,1);(parent||scene).add(sp);return sp;}

  // square canvas texture; paint(ctx,size) draws it
  function canvasTex(size,paint){
    const c=document.createElement('canvas');c.width=c.height=size;paint(c.getContext('2d'),size);
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
  }
  function speckle(g,size,count,colours,max){
    for(let i=0;i<count;i++){g.fillStyle=colours[i%colours.length];const s=.5+Math.random()*max;g.fillRect(Math.random()*size,Math.random()*size,s,s);}
  }

  const facades=createFacades();
  // repeat a box face texture every `cell` metres
  function scaleUV(geo,w,h,d,cell){
    const uv=geo.attributes.uv;
    for(let f=0;f<6;f++){const across=(f<2)?d:w, up=(f===2||f===3)?d:h;for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*across/cell,uv.getY(i)*up/cell);}}
    uv.needsUpdate=true;
  }

  // ---------- the winding road ----------
  const ctrl=[[0,40],[0,-15],[6,-55],[28,-88],[44,-128],[38,-172],[12,-205],[-14,-238],[-16,-282],[2,-318],[26,-350],[34,-392],[26,-432]];
  const curve=new THREE.CatmullRomCurve3(ctrl.map(([x,z])=>V(x,0,z)),false,'centripetal');
  const L=curve.getLength();
  const RIVER_Z=-150, RIVER_HALF=9;
  function frameAt(u){
    u=Math.min(1,Math.max(0,u));
    const p=curve.getPointAt(u),T=curve.getTangentAt(u);T.y=0;T.normalize();
    return {p,T,R:V(-T.z,0,T.x),yaw:Math.atan2(-T.x,-T.z)};
  }
  function place(u,lat,along=0){
    const f=frameAt(u), g=new THREE.Group();
    g.position.copy(f.p).addScaledVector(f.R,lat).addScaledVector(f.T,along);g.rotation.y=f.yaw;scene.add(g);return g;
  }
  const inRiver=z=>z<RIVER_Z+RIVER_HALF+3&&z>RIVER_Z-RIVER_HALF-3;
  // reserved stretches where no houses or trees go: [u0,u1,side] side -1 left, 1 right, 0 both
  const reserved=[];
  const reserve=(u,meters,side)=>reserved.push([u-meters/L,u+meters/L,side]);
  const isFree=(u,side)=>!reserved.some(([a,b,s])=>u>a&&u<b&&(s===0||s===side));

  // ribbon along the curve between two lateral offsets
  function ribbon(l0,l1,y,m,n=900){
    const pos=[],idx=[],uv=[];
    for(let i=0;i<=n;i++){const u=i/n,f=frameAt(u);
      const a=f.p.clone().addScaledVector(f.R,l0),b=f.p.clone().addScaledVector(f.R,l1);
      pos.push(a.x,y,a.z,b.x,y,b.z);uv.push(0,u*L/4,1,u*L/4);
      if(i<n){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh);return mesh;
  }
  // asphalt: grain, darker tyre tracks, a few patches
  const asphalt=canvasTex(512,(g,s)=>{g.fillStyle='#45434A';g.fillRect(0,0,s,s);
    speckle(g,s,16000,['rgba(255,255,255,.10)','rgba(0,0,0,.22)','rgba(170,155,140,.14)'],2);
    [.13,.37,.63,.87].forEach(x=>{const gr=g.createLinearGradient((x-.08)*s,0,(x+.08)*s,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,'rgba(0,0,0,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect((x-.08)*s,0,.16*s,s);});
    for(let i=0;i<5;i++){g.fillStyle='rgba(20,18,20,.18)';g.fillRect(Math.random()*s,Math.random()*s,30+Math.random()*70,20+Math.random()*50);}});
  const paving=canvasTex(256,(g,s)=>{g.fillStyle='#8E7C6E';g.fillRect(0,0,s,s);
    for(let r=0;r<8;r++)for(let k=0;k<5;k++){g.fillStyle=['#B49C8A','#A98F7E','#BCA593','#A2897A'][(r*3+k)%4];g.fillRect(k*64-(r%2)*32+2,r*32+2,60,28);}
    speckle(g,s,2000,['rgba(0,0,0,.12)','rgba(255,255,255,.12)'],2);});
  const paveMat=new THREE.MeshStandardMaterial({map:paving,bumpMap:paving,bumpScale:.6,roughness:.92,envMapIntensity:.4});
  ribbon(-3.2,3.2,.03,new THREE.MeshStandardMaterial({map:asphalt,bumpMap:asphalt,bumpScale:.4,roughness:.82,envMapIntensity:.5}));
  ribbon(-5.6,-3.2,.12,paveMat);
  ribbon(3.2,5.6,.12,paveMat);
  ribbon(-3.4,-3.2,.16,mat('#C9C2B6'));ribbon(3.2,3.4,.16,mat('#C9C2B6'));
  ribbon(-3.0,-2.86,.045,mat('#E9E4D8',{roughness:.7}));
  ribbon(2.86,3.0,.045,mat('#E9E4D8',{roughness:.7}));
  {const n=Math.floor(L/4.5), dash=new THREE.InstancedMesh(new THREE.BoxGeometry(.2,.02,2),mat('#F5F2EA'),n),o=new THREE.Object3D();
   for(let i=0;i<n;i++){const f=frameAt(i/n);o.position.set(f.p.x,.05,f.p.z);o.rotation.set(0,f.yaw,0);o.updateMatrix();dash.setMatrixAt(i,o.matrix);}scene.add(dash);}

  // ground on both banks, river between
  const groundTex=canvasTex(512,(g,s)=>{g.fillStyle='#A98E72';g.fillRect(0,0,s,s);
    for(let i=0;i<110;i++){const x=Math.random()*s,y=Math.random()*s,r=14+Math.random()*50,gr=g.createRadialGradient(x,y,0,x,y,r);const col=i%3?'104,116,66':'122,94,70';gr.addColorStop(0,'rgba('+col+',.45)');gr.addColorStop(1,'rgba('+col+',0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
    speckle(g,s,16000,['rgba(70,52,36,.28)','rgba(105,124,62,.28)','rgba(235,215,190,.2)'],2.5);});
  groundTex.repeat.set(110,55);
  const groundMat=new THREE.MeshStandardMaterial({map:groundTex,bumpMap:groundTex,bumpScale:.5,roughness:1,envMapIntensity:.35});
  box(1400,2,700,groundMat,0,-2,RIVER_Z+RIVER_HALF+350,null,{cast:false});
  box(1400,2,700,groundMat,0,-2,RIVER_Z-RIVER_HALF-350,null,{cast:false});
  box(1400,1,RIVER_HALF*2,'#7A6455',0,-3.2,RIVER_Z,null,{cast:false});
  [RIVER_Z+RIVER_HALF,RIVER_Z-RIVER_HALF].forEach(z=>box(1400,.5,.8,'#C9A58E',0,-.3,z,null,{cast:false}));
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1400,RIVER_HALF*2),new THREE.ShaderMaterial({
    uniforms:{t:{value:0},deep:{value:new THREE.Color('#2C5C6E')},hor:{value:HORIZON},sunC:{value:SUNC},sunDir:{value:sunDir},fogNear:{value:120},fogFar:{value:420}},
    vertexShader:`varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`uniform float t,fogNear,fogFar;uniform vec3 deep,hor,sunC,sunDir;varying vec3 wp;void main(){vec2 p=wp.xz*0.22;float n=sin(p.x*3.1+t*0.9)*sin(p.y*2.3-t*1.2)+0.6*sin((p.x+p.y)*4.7+t*0.7)+0.3*sin(p.y*9.0-t*2.0);vec3 N=normalize(vec3(n*0.06,1.0,n*0.05));vec3 V=normalize(cameraPosition-wp);vec3 R=reflect(-V,N);float fres=pow(1.0-max(dot(V,N),0.0),3.0);vec3 c=mix(deep,hor,0.22+fres*0.6);float s=max(dot(R,sunDir),0.0);c+=sunC*(pow(s,180.0)*2.4+pow(s,20.0)*0.25);float f=smoothstep(fogNear,fogFar,length(cameraPosition-wp));gl_FragColor=vec4(mix(c,hor,f),1.0);}`
  }));
  water.rotation.x=-Math.PI/2;water.position.set(0,-1.1,RIVER_Z);scene.add(water);
  // bridge where the road crosses the river
  let uBridge=0;{let best=1e9;for(let i=0;i<=1000;i++){const z=curve.getPointAt(i/1000).z,d=Math.abs(z-RIVER_Z);if(d<best){best=d;uBridge=i/1000;}}}
  reserve(uBridge,22,0);
  {const g=place(uBridge,0);const stone=mat('#D4A68C'),dark=mat('#B98B72');
   box(8.4,.7,30,stone,0,-.68,0,g);
   [-4,4].forEach(x=>{box(.5,1,30,stone,x,0,0,g);for(let z=-14;z<=14;z+=3.5)box(.7,1.25,.7,dark,x,0,z,g);});
   [-7,0,7].forEach(z=>box(7,2.2,1.6,dark,0,-2.9,z,g));
   [-4,4].forEach(x=>[-12,12].forEach(z=>{cyl(.12,3.4,'#2A2624',x,0,z,g);glow(x,3.4,z,2.2,g);}));
  }

  // far hills with uneven ridges (clouds are painted into the sky)
  const hillGeo=new THREE.SphereGeometry(1,64,32);
  {const p=hillGeo.attributes.position,v=V(0,0,0);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=1+.12*Math.sin(v.x*7+v.z*3)*Math.sin(v.z*9-v.y*4)+.06*Math.sin(v.x*19+v.y*13)*Math.sin(v.z*17);v.multiplyScalar(n);p.setXYZ(i,v.x,v.y,v.z);}
   hillGeo.computeVertexNormals();}
  for(let i=0;i<14;i++){const m=new THREE.Mesh(hillGeo,mat(i%2?'#7F7A5C':'#8C7C62',{roughness:1}));m.scale.set(60+(i%3)*20,16+(i*7)%14,50);m.position.set((i%2?1:-1)*(150+(i*37)%60),-4,40-i*40);m.rotation.y=i;scene.add(m);}
  const clouds=[];

  setLoad(60,'Building the stops');

  // ---------- landmarks, placed in the road's own frame (local -z = forward, +x = right) ----------
  const U=m=>m/L;
  const stopU=[U(30),U(78),U(120),U(170),U(250),U(300),U(352),1];
  // 0. Pune-style fort gate across the road
  const gate=place(stopU[0],0);reserve(stopU[0],16,0);
  {const stoneTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#C98F5E';g.fillRect(0,0,256,256);
     for(let r=0;r<8;r++)for(let k=0;k<5;k++){const x=k*64-(r%2)*32,y=r*32,v=(r*7+k*13)%5;g.fillStyle=['#C78B59','#CF9764','#C2854F','#D29C6A','#BF824F'][v];g.fillRect(x+2,y+2,60,28);}
     g.fillStyle='rgba(80,45,20,.35)';for(let r=0;r<=8;r++)g.fillRect(0,r*32,256,2);
     const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})();
   const stoneAt=(rx,ry)=>{const t=stoneTex.clone();t.repeat.set(rx,ry);t.needsUpdate=true;return new THREE.MeshStandardMaterial({map:t,roughness:.9});};
   const stone=stoneAt(1,1),dark=mat('#9C6A43');
   [-6.4,6.4].forEach(x=>{cyl(2.3,8,stoneAt(4,2),x,0,0,gate,{seg:8});cyl(2.65,.6,dark,x,8,0,gate,{seg:8});for(let k=0;k<8;k++){const a=k/8*Math.PI*2;box(.6,.8,.6,stone,x+Math.cos(a)*2.3,8.6,Math.sin(a)*2.3,gate);}});
   // gateway: two piers and an arched top, so the road passes through
   const pierM=stoneAt(.5,2.5);[-3.75,3.75].forEach(x=>box(.9,9,2.6,pierM,x,0,0,gate));
   const top=new THREE.Shape();top.moveTo(-3.3,4.9);top.absarc(0,4.9,3.3,Math.PI,0,true);top.lineTo(3.3,9);top.lineTo(-3.3,9);top.lineTo(-3.3,4.9);
   const tg=new THREE.ExtrudeGeometry(top,{depth:2.6,bevelEnabled:false,curveSegments:24});
   {const uv=tg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/4,uv.getY(i)/4);}
   const ag=new THREE.Mesh(tg,stone);ag.position.set(0,0,-1.3);ag.castShadow=ag.receiveShadow=true;gate.add(ag);
   box(7.6,.35,2.9,dark,0,9,0,gate);
   for(let k=0;k<7;k++)box(.6,.8,.6,stone,-3.2+k*1.07,9.35,1.0,gate);
   // fort walls with battlements and arrow slits
   [-1,1].forEach(sd=>{const x=sd*14;box(11,5.5,2.2,stoneAt(3,1.5),x,0,0,gate);box(11.4,.3,2.6,dark,x,5.5,0,gate);
     for(let k=0;k<9;k++)box(.7,.9,.5,stone,x-4.8+k*1.2,5.8,.9,gate);
     for(let k=0;k<4;k++)box(.18,1.1,.1,'#3A2A1E',x-3.6+k*2.4,2.4,1.12,gate);});
     glow(0,7.6,1.5,3.4,gate);
  }
  // 1. hoardings printed with the skills: a low pair, and a tall pair further on
  reserve(stopU[1]+U(6),20,0);
  const skills=readSkills();
  const hoardings=[[-9.5,2,.34,{width:7.2,height:3.6,bottom:3}],[9.5,2,-.34,{width:7.2,height:3.6,bottom:3}],[-11,15,.22,{width:8,height:4,bottom:8}],[11,15,-.22,{width:8,height:4,bottom:8}]]
    .slice(0,skills.length).map(([x,along,ry,size],i)=>{
      const g=place(stopU[1],x,along);g.rotation.y+=ry; // local +z is back down the road, toward the rider
      const h=createHoarding(skills[i],i,skills.length,size);g.add(h.group);return h.print;
    });
  // 2. solar farm, left
  const solar=place(stopU[2],-16);reserve(stopU[2],16,-1);
  {box(16,.06,14,'#CDB59B',0,0,0,solar,{cast:false});
   const panel=new THREE.MeshStandardMaterial({color:'#2B4378',roughness:.3,metalness:.45}),frame=mat('#C9CED6',{metalness:.6,roughness:.4});
   for(let r=0;r<4;r++)for(let c=0;c<4;c++){const x=-5.4+c*3.6,z=-4.8+r*3.2;
     const p=new THREE.Group();p.position.set(x,1.2,z);p.rotation.x=-.45;solar.add(p);
     box(3.2,.08,2,frame,0,-.04,0,p);box(3.05,.06,1.85,panel,0,.02,0,p);
     box(.12,1.2,.12,'#555',x,0,z+.4,solar);}
   box(3,2.4,2.4,'#F1ECE4',6.5,0,6,solar);box(3.3,.2,2.7,'#5A5A5A',6.5,2.4,6,solar);}
  // 3. office block, right: glass with mullions, lit floors
  const office=place(stopU[3],15);reserve(stopU[3],14,1);
  const officeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#9DB6DA';g.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const lit=(x+y*3)%4===0;g.fillStyle=lit?'#FFE2A0':(y%2?'#7F9CC6':'#8EAAD2');g.fillRect(x*64+4,y*64+8,56,48);}g.fillStyle='#E9EEF5';for(let y=0;y<4;y++)g.fillRect(0,y*64,256,8);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})();
  const officeMat=new THREE.MeshStandardMaterial({map:officeTex,roughness:.25,metalness:.3,emissive:'#FFD27A',emissiveMap:officeTex,emissiveIntensity:.15});
  {const gg=new THREE.BoxGeometry(9,18,9);scaleUV(gg,9,18,9,4);const m=new THREE.Mesh(gg,officeMat);m.position.y=9;m.castShadow=m.receiveShadow=true;office.add(m);
   box(9.6,.5,9.6,'#E9EEF5',0,18,0,office);box(3,1.2,3,'#C8CDD4',1.5,18.5,1,office);box(4,3,.3,'#E9EEF5',0,0,-4.65,office);}
  // 4. land plots, left
  const plots=place(stopU[4],-14);reserve(stopU[4],16,-1);
  [[-4,-4],[4,-4],[-4,4],[4,4]].forEach(([x,z],i)=>{
    box(7,.06,7,i%2?'#D6C49E':'#CDBB92',x,0,z,plots,{cast:false});
    for(let k=-3;k<=3;k+=1.5){box(.12,.9,.12,'#8A6A4E',x+k,0,z-3.4,plots);}
    box(7,.08,.08,'#8A6A4E',x,.75,z-3.4,plots);
    box(.12,1.8,.12,'#2A2624',x+2.6,0,z+2.6,plots);box(1.6,1,.1,i===1?'#FF6B5B':'#FFFFFF',x+2.6,1.4,z+2.6,plots);
  });
  // 5. Indian highway milestones, right
  const signMats=[0,1,2].map(()=>new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.7,emissive:'#C6F432',emissiveIntensity:0}));
  reserve(stopU[5],16,1);
  [-9,0,9].forEach((along,i)=>{const g=place(stopU[5],7.6,along);g.rotation.y+=-.4;g.scale.setScalar(1.5);
    box(1.1,1.2,.5,'#F5F2EA',0,0,0,g);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(.55,20,10,0,Math.PI*2,0,Math.PI/2),mat('#F2C230'));dome.scale.set(1,.8,.46);dome.position.y=1.2;dome.castShadow=true;g.add(dome);
    box(.14,2.6,.14,'#2A2624',1.4,0,0,g);box(2.2,1.1,.12,signMats[i],1.4,2.3,0,g);
  });
  // 6. speed tower, right
  const tower=place(stopU[6],13);reserve(stopU[6],12,1);
  {cyl(1.1,14,'#E06C5A',0,0,0,tower,{top:.75});for(let y=2;y<14;y+=3)cyl(1.15-(y/14)*.35,.25,'#F5F2EA',0,y,0,tower);
   cyl(2.2,.8,'#C6F432',0,14,0,tower);cyl(2.2,.2,'#2A2624',0,14.8,0,tower);cyl(.06,3,'#2A2624',0,15,0,tower);}
  const beacon=glow(0,18.2,0,3.2,tower,'#ffd27a');
  // 7. end of the road: plot with cones and the sign
  const endG=place(1,0,10);reserve(1,30,0);
  {box(18,.06,14,'#EED3BE',0,0,0,endG,{cast:false});
   box(.22,3,.22,'#2A2624',-3.4,0,4,endG);box(.22,3,.22,'#2A2624',3.4,0,4,endG);box(7.4,2,.2,'#FFD43B',0,2.5,4,endG);
   for(let i=0;i<6;i++){const x=-7.5+i*3;const c=cyl(.32,.8,'#FF7A3D',x,0,6.8,endG,{top:.05});c.add(new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.14,16),mat('#FFFFFF')));box(.7,.06,.7,'#2A2624',x,0,6.8,endG);}}

  // ---------- big blocky words beside the road ----------
  const GLYPH={A:['.###.','#...#','#####','#...#','#...#'],N:['#...#','##..#','#.#.#','#..##','#...#'],U:['#...#','#...#','#...#','#...#','.###.'],P:['####.','#...#','####.','#....','#....'],S:['.####','#....','.###.','....#','####.'],K:['#...#','#..#.','###..','#..#.','#...#'],I:['#####','..#..','..#..','..#..','#####'],L:['#....','#....','#....','#....','#####'],M:['#...#','##.##','#.#.#','#...#','#...#'],Y:['#...#','.#.#.','..#..','..#..','..#..'],W:['#...#','#...#','#.#.#','##.##','#...#'],O:['.###.','#...#','#...#','#...#','.###.'],R:['####.','#...#','####.','#..#.','#...#'],J:['..###','...#.','...#.','#..#.','.##..'],E:['#####','#....','####.','#....','#####'],T:['#####','..#..','..#..','..#..','..#..'],D:['####.','#...#','#...#','#...#','####.']};
  const wordMat=new THREE.MeshStandardMaterial({color:'#E0705E',roughness:.55,emissive:'#E0705E',emissiveIntensity:.06});
  function word(text,g,cell){
    const c=cell, cells=[];
    [...text].forEach((ch,li)=>{const gl=GLYPH[ch];if(!gl)return;gl.forEach((row,r)=>[...row].forEach((v,col)=>{if(v==='#')cells.push([li*6+col,4-r]);}));});
    const im=new THREE.InstancedMesh(new THREE.BoxGeometry(c*.94,c*.94,c*1.4),wordMat,cells.length),m4=new THREE.Matrix4();
    cells.forEach(([cx,cy],k)=>{m4.makeTranslation(cx*c,cy*c+c/2,0);im.setMatrixAt(k,m4);});
    im.castShadow=true;im.receiveShadow=true;g.add(im);return g;
  }
  {const g=new THREE.Group();g.position.set(-4.7,9.8,1);gate.add(g);word('ANUP',g,.4);}
  [['SKILLS',stopU[1]-U(26),.55],['MY WORK',stopU[2]-U(30),.55],['JOURNEY',stopU[5]-U(28),.55],['SPEED',stopU[6]-U(24),.6]].forEach(([w,u,c])=>{
    const g=place(u,9.5);g.rotation.y-=.22;word(w,g,c);reserve(u,4,1);reserve(u-U(8),8,1);
  });
  {const g=place(1,-18,22);word('LETS TALK',g,.7);}

  // ---------- street furniture, trees and houses along the whole road ----------
  setLoad(72,'Planting trees, building houses');
  const lampMat=mat('#2A2624',{roughness:.6,metalness:.4});
  for(let m=6;m<L-10;m+=16)[-1,1].forEach(side=>{
    const u=m/L;if(!isFree(u,side))return;const f=frameAt(u);if(inRiver(f.p.z))return;
    const g=place(u,side*5);cyl(.09,4.2,lampMat,0,0,0,g,{top:.07});
    const arm=new THREE.Mesh(new THREE.TorusGeometry(.5,.05,8,16,Math.PI/2),lampMat);arm.position.set(-side*.5,4.2,0);arm.rotation.z=side>0?0:Math.PI/2;g.add(arm);
    const head=cyl(.22,.3,'#3A3430',-side*1,4.3,0,g,{top:.08});glow(-side*1,4.2,0,1.1,g);
  });
  const leafCols=['#6F8F45','#83A052','#5C7D3C','#97AC5C'];
  const leafTex=canvasTex(256,(g,s)=>{for(let i=0;i<170;i++){const a=Math.random()*7,r=Math.sqrt(Math.random())*s*.42;g.save();g.translate(s/2+Math.cos(a)*r,s/2+Math.sin(a)*r);g.rotate(Math.random()*7);const l=175+Math.random()*80;g.fillStyle='rgb('+l+','+l+','+l+')';g.beginPath();g.ellipse(0,0,17,7,0,0,7);g.fill();g.restore();}});
  const leafGeo=(()=>{const pos=[],nor=[],uv=[],idx=[],q=new THREE.Quaternion(),e=new THREE.Euler();
    for(let i=0;i<44;i++){const y=1-2*(i+.5)/44,ring=Math.sqrt(1-y*y),a=i*2.39996,dir=V(Math.cos(a)*ring,y,Math.sin(a)*ring),centre=dir.clone().multiplyScalar(.55+Math.random()*.45);
      q.setFromEuler(e.set(Math.random()*6,Math.random()*6,Math.random()*6));
      [[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]].forEach(([cx,cy,u,v])=>{const p=V(cx*.42,cy*.42,0).applyQuaternion(q).add(centre);pos.push(p.x,p.y,p.z);nor.push(dir.x,dir.y,dir.z);uv.push(u,v);});
      const k=i*4;idx.push(k,k+1,k+2,k,k+2,k+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;})();
  const leafMats={};
  const leafMat=c=>leafMats[c]||(leafMats[c]=new THREE.MeshStandardMaterial({color:c,map:leafTex,alphaTest:.45,side:THREE.DoubleSide,roughness:.85,emissive:c,emissiveIntensity:.1,envMapIntensity:.4}));
  function tree(g,x,z,s,seed){
    cyl(.16*s,1.6*s,'#6B4E33',x,0,z,g,{top:.11*s});
    for(let k=0;k<4;k++){const m=new THREE.Mesh(leafGeo,leafMat(leafCols[(seed+k)%4]));
      const a=(seed*1.7+k*2.1);m.position.set(x+Math.cos(a)*.55*s*(k?1:0),(2.2+(k?.2:.6))*s,z+Math.sin(a)*.55*s*(k?1:0));m.scale.setScalar((k?.85:1.15)*s);m.rotation.set(a,a*.7,0);m.castShadow=true;g.add(m);}
  }
  let seed=0;
  for(let m=10;m<L-8;m+=9)[-1,1].forEach(side=>{
    seed++;const u=m/L;if(!isFree(u,side)||seed%3===0)return;const f=frameAt(u);if(inRiver(f.p.z))return;
    const g=place(u,side*(7.6+(seed%2)*.8));tree(g,0,0,.9+(seed%4)*.12,seed);
  });
  // houses: Pune-style 2 to 4 storeys with shops below, flat or tiled roofs
  const parapetMat=mat('#F3E4D6');
  const houses=[];
  for(let m=14;m<L-12;m+=1)[-1,1].forEach(side=>{
    if((m*7+side*3)%13!==0)return;
    const u=m/L;if(!isFree(u,side))return;
    const w=7+(m%4)*1.2, d=7+(m%3), floors=2+(m%3);
    const f=frameAt(u);const lat=side*(11.5+d/2);const pos=f.p.clone().addScaledVector(f.R,lat);if(inRiver(pos.z))return;
    if(!isFree(u-w/2/L,side)||!isFree(u+w/2/L,side))return;
    houses.push({x:pos.x,z:pos.z,yaw:f.yaw,w,d,floors,side,seed:m+(side>0?1:0)});
    reserve(u,w/2+3,side);
  });
  scene.add(createStreetHouses(houses,facades));

  // ---------- rider on a scooter (lib/road/rider.js) ----------
  const {rider,bike,wheels,person,lamp}=createRider();scene.add(rider);
  glow(...lamp,.4,bike);
  const chrome=new THREE.MeshStandardMaterial({color:'#D9DDE2',metalness:1,roughness:.18}); // chai stall kettle

  // =================== PUNE: landmarks, street life, dense neighbourhoods ===================
  setLoad(78,'Bringing in Pune');
  const samp=[];for(let i=0;i<=500;i++)samp.push(curve.getPointAt(i/500));
  const roadDist=(x,z)=>{let b=1e9;for(const p of samp){const d=(p.x-x)**2+(p.z-z)**2;if(d<b)b=d;}return Math.sqrt(b);};
  const keepOut=[]; // world circles kept free of background blocks
  const keep=(g,r)=>{const v=V(0,0,0);g.getWorldPosition(v);keepOut.push([v.x,v.z,r]);};
  const white=mat('#F4EEE6',{roughness:.7}), gold=new THREE.MeshStandardMaterial({color:'#E2B13C',metalness:.8,roughness:.3}), saffron=mat('#FF7A1A',{roughness:.6,side:THREE.DoubleSide});

  // Bhagwa flag on the Shaniwar Wada gate, open wooden doors
  const flags=[];
  {const pole=cyl(.07,5,'#3A2A1E',6.4,8.4,0,gate);
   const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(2.2,-.45);sh.lineTo(1.2,-.75);sh.lineTo(2.2,-1.2);sh.lineTo(0,-1.5);sh.lineTo(0,0);
   const fl=new THREE.Mesh(new THREE.ShapeGeometry(sh),saffron);const fg=new THREE.Group();fg.position.set(6.45,13.3,0);fg.add(fl);gate.add(fg);flags.push(fg);
   const wood=mat('#5B3A22',{roughness:.8});
   [-1,1].forEach(sd=>{const d=box(3.2,4.4,.25,wood,0,0,0,gate);d.position.set(sd*3.6,2.2,-1.6);d.rotation.y=sd*1.25;
     for(let k=0;k<3;k++)for(let r=0;r<3;r++){const sp=new THREE.Mesh(new THREE.ConeGeometry(.06,.3,8),gold);sp.rotation.x=Math.PI/2;sp.position.set(-1+k,1.5-r*.9+2.2-2.2,.2);d.add(sp);}});
   keep(gate,28);}

  // Dagdusheth Halwai Ganpati style temple, left of the skills stop
  {const g=place(stopU[1]+U(24),-18);g.rotation.y+=Math.PI/2*0;reserve(stopU[1]+U(24),14,-1);keep(g,16);
   box(14,1.2,12,white,0,0,0,g);
   for(let k=0;k<5;k++)box(14-k*.6,.25,.7,white,0,1.2-k*.25-.25,6.3+k*.7,g);
   [-5.5,-2,2,5.5].forEach(x=>{cyl(.35,4,white,x,1.2,4.6,g);cyl(.45,.3,gold,x,5.2,4.6,g);});
   box(13,4,8,mat('#FBF5EC'),0,1.2,-.5,g);box(14,.5,10,gold,0,5.2,0,g);
   const tiers=[[5.6,1.8],[4.6,1.6],[3.6,1.5],[2.6,1.4]];let y=5.7;
   tiers.forEach(([r,h],k)=>{cyl(r,h,k%2?white:mat('#F2E2C2'),0,y,-.5,g,{top:r*.82,seg:16});y+=h;});
   const crown=new THREE.Mesh(new THREE.SphereGeometry(1.6,20,14,0,Math.PI*2,0,Math.PI/2),gold);crown.position.set(0,y,-.5);g.add(crown);
   cyl(.12,2.2,gold,0,y+1.4,-.5,g,{top:.02});
   [-5,5].forEach(x=>{cyl(1.1,4,white,x,5.7,-.5,g,{top:.6,seg:12});const s=new THREE.Mesh(new THREE.SphereGeometry(.65,14,10),gold);s.position.set(x,9.9,-.5);g.add(s);});
   const tf=new THREE.Group();tf.position.set(0,y+2.6,-.5);g.add(tf);const pf=new THREE.Mesh(new THREE.ShapeGeometry((()=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(1.4,-.35);s.lineTo(0,-.7);return s;})()),saffron);tf.add(pf);flags.push(tf);
   // marigold toran across the entrance
   for(let k=0;k<24;k++){const x=-6+k*.52,sag=Math.sin(k/23*Math.PI)*.6;const m=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),mat(k%2?'#FF8C1A':'#FFC21A'));m.position.set(x,5-sag,5.1);g.add(m);}
  }

  // Aga Khan Palace style: long white palace with arched verandas, set back on the right at the plots stop
  {const g=place(stopU[4],46);reserve(stopU[4],34,1);keep(g,36);
   const arches=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');x.fillStyle='#F6F1E9';x.fillRect(0,0,256,128);
     for(let i=0;i<4;i++){x.fillStyle='#C9B9A6';x.beginPath();x.moveTo(i*64+12,120);x.lineTo(i*64+12,56);x.arc(i*64+32,56,20,Math.PI,0);x.lineTo(i*64+52,120);x.fill();x.fillStyle='#7C6A5A';x.fillRect(i*64+18,70,28,50);}
     x.fillStyle='#E6DCCF';x.fillRect(0,0,256,10);const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})();
   const geo=new THREE.BoxGeometry(14,9,52);const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*6);uv.needsUpdate=true;
   const pm=new THREE.MeshStandardMaterial({map:arches,roughness:.8});const pal=new THREE.Mesh(geo,[pm,pm,white,white,pm,pm]);pal.position.y=4.5;pal.castShadow=pal.receiveShadow=true;g.add(pal);
   box(15,.5,53,white,0,9,0,g);
   const roof=new THREE.Mesh(new THREE.CylinderGeometry(.01,10,3,4,1),mat('#B2523A'));roof.rotation.y=Math.PI/4;roof.scale.set(.75,1,2.7);roof.position.y=11;roof.castShadow=true;g.add(roof);
   cyl(3.2,3,white,0,9.5,0,g,{seg:20});const dome=new THREE.Mesh(new THREE.SphereGeometry(3.4,24,16,0,Math.PI*2,0,Math.PI/2),white);dome.position.y=12.5;g.add(dome);cyl(.1,1.6,gold,0,15.8,0,g,{top:.02});
   box(30,.05,60,mat('#93A86A',{roughness:1}),-16,0,0,g,{cast:false});
   for(let z=-24;z<=24;z+=6){const t=new THREE.Group();t.position.set(-28,0,z);g.add(t);cyl(.35,1.6,'#5E7E45',0,0,0,t,{top:.1});}
   box(.6,1.4,60,mat('#E9DCCB'),-31,0,0,g);
  }

  // Parvati hill with its temple, and the Sinhagad ridge on the horizon
  {const end=frameAt(1);const c=end.p.clone().addScaledVector(end.T,190).addScaledVector(end.R,-40);
   const hill=new THREE.Mesh(new THREE.SphereGeometry(1,40,24),mat('#9C9C6A',{roughness:1}));hill.scale.set(70,34,60);hill.position.set(c.x,-10,c.z);hill.receiveShadow=true;scene.add(hill);
   const tg=new THREE.Group();tg.position.set(c.x,22.5,c.z);scene.add(tg);
   box(14,2,10,white,0,0,0,tg);box(8,4,6,white,0,2,0,tg);cyl(2.2,3,white,0,6,0,tg,{top:1.2,seg:12});const td=new THREE.Mesh(new THREE.SphereGeometry(1.4,16,10),gold);td.position.y=9.4;tg.add(td);
   [-5,5].forEach(x=>{cyl(.9,3,white,x,2,0,tg,{top:.5,seg:10});});
   for(let k=0;k<40;k++){const a=k/40*Math.PI*2,r=55+((k*13)%10);const t=new THREE.Mesh(leafGeo,leafMat(leafCols[k%4]));t.position.set(c.x+Math.cos(a)*r*.8,-2+((k*7)%6),c.z+Math.sin(a)*r*.7);t.scale.setScalar(3+(k%3));scene.add(t);}
   const ridge=new THREE.Group();scene.add(ridge);
   for(let k=0;k<8;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),mat('#A88F78',{roughness:1}));m.scale.set(90,34+(k%3)*10,60);m.position.set(c.x-260+k*80,-12,c.z-160-(k%2)*40);scene.add(m);}
   box(120,4,3,mat('#9E8670'),c.x-80,28,c.z-150,null,{cast:false});
  }

  // Mula-Mutha ghats: stone steps down to the river beside the bridge
  {const bf=frameAt(uBridge);[-1,1].forEach(bank=>{for(let k=0;k<5;k++){const zz=RIVER_Z+bank*(RIVER_HALF-.5-k*.9);
     box(60,.35,1,'#CFA889',bf.p.x-48,-.35-k*.3,zz,null,{cast:false});box(60,.35,1,'#CFA889',bf.p.x+48,-.35-k*.3,zz,null,{cast:false});}});
   for(let k=0;k<10;k++){const lamp=glow(bf.p.x-70+k*14+(k>4?20:0),-.6,RIVER_Z+(k%2?3:-3),1.1,null,'#ffb347');}}

  // Pune Metro: elevated viaduct beside the road with a moving train
  const metroU0=U(205), metroU1=U(400), metroLat=26, metroY=9;
  {const seg=new THREE.BoxGeometry(7,1,6.4), segM=mat('#E3DED6'), pil=new THREE.CylinderGeometry(.9,1.1,metroY,16), pilM=mat('#D6CFC6');
   for(let m=205;m<=400;m+=6){const g=place(m/L,metroLat);const d=new THREE.Mesh(seg,segM);d.position.y=metroY;d.castShadow=d.receiveShadow=true;g.add(d);
     const e1=new THREE.Mesh(new THREE.BoxGeometry(.3,.9,6.4),segM);e1.position.set(3.4,metroY+.9,0);g.add(e1);const e2=e1.clone();e2.position.x=-3.4;g.add(e2);
     if(Math.round(m)%24===13||m===205){const p=new THREE.Mesh(pil,pilM);p.position.y=metroY/2;p.castShadow=true;g.add(p);box(4,1,2.4,segM,0,metroY-1.4,0,g);}}
  }
  const metroTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');x.fillStyle='#F7F7F5';x.fillRect(0,0,256,64);x.fillStyle='#2B4E9A';x.fillRect(0,44,256,8);x.fillStyle='#FF7A1A';x.fillRect(0,52,256,4);
    for(let i=0;i<6;i++){x.fillStyle='#22313F';x.fillRect(8+i*42,14,30,22);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})();
  const train=[0,1,2].map(k=>{const g=new THREE.Group();const m=new THREE.MeshStandardMaterial({map:metroTex,roughness:.35,metalness:.2});
    const car=new THREE.Mesh(new THREE.BoxGeometry(2.9,3.1,12),[m,m,white,white,white,white]);car.position.y=metroY+2.2;car.castShadow=true;g.add(car);scene.add(g);return g;});

  // ---- vehicles ----
  const parkedBike=createParkedBikes();
  const traffic=[];
  const autoModel=createAutoRickshaw(), busModel=createBus(); // clones share geometry
  for(let k=0;k<9;k++){const v=(k%4===3?busModel:autoModel).clone();scene.add(v);traffic.push({g:v,u:k/9,speed:(k%4===3?7:10)/L});}
  const bikeCols=['#1C4E8C','#B3262D','#2D2D2D','#E8E2D8','#2E6B4A','#7A4FA0'];
  for(let m=42,k=0;m<L-20;m+=23,k++){const side=k%2?1:-1,u=m/L;const f=frameAt(u);if(inRiver(f.p.z)||Math.abs(u-uBridge)<18/L)continue;
    for(let n=0;n<1+(k%3);n++){const g=place(u+n*1.7/L,side*3.95);const b=parkedBike();b.position.y=.12;b.rotation.set(0,side*.6,.07,'YXZ');g.add(b);}}

  // ---- chai tapri and vada pav stalls with people ----
  const newPerson=createPeople();
  const people=[];
  function personAt(g,x,z,facing){
    const p=newPerson();p.position.set(x,0,z);p.rotation.y=facing;g.add(p);return p;
  }
  function stall(g,side,kind){
    const face=-side;
    box(2.4,1,1.2,kind?'#E9C46A':'#8B5A3C',0,0,face*.2,g);
    const tarp=new THREE.Mesh(new THREE.BoxGeometry(3.2,.06,2.6),mat(kind?'#E9572B':'#2D6FB7',{roughness:.7}));tarp.position.set(0,2.6,0);tarp.rotation.x=face*.18;tarp.castShadow=true;g.add(tarp);
    [-1.4,1.4].forEach(x=>[-1,1].forEach(z=>cyl(.04,2.6,'#555',x,0,z,g)));
    box(2.4,.5,.06,kind?'#FFD43B':'#F7F1E3',0,2.05,face*1.25,g);
    if(!kind){cyl(.12,.25,chrome,-.6,1,face*.2,g);cyl(.15,.06,'#333',-.6,1,face*.2,g);for(let k=0;k<4;k++)cyl(.04,.08,'#F2E6CF',.1+k*.15,1,face*.35,g);}
    else{for(let k=0;k<6;k++)sphere(.08,mat('#D9962E'),-.6+k*.24,1.06,face*.1,g);}
    // the vendor faces the footpath, customers face the counter
    personAt(g,0,-face*.4,face>0?Math.PI:0);
    personAt(g,.9,face*1.3,face>0?.3:Math.PI-.3);personAt(g,-.8,face*1.5,face>0?-.4:Math.PI+.4);
  }
  for(let m=45,k=0;m<L-30;m+=41,k++){const side=k%2?-1:1,u=m/L;if(!isFree(u,side))continue;const f=frameAt(u);if(inRiver(f.p.z))continue;
    const g=place(u,side*7.4);stall(g,side,k%2);reserve(u,4,side);}
  // pedestrians walking the footpaths
  for(let k=0;k<24;k++){const side=k%2?1:-1;const g=new THREE.Group();scene.add(g);const p=personAt(g,0,0,0);people.push({g,p,u:(k*37%100)/100,side,speed:(1.1+(k%3)*.25)/L*(k%3?1:-1)});}

  // Ganpati festival buntings across the road
  const buntings=[];
  {const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-.22,0,0,.22,0,0,0,-.5,0],3));tri.computeVertexNormals();
   const bcols=['#FF7A1A','#FFD43B','#2E9E5B','#E23D6E','#2D6FB7','#F7F1E3'];
   [55,104,148,222,268,326,372,420].forEach(m=>{const u=m/L;const f=frameAt(u);if(inRiver(f.p.z))return;const g=place(u,0);
     for(let k=0;k<22;k++){const x=-5.4+k*(10.8/21),y=5.4-Math.sin(k/21*Math.PI)*1.1;const fl=new THREE.Mesh(tri,new THREE.MeshStandardMaterial({color:bcols[k%6],side:THREE.DoubleSide,roughness:.7}));fl.position.set(x,y,0);g.add(fl);}
     const line=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,10.8,4),mat('#333'));line.rotation.z=Math.PI/2;line.position.y=4.9;g.add(line);
     buntings.push(g);});}

  // ground-floor shops and rooftop water tanks on the roadside houses
  // kites over the city and pigeons circling
  const kites=[];
  for(let k=0;k<10;k++){const sh=new THREE.Shape();sh.moveTo(0,.9);sh.lineTo(.6,0);sh.lineTo(0,-.9);sh.lineTo(-.6,0);sh.lineTo(0,.9);
    const kt=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshStandardMaterial({color:bikeCols.concat(['#FF7A1A','#FFD43B','#E23D6E'])[k%9],side:THREE.DoubleSide,roughness:.6}));
    const f=frameAt((k*0.097+.03)%1);kt.position.copy(f.p).addScaledVector(f.R,(k%2?1:-1)*(18+k*3));kt.position.y=26+(k*5)%14;kt.scale.setScalar(1.4);scene.add(kt);kites.push(kt);}
  const birdGeo=new THREE.BufferGeometry();birdGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.5,.12,-.2,0,0,.15, 0,0,0,.5,.12,-.2,0,0,.15],3));birdGeo.computeVertexNormals();
  const birds=new THREE.InstancedMesh(birdGeo,new THREE.MeshBasicMaterial({color:'#4A4A55',side:THREE.DoubleSide}),60);scene.add(birds);
  const flockCenters=[frameAt(stopU[1]+U(24)).p.clone().addScaledVector(frameAt(stopU[1]+U(24)).R,-18),frameAt(uBridge).p.clone(),frameAt(stopU[5]).p.clone()];

  // dense neighbourhoods behind the roadside: instanced blocks with Pune facades, water tanks, dishes
  {const per={};const tanks=[];const o=new THREE.Object3D();
   const blocks=[];
   const tint=new THREE.Color(), tints=['#FFFFFF','#E7D9C8','#D9E0E4','#F2CDB8','#CFC6B8','#E4E8D4'];
   const roofTop=new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.35,map:canvasTex(256,(g,s)=>{g.fillStyle='#9C9288';g.fillRect(0,0,s,s);speckle(g,s,5000,['rgba(0,0,0,.18)','rgba(255,255,255,.14)'],3);
     for(let i=0;i<7;i++){g.fillStyle='rgba(60,52,45,.18)';g.fillRect(Math.random()*s,Math.random()*s,30+Math.random()*60,20+Math.random()*40);}
     g.strokeStyle='#CFC6BA';g.lineWidth=18;g.strokeRect(0,0,s,s);})});
   for(let x=-200;x<=200;x+=12)for(let z=80;z>=-500;z-=12){
     const jx=x+((x*7+z*3)%5)-2, jz=z+((x*3+z*11)%5)-2;
     if(Math.abs(jz-RIVER_Z)<RIVER_HALF+5)continue;
     const d=roadDist(jx,jz);if(d<26||d>120)continue;
     if(keepOut.some(([kx,kz,r])=>(kx-jx)**2+(kz-jz)**2<r*r))continue;
     const hsh=Math.abs((x*73856093)^(z*19349663));const floors=2+hsh%4, fac=hsh%5;
     (per[fac+'_'+floors]=per[fac+'_'+floors]||[]).push([jx,jz,(hsh%4)*Math.PI/2,1+(hsh%3)*.15]);
     if(hsh%3!==0)tanks.push([jx+1.5,floors*3.2,jz-1.5]);}
   Object.entries(per).forEach(([key,list])=>{const [fac,floors]=key.split('_').map(Number);const h=floors*3.2;
     const geo=blockGeometry(9,floors);
     const fm=facades[fac];
     list.forEach(([x,z,r,s])=>blocks.push([x,h,z,r,s]));
     const im=new THREE.InstancedMesh(geo,[fm,fm,roofTop,roofTop,fm,fm],list.length);
     list.forEach(([x,z,r,s],k)=>{o.position.set(x,0,z);o.rotation.set(0,r,0);o.scale.set(s,1,s);o.updateMatrix();im.setMatrixAt(k,o.matrix);im.setColorAt(k,tint.set(tints[Math.abs(Math.round(x*3+z))%tints.length]));});
     im.castShadow=true;im.receiveShadow=true;scene.add(im);});
   {const walls=[[9.1,.3,0,4.4],[9.1,.3,0,-4.4],[.3,8.5,4.4,0],[.3,8.5,-4.4,0]].map(([bw,bd,x,z])=>new THREE.BoxGeometry(bw,.8,bd).translate(x,.4,z));
    const parapets=new THREE.InstancedMesh(mergeGeometries(walls),parapetMat,blocks.length);walls.forEach(g=>g.dispose());
    const stairs=new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,2,2.8).translate(-2.4,1,2),parapetMat,blocks.length);
    blocks.forEach(([x,y,z,r,s],k)=>{o.position.set(x,y,z);o.rotation.set(0,r,0);o.scale.set(s,1,s);o.updateMatrix();parapets.setMatrixAt(k,o.matrix);stairs.setMatrixAt(k,o.matrix);});
    [parapets,stairs].forEach(im=>{im.castShadow=true;im.receiveShadow=true;scene.add(im);});}
   const tg=new THREE.CylinderGeometry(.7,.7,1.4,14);tg.translate(0,.7,0);const ti=new THREE.InstancedMesh(tg,mat('#1F1F22',{roughness:.5}),tanks.length);
   tanks.forEach(([x,y,z],k)=>{o.position.set(x,y,z);o.rotation.set(0,0,0);o.scale.set(1,1,1);o.updateMatrix();ti.setMatrixAt(k,o.matrix);});ti.castShadow=true;scene.add(ti);
   // a few gulmohar trees (flame red) and banyans among the blocks
   for(let k=0;k<120;k++){const u=(k*0.0083+.004)%1, side=k%2?1:-1;const f=frameAt(u);const lat=side*(22+(k*13)%60);const p=f.p.clone().addScaledVector(f.R,lat);
     if(Math.abs(p.z-RIVER_Z)<RIVER_HALF+4)continue;if(roadDist(p.x,p.z)<20)continue;
     const g=new THREE.Group();g.position.copy(p);scene.add(g);const red=k%3===0;
     cyl(.3,2.2,'#5E4430',0,0,0,g,{top:.2});
     for(let n=0;n<5;n++){const m=new THREE.Mesh(leafGeo,leafMat(red?(n%2?'#D8431F':'#EA6024'):leafCols[n%4]));const a=n*1.3+k;m.position.set(Math.cos(a)*1.4*(n?1:0),3.2+(n?0:.5),Math.sin(a)*1.4*(n?1:0));m.scale.set(2,1.4,2);g.add(m);}}
  }

  // active ring on the ground at each stop
  const ring=new THREE.Mesh(new THREE.RingGeometry(.985,1,96),new THREE.MeshBasicMaterial({color:'#C6F432',transparent:true,opacity:.85,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.2;ring.scale.setScalar(.01);scene.add(ring);

  // ---------- stops: what the drone looks at, where the rider waits ----------
  const wp=g=>{const v=V(0,0,0);g.getWorldPosition(v);return v;};
  const ahead=(u,m)=>frameAt(u).p.clone().addScaledVector(frameAt(u).T,m);
  const stops=[
    {focus:ahead(stopU[0],36).setY(4),u:stopU[0],d:96,p:22,yaw:-10,r:0,ru:stopU[0]-U(12)},
    {focus:frameAt(stopU[1]+U(9)).p.clone().setY(5.2),u:stopU[1],d:38,p:7,yaw:0,r:0,ru:stopU[1]-U(5),centred:true,
     // a portrait screen is too narrow to read the hoardings, so phones keep the overhead view and the card
     phone:{focus:frameAt(stopU[1]+U(6)).p.clone(),d:82,p:55,centred:false}},
    {focus:wp(solar),u:stopU[2],d:80,p:55,yaw:-22,r:12,ru:stopU[2]+U(2)},
    {focus:wp(office).setY(6),u:stopU[3],d:84,p:40,yaw:22,r:9,ru:stopU[3]+U(2)},
    {focus:wp(plots),u:stopU[4],d:80,p:55,yaw:-20,r:13,ru:stopU[4]+U(2)},
    {focus:frameAt(stopU[5]).p.clone().addScaledVector(frameAt(stopU[5]).R,6),u:stopU[5],d:70,p:48,yaw:16,r:12,ru:stopU[5]-U(2)},
    {focus:wp(tower).setY(7),u:stopU[6],d:80,p:34,yaw:22,r:5,ru:stopU[6]+U(2)},
    {focus:wp(endG).setY(5),u:1,d:72,p:13,yaw:-14,r:0,ru:1-U(4)}
  ];
  stops.forEach(s=>{s.ringAt=s.focus.clone().setY(.2);});
  const mobile=()=>innerWidth<=900;
  const view=s=>mobile()&&s.phone?{...s,...s.phone}:s;
  function camFor(s){
    s=view(s);
    const asp=innerWidth/innerHeight, k=asp<1?Math.pow(1.15/asp,.75):asp<1.3?1.15:1;
    const f=frameAt(s.u), d=s.d*k, a=s.yaw*Math.PI/180, p=s.p*Math.PI/180;
    const bx=-f.T.x, bz=-f.T.z, dx=bx*Math.cos(a)+bz*Math.sin(a), dz=-bx*Math.sin(a)+bz*Math.cos(a);
    return {pos:V(s.focus.x+dx*d*Math.cos(p),s.focus.y+d*Math.sin(p),s.focus.z+dz*d*Math.cos(p)),tgt:s.focus.clone()};
  }

  // ---------- render pipeline: multisampled target keeps edges sharp ----------
  const rt=new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4});
  const composer=new EffectComposer(renderer,rt);
  composer.addPass(new RenderPass(scene,camera));
  const hts=new ShaderPass(HorizontalTiltShiftShader), vts=new ShaderPass(VerticalTiltShiftShader);
  composer.addPass(hts);composer.addPass(vts);
  composer.addPass(new OutputPass());
  function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);}
  resize();addEventListener('resize',resize,{signal});
  // w: 1 in the chase view; c: 1 at a stop that has no card, so the view is centred
  function lens(w,c=0){
    const W=innerWidth,H=innerHeight,m=mobile();
    camera.aspect=W/H;camera.fov=(m?36:30)+(m?18:20)*w;
    if(m)camera.setViewOffset(W,H,0,H*.2*(1-w)*(1-c),W,H);else camera.setViewOffset(W,H,-W*.18*(1-w)*(1-c),0,W,H);
    camera.updateProjectionMatrix();
    const amt=(m?.35:.45)*(1-w)*(1-c);
    hts.uniforms.h.value=amt/W;vts.uniforms.v.value=amt/H;
    hts.uniforms.r.value=vts.uniforms.r.value=m?.7-.2*w:.5-.08*w;
  }

  const start=camFor(stops[0]);
  const camPos=start.pos.clone(), camTgt=start.tgt.clone();
  const band=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
  const goalPos=V(0,0,0), goalTgt=V(0,0,0), chasePos=V(0,0,0), chaseTgt=V(0,0,0);
  let last=performance.now(), riderU=stops[0].ru, clock=0, chaseW=0, centreW=0, lean=0, prevYaw=frameAt(riderU).yaw;

  setLoad(90,'Warming up the engine');
  function frame(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;
    const snap=reduce||TEST;
    smoothY+=(scrollY-smoothY)*(snap?1:1-Math.exp(-dt*5.5));if(Math.abs(scrollY-smoothY)<.5)smoothY=scrollY;
    const {i,t}=scrollState();
    const hasNext=!!stops[i+1], j=hasNext?i+1:i;
    markActive(!hasNext||t<.18?i:t>.9?j:-1);

    // rider travels the curve between stops
    const rp=snap&&reduce?(t>.5?1:0):band(.2,.86,t);
    const goal=stops[i].ru+(stops[j].ru-stops[i].ru)*rp;
    const prevU=riderU;riderU+=(goal-riderU)*(snap?1:1-Math.exp(-dt*3.2));
    const f=frameAt(riderU), du=riderU-prevU, speed=Math.abs(du)*L/Math.max(dt,1e-3);
    rider.position.copy(f.p).addScaledVector(f.R,-1.5);
    let dy=f.yaw-prevYaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));prevYaw=f.yaw;
    const turn=Math.abs(du)>1e-6?dy/(du*L):0;
    lean+=(Math.max(-.35,Math.min(.35,-turn*speed*1.2))-lean)*Math.min(1,dt*5);
    rider.rotation.set(0,f.yaw,0);rider.rotateZ(lean);
    wheels.forEach(w=>w.rotation.z-=du*L/.27);
    person.position.y=Math.sin(clock*13)*.008*Math.min(1,speed/6);
    $('km').textContent=(riderU*L/100).toFixed(1).padStart(4,'0')+' km';

    // camera: drone at the stops, chase behind the rider on the road
    const A=camFor(stops[i]), B=camFor(stops[j]), atB=t>.55;
    const dP=atB?B.pos:A.pos, dT=atB?B.tgt:A.tgt;
    chasePos.copy(rider.position).addScaledVector(f.T,-7.5).addScaledVector(f.R,-.5);chasePos.y=2.6;
    chaseTgt.copy(rider.position).addScaledVector(f.T,10);chaseTgt.y=1.3;
    const wGoal=reduce||!hasNext?0:band(.12,.24,t)*(1-band(.82,.94,t));
    chaseW+=(wGoal-chaseW)*(snap?1:1-Math.exp(-dt*4));
    goalPos.lerpVectors(dP,chasePos,chaseW);goalTgt.lerpVectors(dT,chaseTgt,chaseW);
    const k=snap?1:1-Math.exp(-dt*(2.6+3.5*chaseW));
    camPos.lerp(goalPos,k);camTgt.lerp(goalTgt,k);
    camera.position.copy(camPos);camera.lookAt(camTgt);
    centreW+=(view(dP===B.pos?stops[j]:stops[i]).centred?1-centreW:-centreW)*(snap?1:1-Math.exp(-dt*4));
    lens(chaseW,centreW);
    sky.position.copy(camPos);

    const focus=chaseW>.5?rider.position.clone().addScaledVector(f.T,12):camTgt.clone();focus.y=0;
    sun.position.set(focus.x-sunDir.x*100,70,focus.z-sunDir.z*100);sun.target.position.copy(focus);
    const cd=camPos.distanceTo(camTgt);
    scene.fog.near=cd+60;scene.fog.far=cd+340;
    water.material.uniforms.t.value=clock;water.material.uniforms.fogNear.value=scene.fog.near;water.material.uniforms.fogFar.value=scene.fog.far;
    clouds.forEach((c,ci)=>{c.position.x+=dt*(.6+ci%3*.2);if(c.position.x>200)c.position.x=-200;});

    const kr=snap?1:1-Math.exp(-dt*4);
    const s=activeIdx>=0?stops[activeIdx]:null;
    if(s){ring.position.x+=(s.ringAt.x-ring.position.x)*kr;ring.position.z+=(s.ringAt.z-ring.position.z)*kr;}
    const sc=Math.max(.01,ring.scale.x+((s?s.r:0)-ring.scale.x)*kr);ring.scale.set(sc,sc,1);ring.visible=sc>.2;
    officeMat.emissiveIntensity+=((activeIdx===3?.7:.15)-officeMat.emissiveIntensity)*kr;
    signMats.forEach(m=>m.emissiveIntensity+=((activeIdx===5?.9:0)-m.emissiveIntensity)*kr);
    hoardings.forEach(m=>{m.emissiveIntensity+=((activeIdx===1?.32:.06)-m.emissiveIntensity)*kr;}); // floodlights on as you arrive
    beacon.material.opacity=reduce?1:.65+.35*Math.sin(clock*3);
    if(!reduce){
      traffic.forEach(v=>{v.u-=v.speed*dt;if(v.u<0)v.u+=1;const tf=frameAt(v.u);v.g.position.copy(tf.p).addScaledVector(tf.R,1.7);v.g.rotation.y=tf.yaw+Math.PI;});
      flags.forEach((fg,k)=>{fg.rotation.y=Math.sin(clock*2.2+k)*.35;});
      buntings.forEach((b,k)=>{b.rotation.x=Math.sin(clock*1.6+k)*.08;});
      kites.forEach((kt,k)=>{kt.rotation.z=Math.sin(clock*1.3+k)*.4;kt.position.y+=Math.sin(clock*.9+k*2)*.01;});
      people.forEach(pp=>{pp.u=(pp.u+pp.speed*dt+1)%1;const pf=frameAt(pp.u);pp.g.position.copy(pf.p).addScaledVector(pf.R,pp.side*5.3);pp.g.position.y=.12;pp.g.rotation.y=pf.yaw+(pp.speed<0?Math.PI:0);walk(pp.p,clock*5.5+pp.side+pp.speed*9000);});
      const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(1,1,1);
      for(let b=0;b<60;b++){const c=flockCenters[b%3],a=clock*(.35+(b%5)*.04)+b*.7,r=9+(b%7);const flap=Math.sin(clock*14+b)*.5;
        q.setFromEuler(new THREE.Euler(flap*.3,-a,0));m4.compose(V(c.x+Math.cos(a)*r,32+(b%4)*2+Math.sin(a*2)*1.5,c.z+Math.sin(a)*r),q,sc.set(.7,.7+flap*.3,.7));birds.setMatrixAt(b,m4);}
      birds.instanceMatrix.needsUpdate=true;
    }
    {const span=metroU1-metroU0,ph=(clock*0.035)%2,tu=metroU0+span*(ph<1?ph:2-ph);
     train.forEach((g,k)=>{const fu=Math.min(metroU1,Math.max(metroU0,tu+(k-1)*12.6/L));const tf=frameAt(fu);g.position.copy(tf.p).addScaledVector(tf.R,metroLat);g.rotation.y=tf.yaw;});}

    composer.render();
    window.FRAMES=(window.FRAMES||0)+1;if(TEST&&!window.CALLS){let n=0;scene.traverse(x=>{if(x.isMesh||x.isSprite)n++;});window.CALLS=n;}
    raf=requestAnimationFrame(frame);
  }
  // freeze everything static, keep animated things live
  scene.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});
  const live=o=>o.traverse(x=>x.matrixAutoUpdate=true);
  [rider,ring,sky,birds,sun,sun.target,...clouds,...flags,...buntings,...kites,...train,...traffic.map(v=>v.g)].forEach(live);
  people.forEach(pp=>live(pp.g));
  lens(0);composer.render();
  raf=requestAnimationFrame(()=>{ready();raf=requestAnimationFrame(frame);});

  return ()=>{
    document.body.classList.remove('road-live');
    controller.abort();
    cancelAnimationFrame(raf);
    scene.traverse(o=>{
      o.geometry?.dispose();
      [].concat(o.material||[]).forEach(m=>{m.map?.dispose();m.dispose();});
    });
    composer.dispose();rt.dispose();renderer.dispose();
  };
}
