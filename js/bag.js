// The tote: cloth, folding, physics, camera and cursor controls.
(async () => {
const T = window.THREE, C = window.CANNON, RoomEnvironment = window.RoomEnvironment, GROCERIES = window.GROCERIES;
const {PI,sin,cos,abs,max,min,sqrt,exp,round}=Math,$=i=>document.getElementById(i);
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W=3,H=4.1,D=1.5,NU=24,NV=32,HB=20/32,RIM=.655*H;          // bag size; HB = where the side seams end
const cv=$('c'),R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
R.setPixelRatio(min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1.05;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.5,80);
scene.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.62;
const sun=new T.DirectionalLight('#fff6e6',2.3);sun.position.set(-4.5,10,6.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=9;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
Object.assign(sun.shadow.camera,{left:-7,right:7,top:8,bottom:-6,near:1,far:26});scene.add(sun);
const floor=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.12,depthWrite:false}));floor.rotation.x=-PI/2;floor.position.y=-.01;floor.receiveShadow=true;floor.renderOrder=-1;scene.add(floor);

// ---------- textures
const tex=s=>new Promise((ok,no)=>new T.TextureLoader().load(s,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();ok(t)},0,no));
const [tf,ts,tp,tb]=await Promise.all([tex(TEX.front),tex(TEX.side),tex(TEX.pouch),tex(TEX.pouchBack)]);
const alpha=(()=>{const c=document.createElement('canvas');c.width=128;c.height=175;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(tf.image,0,0,128,175);const d=x.getImageData(0,0,128,175).data;return(u,v)=>d[(min(174,((1-v)*175)|0)*128+min(127,(u*128)|0))*4+3]>127})();
function cloth(map,cut){const m=new T.MeshStandardMaterial({map,roughness:.52,side:T.DoubleSide,alphaTest:cut?.5:0,alphaToCoverage:cut});
  // the unprinted inside of the nylon: paler, with the print ghosting through
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(!gl_FrontFacing){float L=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(vec3(L),diffuseColor.rgb,.55)*.55+vec3(.24,.28,.17);}')};return m}

// ---------- bag mesh: panels share simulated points along their seams
const pts=[],ids=new Map(),edges=new Set(),bag=new T.Group(),panels=[];scene.add(bag);
const shape=(k,u,v,o,out)=>{const e=o*PI/2,hd=D/2*sin(e)+.012+.04*clamp(S*3-2),tk=D/2*cos(e);let x,y,z;
  if(k<2){const s=k?-1:1,t=clamp((v-HB)/(1-HB));x=(u-.5)*W;y=v*H-.12*o*t*t;z=hd*Math.pow(max(0,1-t*t),.6)+o*.1*sin(PI*u)*sin(PI*clamp(v/HB))*(1+fill*.8);if(t>0)x*=1-.05*o*t;z*=s}
  else if(k<4){const s=k==2?-1:1,q=1-abs(1-2*u);x=s*(W/2-tk*q+o*.05*q*sin(PI*clamp(v/HB)));y=v*H;z=hd*(1-2*u)*(u>0&&u<1?mix(.3,1,o):1)}
  else{const q=1-abs(1-2*v);x=(u-.5)*W;y=tk*q;z=hd*(1-2*v)}
  out[0]=x;out[1]=y;out[2]=z};
let fill=0;
const key=(k,i,j,nu,nv)=>{ // same string = same point
  if(k<2){if(j==NV)return'top'+i;if(i==0||i==NU)if(j<=20)return`e${k}${i?1:0}_${j}`;if(j==0)return`b${k}_${i}`;return`f${k}_${i}_${j}`}
  if(k<4){const s=k-2;if(i==0)return`e0${s}_${j}`;if(i==nu)return`e1${s}_${j}`;return`g${s}_${i}_${j}`}
  if(j==0||j==nv){const f=j?1:0;return i==0||i==NU?`e${f}${i?1:0}_0`:`b${f}_${i}`}return`m_${i}_${j}`};
function panel(k,nu,nv,m){const n=(nu+1)*(nv+1),map=new Uint16Array(n),pos=new Float32Array(n*3),uv=new Float32Array(n*2),ix=[];
  for(let j=0,a=0;j<=nv;j++)for(let i=0;i<=nu;i++,a++){const u=i/nu,v=k==2||k==3?j/nv*HB:j/nv,q=key(k,i,j,nu,nv);if(!ids.has(q)){ids.set(q,pts.length);pts.push([k,u,v])}map[a]=ids.get(q);
    uv[a*2]=k==1?1-u:k==2?1-u:u;uv[a*2+1]=k==2||k==3?j/nv:k==4?v*.45:v;
    if(i<nu&&j<nv){const b=a+1,c=a+nu+1,d=c+1;(k==0||k==3)?ix.push(a,b,d,a,d,c):ix.push(a,d,b,a,c,d)}}
  if(k==3)for(let a=0;a<ix.length;a+=3)[ix[a+1],ix[a+2]]=[ix[a+1],ix[a+2]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);
  for(let t=0;t<ix.length;t+=3)for(let e=0;e<3;e++){const a=map[ix[t+e]],b=map[ix[t+(e+1)%3]];if(a!=b)edges.add(a<b?a*65536+b:b*65536+a)}
  const mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;bag.add(mesh);panels.push({k,mesh,map,pos,uv})}
const mf=cloth(tf,true),ms=cloth(ts,false);
panel(0,NU,NV,mf);panel(1,NU,NV,mf);panel(2,8,20,ms);panel(3,8,20,ms);panel(4,NU,8,ms);
const N=pts.length,tgt=new Float32Array(N*3),dsp=new Float32Array(N*3),vel=new Float32Array(N*3),nb=Array.from({length:N},()=>[]);
for(const e of edges){const a=e>>>16,b=e&65535;nb[a].push(b);nb[b].push(a)}
const NB=nb.map(a=>Uint16Array.from(a));

// ---------- pouch (the bag's own pocket, turned inside out)
// outline traced from the photo, in photo pixels
const OUT={top:[[70,70],[105,69],[150,80],[250,90],[350,95],[450,99],[550,99],[650,96],[750,90],[820,78],[880,62],[930,70]],
  bot:[[53,818],[100,812],[150,802],[250,797],[400,795],[550,793],[700,792],[850,796],[953,795]],
  left:[[70,70],[79,100],[92,180],[97,260],[104,350],[96,400],[86,500],[80,600],[69,700],[53,818]],
  right:[[930,70],[938,110],[936,180],[931,250],[922,320],[917,348],[914,380],[917,480],[921,560],[930,650],[943,730],[953,795]],
  flap:[[60,362],[100,355],[200,335],[300,325],[400,323],[600,328],[800,336],[960,352]]};
const pouch=(()=>{const lerp=(L,k,x)=>{let i=0;while(i<L.length-2&&x>L[i+1][k])i++;const a=L[i],b=L[i+1],t=clamp((x-a[k])/(b[k]-a[k]));return a[1-k]+(b[1-k]-a[1-k])*t};
  const soft=(L,k,x,d)=>(lerp(L,k,x-d)+2*lerp(L,k,x)+lerp(L,k,x+d))/4,G=new T.Group(),nu=72,nv=72,SC=1.25/880;
  const at=(u,v)=>{const y0=mix(70,mix(818,795,u),v),xl=soft(OUT.left,1,y0,12),xr=soft(OUT.right,1,y0,12),x=mix(xl,xr,u);
    const yt=soft(OUT.top,0,x,14),yb=soft(OUT.bot,0,x,14);return[x,mix(yt,yb,v)]};
  for(const s of[1,-1]){const g=new T.PlaneGeometry(1,1,nu,nv),p=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<p.count;i++){const u=s>0?uv.getX(i):1-uv.getX(i),v=1-uv.getY(i),[x,y]=at(u,v),a=abs(2*u-1),b=abs(2*v-1);
      const puff=Math.pow((1-Math.pow(a,2.4))*(1-Math.pow(b,2.4)),.6),edge=ss(0,.12,1-max(a,b));
      let z=.2*puff+.012*edge*(sin(x*.021+y*.012)+sin(y*.03-x*.009))*(1-puff*.6);
      if(s>0)z+=.035*ss(4,-4,y-lerp(OUT.flap,0,x))*ss(0,.05,1-a);
      p.setXYZ(i,(x-503)*SC,(818-y)*SC,s*z);uv.setXY(i,s>0?x/1000:1-u,s>0?1-y/860:1-v)}
    g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({map:s>0?tp:tb,roughness:.58}));m.castShadow=m.receiveShadow=true;G.add(m)}
  bag.add(G);G.position.z=.2;return G})();

// ---------- state: 0 pouch, 1 flat, 2 open
let S=1,want=2,time=0,wasS=1;
const q3=[0,0,0];
const hinge=(q,ax,at,zA,th,dir)=>{const d=q[ax]-at;if(d*dir<=1e-4||th<=0)return;const z=q[2]-zA,c=cos(th),s=sin(th);q[ax]=at+d*c-dir*z*s;q[2]=zA+dir*d*s+z*c};
function targets(){const o=clamp(S-1),f=clamp(1-S),oe=o*o*(3-2*o),th=(a,b)=>PI*ss(a,b,f),t1=th(0,.28),t2=th(.2,.46),t3=th(.42,.68),t4=th(.64,.86),pk=ss(.84,.97,f),lag=mix(.05,.3,clamp(S));
  for(let i=0;i<N;i++){const[p,u,v]=pts[i];shape(p,u,v,oe,q3);
    if(f>0){hinge(q3,0,-W/6,.03,t1,-1);hinge(q3,0,W/6,.07,t2,1);hinge(q3,1,H/2,.16,t3,1);hinge(q3,1,H/4,.35,t4,1);
      if(pk){q3[0]*=1-.2*pk;q3[1]=q3[1]*(1-.25*pk)+.13*pk;q3[2]=mix(q3[2],.2+(q3[2]-.32)*.4,pk)}}
    else if(!calm){const w=.018*sin(time*1.3+q3[0]*1.7+q3[1]*1.7)*v;q3[2]+=w}
    for(let c=0;c<3;c++){const a=i*3+c,d=q3[c]-tgt[a];tgt[a]=q3[c];if(ready)dsp[a]=clamp(dsp[a]-d*lag,-1.6,1.6)}}
  pouch.visible=f>.8;const pv=ss(.8,1,f);pouch.scale.set(mix(.9,1,pv),max(.01,pv),mix(.6,1,pv));for(const p of panels)p.mesh.visible=f<.995;
  bag.rotation.x=-.16*(1-oe)}
let ready=false,pull=null;
function sim(dt){const k=S<1?mix(260,70,S):70,c=S<1?120:420,h=dt/2;
  for(let r=0;r<2;r++){const damp=exp(-(S<1?14:5.5)*h);
    for(let i=0;i<N;i++){const n=NB[i],l=n.length;let a=0,b=0,d=0;for(let j=0;j<l;j++){const m=n[j]*3;a+=dsp[m];b+=dsp[m+1];d+=dsp[m+2]}const m=i*3;
      vel[m]=(vel[m]+(c*(a/l-dsp[m])-k*dsp[m])*h)*damp;vel[m+1]=(vel[m+1]+(c*(b/l-dsp[m+1])-k*dsp[m+1])*h)*damp;vel[m+2]=(vel[m+2]+(c*(d/l-dsp[m+2])-k*dsp[m+2])*h)*damp}
    for(let m=0;m<N*3;m++)dsp[m]+=vel[m]*h;
    if(pull)for(const[i,w]of pull.w){const m=i*3;for(let c=0;c<3;c++){const g=pull.d.getComponent(c)*w;dsp[m+c]+=(g-dsp[m+c])*min(1,w*1.4)*.5;vel[m+c]*=1-w*.6}}}
  for(const p of panels){if(!p.mesh.visible)continue;const{map,pos}=p;for(let a=0;a<map.length;a++){const m=map[a]*3,b=a*3;pos[b]=tgt[m]+dsp[m];pos[b+1]=max(.004,tgt[m+1]+dsp[m+1]);pos[b+2]=tgt[m+2]+dsp[m+2]}
    p.mesh.geometry.attributes.position.needsUpdate=true;p.mesh.geometry.computeVertexNormals();p.mesh.geometry.computeBoundingSphere()}}
const kick=(p,r,f)=>{for(let i=0;i<N;i++){const m=i*3,dx=tgt[m]-p.x,dy=tgt[m+1]-p.y,dz=tgt[m+2]-p.z,w=exp(-(dx*dx+dy*dy+dz*dz)/(r*r));if(w>.02){vel[m]+=f.x*w;vel[m+1]+=f.y*w;vel[m+2]+=f.z*w}}};

// ---------- physics, only inside the open bag
const world=new C.World({gravity:new C.Vec3(0,-14,0),allowSleep:true});world.defaultContactMaterial.friction=.35;world.defaultContactMaterial.restitution=.12;world.solver.iterations=14;
const wall=(x,y,z,a,b,c)=>{const w=new C.Body({mass:0,shape:new C.Box(new C.Vec3(a,b,c))});w.position.set(x,y,z);world.addBody(w)};
wall(0,.65,0,4,.5,4);for(const s of[-1,1]){wall(s*(W/2+.95),4,0,1,4,4);wall(0,4,s*(D/2+.95),4,4,1)}

// ---------- groceries
const spots={wide:[[-3.1,3.45,.2],[1.75,4.5,-.6],[3.05,.8,1.2],[3.5,2.3,-.2],[-3.5,2,.3],[3.3,3.85,-.3],[-2.75,.75,.9]],
  tall:[[-1.35,4.95,.3],[.15,5.3,-.4],[1.6,-.4,1.6],[1.5,4.85,0],[.4,-.5,1.9],[-.15,4.4,-1.5],[-1.35,-.3,1.5]]};
const lean=[[.25,.4,.15],[.3,0,1.1],[.35,.5,-.25],[.1,.3,-.7],[.2,.2,.6],[.25,-.5,-.95],[.2,-.55,.14]];
let tall=false;
const items=GROCERIES.map(([name,make],i)=>{const g=make(),o=g.o;scene.add(o);o.traverse(m=>{m.userData.item=i});
  const b=new C.Body({mass:name=='milk'?2:1,linearDamping:.12,angularDamping:.35,sleepSpeedLimit:.25,sleepTimeLimit:.5});
  for(const[t,a,x,y]of g.shape)t=='s'?b.addShape(new C.Sphere(a),new C.Vec3(x,y,0)):b.addShape(new C.Box(new C.Vec3(a,x,y)));
  return{name,o,b,r:g.r,h:g.h,i,home:new T.Vector3(),q:new T.Quaternion().setFromEuler(new T.Euler(...lean[i])),mode:'float',v:new T.Vector3(),spin:0}});
const setHomes=()=>items.forEach((t,i)=>t.home.set(...spots[tall?'tall':'wide'][i]));
const inside=()=>items.filter(t=>t.mode=='in'||t.mode=='drop'),leaving=()=>items.some(t=>t.mode=='out');
function toBag(t){t.mode='drop';t.t=0;t.from=t.o.position.clone();t.fq=t.o.quaternion.clone();const n=inside().length;t.to=new T.Vector3(clamp(t.from.x,-.75,.75)*.8+(n%2?.12:-.12),RIM+t.h+.35,(n%3-1)*.16);
  t.tq=new T.Quaternion().setFromEuler(new T.Euler(.06,t.name=='milk'?.25:n,(n%2?1:-1)*.1));count()}
function toAir(t){if(t.b.world)world.removeBody(t.b);t.mode='out';t.t=0;t.from=t.o.position.clone()}
const emptyBag=()=>items.forEach(t=>{if(t.mode=='in'||t.mode=='drop')toAir(t)});
function count(){const n=inside().length;$('count').textContent=n?`${n} of ${items.length} in the bag`:'';$('empty').hidden=!n;hint()}
const shrink=()=>1-.3*clamp(1-S);
const YAW=.32,UP=new T.Vector3(0,1,0),tq2=new T.Quaternion(),spot=new T.Vector3(),airSpot=(t,v)=>{const k=shrink();v.copy(t.home);v.y-=tall?2.2:1.95;v.multiplyScalar(k).y+=look.y;return v.applyAxisAngle(UP,yaw-YAW)}; // groceries keep their place around the view
const tmp=new T.Vector3(),tq=new T.Quaternion(),eu=new T.Euler();
let yaw0=.32;
function moveItems(dt){const dy=yaw-yaw0;yaw0=yaw;if(dy)for(const t of items)if(t.mode=='float'){t.o.position.applyAxisAngle(UP,dy);t.v.applyAxisAngle(UP,dy);t.o.quaternion.premultiply(tq2.setFromAxisAngle(UP,dy))}
 for(const t of items){const o=t.o;o.scale.setScalar(t.mode=='float'||t.mode=='out'?shrink():mix(o.scale.x,1,.15));
  if(t.mode=='float'){const a=calm?0:time,k=t.i*1.7;airSpot(t,tmp);tmp.x+=.12*sin(a*.5+k);tmp.y+=.16*sin(a*.8+k*2);tmp.z+=.1*cos(a*.4+k);t.v.addScaledVector(tmp.sub(o.position),dt*16).multiplyScalar(exp(-5*dt));o.position.addScaledVector(t.v,dt);
    eu.set(.14*sin(a*.6+k),.35*sin(a*.33+k),.12*cos(a*.5+k));tq.setFromEuler(eu).multiply(t.q).premultiply(tq2.setFromAxisAngle(UP,yaw-YAW));o.quaternion.slerp(tq,1-exp(-3*dt))}
  else if(t.mode=='held'){o.position.lerp(held.to,1-exp(-18*dt));tq.setFromEuler(eu.set(0,t.name=='milk'?-.35:0,clamp((o.position.x-held.to.x)*.6,-.6,.6)));o.quaternion.slerp(tq,1-exp(-7*dt))}
  else if(t.mode=='drop'){const go=t.t<.99||S>1.93;if(go)t.t+=dt/.55;const e=ss(0,1,min(t.t,1));o.position.lerpVectors(t.from,t.to,e);o.position.y=mix(t.from.y,t.to.y,Math.pow(e,.45));o.position.z=mix(t.from.z,t.to.z,Math.pow(e,2.2));o.quaternion.slerpQuaternions(t.fq,t.tq,e);
    if(t.t>=1&&S>1.93){t.mode='in';t.hit=false;t.b.position.copy(o.position);t.b.quaternion.copy(o.quaternion);t.b.velocity.set(0,-2,0);t.b.angularVelocity.set(0,0,0);t.b.wakeUp();world.addBody(t.b)}}
  else if(t.mode=='out'){t.t+=dt/.8;const e=ss(0,1,t.t),up=sin(PI*min(1,e))*max(0,H+.8-max(t.from.y,t.home.y));o.position.lerpVectors(t.from,airSpot(t,spot),e*e);o.position.y=mix(t.from.y,t.home.y,e)+up;o.quaternion.slerp(t.q,1-exp(-3*dt));if(t.t>=1){t.mode='float';t.v.set(0,0,0);count()}}
  else if(t.mode=='in'){o.position.copy(t.b.position);o.quaternion.copy(t.b.quaternion);if(!t.hit&&o.position.y<t.h+1.7){t.hit=true;kick(o.position,1.1,new T.Vector3(0,-1.5,1.6));}}
 }}

// ---------- camera
let yaw=.32,pitch=.3,vyaw=0,dist=16,look=new T.Vector3(0,1.9,0),fit=16;
function resize(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;const t=w/h<.95;const first=t!=tall||!ready;tall=t;if(first)setHomes();
  const v=Math.tan(cam.fov*PI/360);fit=t?max(2.35/(v*cam.aspect),4.3/v)+1.5:max(4.6/(v*cam.aspect),3.15/v)+.6;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
function camera(dt){const f=clamp(1-S),k=1-exp(-4*dt),ty=mix(tall?2.2:1.95,tall?1.25:1.2,f);yaw+=vyaw*dt;if(drag?.kind!='orbit')vyaw*=exp(-4*dt);
  look.y+=(ty-look.y)*k;dist+=(fit*mix(1,tall?.72:.7,f)-dist)*k;cam.position.set(look.x+dist*sin(yaw)*cos(pitch),look.y+dist*sin(pitch),dist*cos(yaw)*cos(pitch));cam.lookAt(look);cam.updateMatrixWorld();sun.position.set(-4.5,10,6.5).applyAxisAngle(UP,yaw-YAW)}

// ---------- pointer
const ray=new T.Raycaster(),m2=new T.Vector2(),plane=new T.Plane(),hitP=new T.Vector3();let drag=null,held=null,lastHover=null;
const aim=e=>{m2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(m2,cam)};
const flatFwd=()=>new T.Vector3(sin(yaw),0,cos(yaw));
function pick(){const L=[pouch,...panels.filter(p=>p.mesh.visible).map(p=>p.mesh),...items.map(t=>t.o)];
  for(const h of ray.intersectObjects(L,true)){if(h.object.userData.item!=null)return{item:items[h.object.userData.item],h};if(h.object.parent==pouch){if(pouch.visible)return{bag:1,h};continue}const p=panels.find(p=>p.mesh==h.object);if(p.k<2&&!alpha(h.uv.x,h.uv.y))continue;return{bag:1,h}}
  return null}
// near misses still catch a drifting grocery
function grab(e){let p=pick();if(p)return p;const r=e.pointerType=='touch'?26:18;for(let k=0;k<8&&!p?.item;k++){aim({clientX:e.clientX+r*cos(k*PI/4),clientY:e.clientY+r*sin(k*PI/4)});p=pick()}aim(e);return p?.item?p:null}
const toLocal=p=>bag.worldToLocal(p.clone());
cv.addEventListener('pointerdown',e=>{if(drag)return;aim(e);const p=grab(e);cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,s0:S,moved:0};
  if(p?.item){const t=p.item;if(t.b.world)world.removeBody(t.b);t.mode='held';drag.kind='item';held={t,to:t.o.position.clone(),e:t.o.position.dot(flatFwd()),far:t.o.position.dot(flatFwd())};if(want<2)go(2);count();dragItem(e)}
  else if(p&&S<.6)drag.kind='unfold';
  else if(p){drag.kind='tug';const c=toLocal(p.h.point),w=[];for(let i=0;i<N;i++){const m=i*3,d=(tgt[m]+dsp[m]-c.x)**2+(tgt[m+1]+dsp[m+1]-c.y)**2+(tgt[m+2]+dsp[m+2]-c.z)**2,g=exp(-d/.32);if(g>.03)w.push([i,g])}
    pull={w,d:new T.Vector3()};drag.at=p.h.point.clone();plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(new T.Vector3()).negate(),drag.at);drag.pl=plane.clone()}
  else drag.kind='orbit';cv.style.cursor='grabbing';hint()});
function dragItem(){const f=flatFwd(),t=held.t;plane.setFromNormalAndCoplanarPoint(f,f.clone().multiplyScalar(held.e));if(!ray.ray.intersectPlane(plane,hitP))return;
  const side=abs(hitP.x*cos(yaw)-hitP.z*sin(yaw)),over=side<2&&hitP.y>RIM-.1;held.e+=((over?0:max(held.far,side<2.4?1.9:0))-held.e)*.22;held.over=side<1.85&&hitP.y>.7&&hitP.y<H+2.4;
  held.to.copy(hitP);if(over)held.to.y=max(held.to.y,RIM+t.h*.75)}
cv.addEventListener('pointermove',e=>{aim(e);if(!drag){if(e.pointerType!='mouse')return;const p=grab(e);cv.style.cursor=p?'grab':'';
    if(p?.bag&&S>.99&&lastHover&&!calm){const d=p.h.point.clone().sub(lastHover);if(d.length()<1.2)kick(toLocal(p.h.point),.55,d.multiplyScalar(2.2).add(cam.getWorldDirection(tmp).multiplyScalar(d.length()*.5)))}lastHover=p?.bag?p.h.point.clone():null;return}
  if(e.pointerId!=drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved+=abs(dx)+abs(dy);
  if(drag.kind=='orbit'){vyaw=-dx*.35;yaw-=dx*.007;pitch=clamp(pitch+dy*.004,.04,.85)}
  else if(drag.kind=='tug'){if(ray.ray.intersectPlane(drag.pl,hitP)){const d=hitP.clone().sub(drag.at).applyQuaternion(bag.quaternion.clone().invert());const l=d.length();if(l>0)d.multiplyScalar(1.5*Math.tanh(l/1.5)/l);pull.d.copy(d)}}
  else if(drag.kind=='unfold')want=clamp(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)/220,0,1)});
function drop(e){if(!drag||e.pointerId!=drag.id)return;const k=drag.kind;
  if(k=='item'){const t=held.t;if(held.over&&e.type=='pointerup')toBag(t);else{t.mode='float';t.v.set(0,0,0);const b=tall?1.7:4,rel=held.to.clone().applyAxisAngle(UP,YAW-yaw);t.home.set(clamp(rel.x,-b,b),clamp(rel.y,.2,5.6),clamp(rel.z,-1.5,2.2));if(abs(t.home.x)<2.1&&t.home.y<4.6&&t.home.y>0&&!tall)t.home.x=2.9*(Math.sign(t.home.x)||1)}held=null}
  else if(k=='unfold')go(drag.moved<6||want>.25?1:0);
  drag=null;pull=null;cv.style.cursor='';count()}
cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
cv.addEventListener('wheel',e=>{e.preventDefault();yaw+=(e.deltaX||0)*.002;pitch=clamp(pitch+e.deltaY*.0006,.04,.85)},{passive:false});

// ---------- grips on the bag: drag to scrub, click to finish
function go(s){want=s;if(s<1.6)emptyBag();hint()}
const grips=[[0,0,[0,1.3,.2],1,(x,y)=>-y/170],[1,1,[-1.28,.75,.05],0,x=>-x/200],[2,1,[0,RIM-.3,.05],2,(x,y)=>y/130],[3,2,[0,RIM-.35,D/2+.05],1,(x,y)=>y/130]].map(([n,at,p,to,f])=>{const el=$('g'+n),g={el,at,p:new T.Vector3(...p)};let d=null;
  el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);d={x:e.clientX,y:e.clientY,m:0};g.on=true});
  el.addEventListener('pointermove',e=>{if(!d)return;const x=e.clientX-d.x,y=e.clientY-d.y;d.m=max(d.m,Math.hypot(x,y));if(d.m>5){want=clamp(at+f(x,y),min(at,to),max(at,to));if(want<1.6)emptyBag();}});
  const up=()=>{if(!d)return;const m=d.m;d=null;g.on=false;if(m>5){g.skip=true;setTimeout(()=>g.skip=false,60);go(abs(want-at)>.22?to:at)}};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('click',()=>{if(!g.skip)go(to)});return g});
function placeGrips(){for(const g of grips){const v=g.on||(abs(S-g.at)<.04&&want==g.at&&!drag&&!inside().some(t=>t.mode=='drop'));g.el.classList.toggle('off',!v);if(v&&!(g.on&&g.lock)){tmp.copy(g.p);if(g.at==1&&g.p.x&&cos(yaw)<0)tmp.x*=-1;bag.localToWorld(tmp).project(cam);const w=g.el.offsetWidth;g.el.style.transform=`translate(${clamp((tmp.x+1)/2*innerWidth-w/2,8,innerWidth-w-8)}px,${(1-tmp.y)/2*innerHeight-22}px)`}}}
$('empty').addEventListener('click',()=>{emptyBag();count()});
let said='';
function hint(){const n=inside().length,s=want<.5?'Pull the pouch to unfold the tote.':want<1.5?'Open it at the neck, or fold it from the side.':n==items.length?'All packed. Fold the tote and everything floats back out.':'Drag groceries into the bag. Tug the fabric, or drag the background to turn it.';
  if(s!=said)$('hint').textContent=said=s}

// ---------- loop
let last=0;
function frame(now){const dt=min(.034,(now-last)/1000||.016);last=now;time+=dt;
  const w=inside().length||leaving()?max(want,1.6):want,sp=S<1||w<1?.85:1.3;S+=calm?(w-S):clamp((w-S)*7*dt,-sp*dt,sp*dt);if(abs(w-S)<.0005)S=w;
  fill+=(inside().length/items.length-fill)*min(1,dt*3);
  if(S>1.6)world.step(1/60,dt,3);
  targets();if(!ready){ready=true}sim(dt);moveItems(dt);camera(dt);if(held)dragItem();
  R.render(scene,cam);placeGrips();requestAnimationFrame(frame)}
resize();dist=fit;items.forEach(t=>{t.o.position.copy(t.home);t.o.quaternion.copy(t.q)});count();hint();
requestAnimationFrame(frame);
})().catch(err => {
  console.error(err);
  document.getElementById('hint').textContent = 'The 3D bag could not load. Try a recent browser with graphics acceleration on.';
});
