// Procedural groceries: every shape and texture is generated here.
(() => {
const T = window.THREE;
const {PI,sin,cos,pow,abs,max,min,floor,hypot,sqrt,exp}=Math;
const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const h2=(x,y)=>{const s=sin(x*127.1+y*311.7)*43758.5453;return s-floor(s)};
// value noise, periodic in x with period px
const noise=(x,y,px)=>{const i=floor(x),j=floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),m=k=>((k%px)+px)%px;
  return mix(mix(h2(m(i),j),h2(m(i+1),j),u),mix(h2(m(i),j+1),h2(m(i+1),j+1),u),v)};
const fbm=(u,v,p,q=p,o=4)=>{let s=0,a=.5;for(let k=0;k<o;k++){s+=a*noise(u*p,v*q+k*17,p);p*=2;q*=2;a*=.5}return s/(1-a*2)};
const mc=(a,b,t)=>a.map((x,i)=>mix(x,b[i],clamp(t)));
// fn(u,v) -> [r,g,b,height]; returns colour map + bump map
function maps(w,h,fn){const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const A=mk(),B=mk(),ca=A.getContext('2d'),cb=B.getContext('2d'),a=ca.createImageData(w,h),b=cb.createImageData(w,h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const r=fn(x/w,1-y/h);a.data[i]=r[0];a.data[i+1]=r[1];a.data[i+2]=r[2];b.data[i]=b.data[i+1]=b.data[i+2]=clamp(r[3])*255;a.data[i+3]=b.data[i+3]=255}
  ca.putImageData(a,0,0);cb.putImageData(b,0,0);
  const t=new T.CanvasTexture(A),d=new T.CanvasTexture(B);t.colorSpace=T.SRGBColorSpace;for(const q of[t,d]){q.wrapS=T.RepeatWrapping;q.anisotropy=8}
  return{map:t,bumpMap:d}}
// closed-in-u surface from fn(angle,v)->[x,y,z]
function surf(nu,nv,fn){const g=new T.PlaneGeometry(1,1,nu,nv),p=g.attributes.position,uv=g.attributes.uv;
  for(let i=0;i<p.count;i++){const q=fn(uv.getX(i)*2*PI,uv.getY(i));p.setXYZ(i,...q)}
  g.computeVertexNormals();const n=g.attributes.normal,W=nu+1;
  for(let j=0;j<=nv;j++){const a=j*W,b=a+nu,v=new T.Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}
  return g}
const mat=o=>new T.MeshPhysicalMaterial({roughness:.5,...o});
const M=(g,m)=>{const x=new T.Mesh(g,m);x.castShadow=x.receiveShadow=true;return x};
// bent, cupped leaf standing on +y
function leaf(w,l,cup,bend,tip=1.4,nx=6,ny=10){const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const s=p.getX(i)*2,t=p.getY(i)+.5,half=w*pow(sin(PI*pow(mix(.16,1,t),tip)),.7);
    p.setXYZ(i,s*half,t*l,bend(t)-cup*s*s*half)}g.computeVertexNormals();return g}

function artichoke(){const G=new T.Group(),R=.5;
  const tx=maps(128,256,(u,v)=>{const f=fbm(u,v,24,5),m=fbm(u,v,4,4);let c=mc([96,124,62],[150,170,92],f*.7+v*.2);c=mc(c,[120,70,92],ss(.7,1,v)*.75*(.5+m));c=mc(c,[196,204,140],(1-ss(0,.25,v))*.6);
    const e=abs(u-.5)*2;c=mc(c,[70,88,44],ss(.8,1,e)*.6);if(v>.955)c=[74,48,34];return[...c,f*.8]});
  const m=mat({...tx,bumpScale:2,roughness:.62,side:T.DoubleSide,sheen:.3,sheenColor:new T.Color('#dfe8b0')});
  G.add(M(new T.SphereGeometry(R*.8,24,16),mat({color:'#6c7f3f',roughness:.9})));
  const rows=13,gold=PI*(3-sqrt(5));let k=0;
  for(let r=0;r<rows;r++){const t=r/(rows-1),n=Math.round(mix(11,5,pow(t,1.6))),ph=mix(-.98,1.28,t);
    const g=leaf(mix(.235,.15,t),mix(.4,.5,sin(t*PI)),.55,s=>.05*sin(s*PI)+mix(.07,-.13,t)*s*s,1.25);
    for(let i=0;i<n;i++,k++){const a=(i+(r%2)*.5)/n*2*PI+h2(r,i)*.12,x=M(g,m),rr=R*.86*cos(ph);
      const h=new T.Group();h.rotation.y=a;x.position.set(0,R*.94*sin(ph)-.08,rr+.02);x.rotation.x=-ph*.42+mix(.12,-.42,pow(t,1.5));x.rotation.z=(h2(i,r)-.5)*.12;x.scale.setScalar(.94+h2(k,3)*.14);h.add(x);G.add(h)}}
  const st=M(surf(20,8,(a,v)=>{const r=.1+.02*sin(a*5)+(v>.99?-.1:0);return[r*sin(a),-.42-v*.42,r*cos(a)]}),mat({...maps(64,64,(u,v)=>{const f=fbm(u,v,16,2);return[...mc([110,128,70],[168,176,112],f),f]}),bumpScale:2,roughness:.8,side:T.DoubleSide}));G.add(st);
  const cap=M(new T.CircleGeometry(.105,20),mat({color:'#cfd0a0',roughness:.9}));cap.rotation.x=PI/2;cap.position.y=-.838;G.add(cap);
  G.scale.setScalar(.98);return{o:G,shape:[['s',.5,0,.02],['s',.13,0,-.68]],r:.62,h:.75}}

function lemon(){const tx=maps(512,256,(u,v)=>{let d=9;const X=u*70,Y=v*38;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const a=floor(X)+i,b=floor(Y)+j,q=((a%70)+70)%70;d=min(d,hypot(a+h2(q,b)-X,b+h2(b,q+9)-Y))}
    const pore=ss(.05,.42,d),f=fbm(u,v,5,4);let c=mc([240,190,18],[253,218,52],f*1.1);c=mc(c,[186,186,50],(ss(.9,1,v)+ss(.08,0,v))*.55);c=mc(c,[214,160,10],(1-pore)*.35);return[...c,pore*.8+f*.2]});
  const g=surf(64,48,(a,v)=>{const t=v*PI,y=-cos(t),body=pow(sin(t),.9),nip=.12*exp(-pow((1-y)/.13,2))*1;const r=.315*body*(1+.02*sin(a*3+v*5)),yy=.385*y+.1*pow(abs(y),14)*Math.sign(y)+nip*.25;return[r*sin(a),yy,r*cos(a)]});
  const G=new T.Group();G.add(M(g,mat({...tx,bumpScale:1.1,roughness:.42,clearcoat:.25,clearcoatRoughness:.45})));
  const s=M(new T.CylinderGeometry(.03,.045,.03,8),mat({color:'#7d8440',roughness:.9}));s.position.y=-.49;G.add(s);return{o:G,shape:[['s',.32,0,0]],r:.44,h:.46}}

function calyx(n,w,l,bend,col){const G=new T.Group(),tx=maps(64,64,(u,v)=>{const f=fbm(u,v,12,3);return[...mc(col,col.map(x=>x*1.5),f),f]}),m=mat({...tx,bumpScale:2,roughness:.75,side:T.DoubleSide}),g=leaf(w,l,.4,bend,1.0);
  for(let i=0;i<n;i++){const h=new T.Group(),x=M(g,m);x.rotation.x=PI/2;h.rotation.y=i/n*2*PI+h2(i,n)*.25;x.scale.y=.85+h2(n,i)*.3;h.add(x);G.add(h)}return G}

function tomato(){const tx=maps(512,256,(u,v)=>{const f=fbm(u,v,6,3),s=fbm(u,v,40,2);let c=mc([186,20,10],[222,44,18],f);const top=ss(.72,1,v);c=mc(c,[226,120,40],top*(.25+s*.7));if(h2(floor(u*300),floor(v*150))>.985)c=mc(c,[240,130,70],.3);return[...c,.5+f*.1]});
  const g=surf(80,40,(a,v)=>{const t=v*PI,y=-cos(t),s=sin(t),lobe=1+.035*cos(a*5+.6)*pow(s,.6)*(.4+.6*v)+.015*sin(a*3);const r=.42*pow(s,.88)*lobe,dip=y>0?.13*exp(-r*r/.018):.03*exp(-r*r/.01)*-1;return[r*sin(a),.335*y-dip,r*cos(a)]});
  const G=new T.Group();G.add(M(g,mat({...tx,roughness:.28,clearcoat:.8,clearcoatRoughness:.12})));
  const c=calyx(6,.045,.3,t=>-(.045*sin(t*PI)-.13*t*t),[62,98,34]);c.position.y=.245;G.add(c);
  const s=M(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0,.2,0),new T.Vector3(.01,.3,0),new T.Vector3(.05,.4,.01)]),8,.022,8),mat({color:'#55752f',roughness:.8}));G.add(s);return{o:G,shape:[['s',.39,0,0]],r:.5,h:.42}}

function eggplant(){const tx=maps(256,256,(u,v)=>{const f=fbm(u,v,5,3),s=fbm(u,v,50,2,3);let c=mc([30,12,40],[56,22,66],f*.9);c=mc(c,[88,40,96],s*.25);c=mc(c,[150,130,120],ss(.88,.96,v)*.35);return[...c,.5+s*.15]});
  const bend=y=>.16*pow((y+.75)/1.5,2);
  const g=surf(48,60,(a,v)=>{const y=mix(-.78,.62,v),t=v,r=.36*pow(sin(PI*pow(clamp(t*.93+.0),.62)),.62)*mix(1,.62,ss(.35,1,t))+(0);const q=t<.002?0:r;return[q*sin(a)+bend(y),y+(-.0),q*cos(a)]});
  const G=new T.Group();G.add(M(g,mat({...tx,roughness:.22,clearcoat:1,clearcoatRoughness:.08})));
  const c=calyx(6,.1,.36,t=>.26*t*t+.03*t,[84,104,48]);c.position.set(bend(.62),.6,0);G.add(c);
  G.add(M(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(bend(.6),.56,0),new T.Vector3(bend(.7)+.02,.74,0),new T.Vector3(bend(.9)+.09,.93,.02)]),10,.05,10),mat({color:'#71853f',roughness:.8})));
  return{o:G,shape:[['s',.33,0,-.42],['s',.26,.05,.05],['s',.2,.12,.45]],r:.85,h:.95}}

function carrot(){const tx=maps(256,512,(u,v)=>{const ring=fbm(u,v,3,46,2),f=fbm(u,v,8,10);let line=0;for(let k=0;k<26;k++){const y=h2(k,1),x=h2(k,2),w=.08+.2*h2(k,3);let du=abs(u-x);du=min(du,1-du);if(du<w)line=max(line,(1-ss(.0012,.004,abs(v-y-.004*sin(u*20))))*(1-du/w))}
    let c=mc([226,98,16],[246,136,40],f);c=mc(c,[200,80,14],ring*.35);c=mc(c,[150,66,20],line*.75);c=mc(c,[122,116,50],ss(.95,1,v)*.7);return[...c,.75+ring*.2-line*.7]});
  const g=surf(36,70,(a,v)=>{const y=mix(-.95,.5,v),r=(.02+.19*pow(v,.62))*sqrt(clamp(1-pow(v,22)))*(1+.02*sin(a*2+v*9)+.025*(noise(v*22,0,99)-.5));return[(v<.002?0:r)*sin(a)+.05*sin(v*4),y,r*cos(a)*(v<.002?0:1)]});
  const G=new T.Group();G.add(M(g,mat({...tx,bumpScale:3,roughness:.55,clearcoat:.15})));
  const gm=mat({color:'#4f8a2c',roughness:.8}),lm=mat({color:'#5fa034',roughness:.75,side:T.DoubleSide}),lg=leaf(.028,.11,.2,t=>.02*t*t,1.1,2,3),N=11,P=16;
  const inst=new T.InstancedMesh(lg,lm,N*P*2);inst.castShadow=true;let q=0;const d=new T.Object3D(),x0=.05*sin(4);
  for(let i=0;i<N;i++){const a=i/N*2*PI+h2(i,5),sp=.1+.2*h2(i,6),L=.55+.3*h2(i,7),C=new T.CatmullRomCurve3([new T.Vector3(x0+.03*cos(a),.46,.03*sin(a)),new T.Vector3(x0+sp*.35*cos(a),.46+L*.5,sp*.35*sin(a)),new T.Vector3(x0+sp*1.3*cos(a),.46+L,sp*1.3*sin(a))]);
    G.add(M(new T.TubeGeometry(C,8,.012,5),gm));
    for(let j=0;j<P;j++)for(const s of[-1,1]){const t=.42+.58*j/P;d.position.copy(C.getPoint(t));d.rotation.set(s*.9*cos(a)+(h2(j,i)-.5),a+h2(i,j)*2,s*1.0);d.scale.setScalar((1.25-t*.6)*(.8+.5*h2(j,i+3)));d.updateMatrix();inst.setMatrixAt(q++,d.matrix)}}
  G.add(inst);return{o:G,shape:[['s',.19,0,.3],['s',.14,0,-.15],['s',.09,0,-.6],['s',.05,0,-.88],['s',.27,.03,.8]],r:1,h:1.05}}

function baguette(){const L=2.3,cuts=5,cut=(u,v)=>{let s=0;const x=(u-.5)*2*PI;for(let k=0;k<cuts;k++){const c=(k+1)/(cuts+1)*.86+.07,y=(v-c)*L,al=y*.9+x*.2*.44,ac=x*.2*.9-y*.44;s=max(s,ss(1,.55,hypot(al/.27,ac/.07)))}return s};
  const tx=maps(512,1024,(u,v)=>{const f=fbm(u,v,8,24),b=fbm(u,v,40,140,3),k=cut(u,v),x=abs(u-.5)*2;let c=mc([190,126,66],[222,170,104],f);c=mc(c,[140,80,36],ss(.55,.8,f)*.4);c=mc(c,[226,178,116],ss(.62,1,x)*.55);c=mc(c,[238,208,152],k*(.55+b*.5));const e=k>.02&&k<.5?1:0;c=mc(c,[104,48,16],e*.55);c=mc(c,[246,236,216],ss(.6,.85,fbm(u,v,14,40))*.35*(1-k));c=mc(c,[116,58,22],(ss(.05,0,v)+ss(.95,1,v))*.6);return[...c,.35+f*.3+b*.35]});
  const g=surf(64,160,(a,v)=>{const y=mix(-L/2,L/2,v),e=pow(clamp(1-pow(abs(v*2-1),7)),.55),u=a/2/PI,k=cut(u,v),r=.215*e*(1+.05*(fbm(u,v,4,9)-.5)+.12*(k>.02?ss(0,.4,k)*.55+ss(.35,0,abs(k-.18))*.25:0));const z=-r*cos(a);return[-r*sin(a)*1.08,y,z<0?z*.8:z]});
  const G=new T.Group();G.add(M(g,mat({...tx,bumpScale:2.4,roughness:.8})));return{o:G,shape:[-.93,-.47,0,.47,.93].map(y=>['s',.21,0,y]),r:1.15,h:1.2}}

function milk(){const w=.68,h=1.02,rf=.3,G=new T.Group(),cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const x=cv.getContext('2d');
  x.fillStyle='#f7f6f1';x.fillRect(0,0,1024,1024);
  for(let i=0;i<2;i++){const X=i*512;x.fillStyle='#1f5fb4';x.fillRect(X,0,512,250);x.beginPath();x.moveTo(X,740);x.bezierCurveTo(X+150,640,X+320,840,X+512,700);x.lineTo(X+512,1024);x.lineTo(X,1024);x.fill();
    x.fillStyle='#fff';x.beginPath();x.moveTo(X,820);x.bezierCurveTo(X+170,740,X+330,900,X+512,790);x.lineTo(X+512,840);x.bezierCurveTo(X+330,950,X+170,790,X,870);x.fill();
    x.fillStyle='#1f5fb4';x.textAlign='center';if(!i){x.font='700 150px Archivo,Arial';x.fillText('Milk',X+256,470);x.font='500 46px Archivo,Arial';x.fillText('whole, 3.5% fat',X+256,560);x.fillStyle='#fff';x.font='600 48px Archivo,Arial';x.fillText('1 litre',X+256,965)}
    else{x.fillStyle='#4a4f55';x.textAlign='left';x.font='600 34px Archivo,Arial';x.fillText('Keep refrigerated',X+60,340);for(let r=0;r<6;r++){x.fillRect(X+60,380+r*40,392,3);x.fillRect(X+60,394+r*40,150+(r*53)%90,12);x.fillRect(X+400,394+r*40,52,12)}x.fillStyle='#fff';x.fillRect(X+290,880,170,100);x.fillStyle='#111';for(let b=0;b<30;b++)x.fillRect(X+300+b*5,890,h2(b,2)>.5?3:1.5,80)}}
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=mat({map:t,roughness:.38,clearcoat:.25,side:T.DoubleSide});
  const P=[],U=[],quad=(a,b,c,d,u0,u1,v0,v1)=>{P.push(...a,...b,...c,...a,...c,...d);U.push(u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1)},q=w/2,b=-(h+rf)/2,y1=b+h,y2=y1+rf;
  const C=[[-q,q],[q,q],[q,-q],[-q,-q]];for(let i=0;i<4;i++){const[a,z]=C[i],[c,e]=C[(i+1)%4],o=(i%2)*.5;quad([a,b,z],[c,b,e],[c,y1,e],[a,y1,z],o,o+.5,0,.77)}
  quad([-q,y1,q],[q,y1,q],[q,y2,.012],[-q,y2,.012],0,.5,.77,1);quad([q,y1,-q],[-q,y1,-q],[-q,y2,-.012],[q,y2,-.012],0,.5,.77,1);
  for(const s of[1,-1]){const A=[s*q,y1,s*q],B=[s*q,y1,-s*q],D=[s*(q-.24),y1+rf*.55,0],E=[s*q,y2,.012*s],F=[s*q,y2,-.012*s];P.push(...A,...B,...D,...A,...D,...E,...B,...F,...D);for(let i=0;i<9;i++)U.push(.1,.9)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();G.add(M(g,m));
  const fin=M(new T.BoxGeometry(w,.12,.028),mat({color:'#f3f2ec',roughness:.45}));fin.position.y=y2+.055;G.add(fin);
  const bt=M(new T.PlaneGeometry(w,w),mat({color:'#eceae2'}));bt.rotation.x=PI/2;bt.position.y=b;G.add(bt);
  const cap=new T.Group(),blue=mat({color:'#1f5fb4',roughness:.35});cap.add(M(new T.CylinderGeometry(.105,.105,.09,32),blue));for(let i=0;i<28;i++){const r=M(new T.BoxGeometry(.008,.08,.01),blue);r.position.set(.106*sin(i/28*2*PI),0,.106*cos(i/28*2*PI));r.rotation.y=i/28*2*PI;cap.add(r)}
  cap.position.set(0,y1+rf*.5+.03,q*.5+.03);cap.rotation.x=Math.atan2(rf,q)*-1+PI/2;G.add(cap);
  return{o:G,shape:[['b',w/2,(h+rf)/2,w/2]],r:.85,h:.75}}

window.GROCERIES=[['artichoke',artichoke],['lemon',lemon],['tomato',tomato],['eggplant',eggplant],['carrot',carrot],['baguette',baguette],['milk',milk]];
})();
