import {softwareScene} from './software.js'
import * as T from 'three'
import {actor,prop,forest,randomSeed} from './models.js'
import {skills,heroes,limit} from './data.js'
import {tau,pos,dist} from './game.js'

function seal(){
 const el=document.createElement('canvas');el.width=el.height=768
 const c=el.getContext('2d');c.translate(384,384)
 const circle=r=>{c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 const line=(x,y,X,Y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()}
 c.strokeStyle='#091d25b8';c.lineWidth=39;circle(315)
 c.strokeStyle='#b8a4708c';c.lineWidth=2
 for(const r of [132,205,269,290,295,335,342])circle(r)
 for(let i=0;i<32;i++){
  c.rotate(tau/32)
  if(i%4===0){
   c.fillStyle='#b7995a';c.beginPath();c.moveTo(0,373);c.lineTo(13,342);c.lineTo(0,312);c.lineTo(-13,342);c.fill()
   line(0,268,187,-188)
  }
  c.save();c.translate(0,315);c.strokeStyle='#ead087ab'
  line(-7,-12,-7,12);line(-7,i%3?-10:11,7,i%3?2:-5)
  if(i%2===0)line(7,-12,7,10);else line(-5,9,7,-8)
  c.restore();line(0,272,0,286)
 }
 c.strokeStyle='#c48c4788';c.lineWidth=4
 for(let i=0;i<4;i++){c.rotate(Math.PI/2);line(0,250,59,61);line(0,250,-59,61);line(0,250,0,190)}
 return el
}
const pitch=.89,sy=Math.sin(pitch),cy=Math.cos(pitch)
const color=new T.Color(),mx=new T.Matrix4(),local=new T.Matrix4(),vec=new T.Vector3(),rot=new T.Quaternion(),ang=new T.Euler(),vecScale=new T.Vector3()
function compose(m,x,y,z,ry,sx=1,sz=sx,rx=0,rz=0,height=sx){
 return m.compose(vec.set(x,y,z),rot.setFromEuler(ang.set(rx,ry,rz,'YXZ')),vecScale.set(sx,height,sz))
}
function texture(el){
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
}
export class Renderer {
 constructor(web,overlay,settings){
  this.web=web;this.el=overlay;this.ctx=overlay.getContext('2d');this.settings=settings
  this.gl=null;this.batches={};this.world=forest();this.mandala=seal()
  this.floor=new Image();this.floor.src='assets/floor.webp'
  this.cx=0;this.cz=0
  try{
   const gl=web.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
   if(gl)this.init(gl)
  }catch(err){console.warn('2D',err);this.gl=null}
  web.addEventListener('webglcontextlost',e=>{e.preventDefault();this.gl=null;this.resize()})
  this.resize()
 }
 init(context){
  this.gl=new T.WebGLRenderer({canvas:this.web,context,antialias:true,alpha:false})
  this.scene=new T.Scene();this.scene.background=new T.Color(0x10232e)
  this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,100)
  this.lit=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:.065})
  this.simple=new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false})
  this.magic=new T.MeshBasicMaterial()
  this.scene.add(new T.HemisphereLight(0xdbf8ff,0xa08cba,1.56))
  const sun=new T.DirectionalLight(0xffe6c6,2.13);sun.position.set(-6,10,5);this.scene.add(sun)
  const rim=new T.DirectionalLight(0x70dcff,2.1);rim.position.set(6,5,-8);this.scene.add(rim)
  const t=this.floor.complete&&this.floor.naturalWidth?texture(this.floor):new T.TextureLoader().load(this.floor.src)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(5,5)
  const ground=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshBasicMaterial({map:t,color:0xdfedf4}))
  ground.rotation.x=-Math.PI/2;this.scene.add(ground)
  const rune=new T.Mesh(new T.PlaneGeometry(9.61,9.61),new T.MeshBasicMaterial({map:texture(this.mandala),transparent:true,depthWrite:false}))
  rune.rotation.x=-Math.PI/2;rune.position.y=.016;this.scene.add(rune)
  const flat=new T.CircleGeometry(.5,18);flat.rotateX(-Math.PI/2)
  this.batch('sh',flat,810,this.simple)
  this.batch('jewel',new T.OctahedronGeometry(.5),420,this.magic)
  for(const name of new Set(this.world.map(b=>b.name)))this.batch(name,prop(name),name==='grass'?640:350)
 }
 batch(name,g,count,mat=this.lit){
  let b=new T.InstancedMesh(g,mat,count)
  b.frustumCulled=false;b.count=0;b.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.scene.add(b);this.batches[name]=b
 }
 submit(name,m,tint=0xffffff){
  const b=this.batches[name];if(!b||b.count>=b.instanceMatrix.count)return
  b.setMatrixAt(b.count,m)
  if(typeof tint==='number')color.setHex(tint)
  else if(typeof tint==='string')color.set(tint)
  else color.setRGB(...tint)
  b.setColorAt(b.count++,color)
 }
 shadow(o,size){this.submit('sh',compose(mx,o.x,.035,o.z,0,size,size*.84),0x07121a)}
 character(o,type,size){
  const hero=type[0]==='h',enemy=!hero&&type!=='ally',rock=['ent','stone'].includes(type)
  if(!this.batches[type+'B']){
   const {body,arm,leg}=actor(type)
   this.batch(type+'B',body,110)
   if(arm)this.batch(type+'A',arm,110)
   if(leg)this.batch(type+'L',leg,220)
  }
  const pace=Math.sin(o.walk)*(hero?o.move:1),tint=o.hit>0?[4.4,1.55,1.56]:o.slow>0?[.64,1.65,2.25]:hero&&o.immune>.25?[2.1,1,1]:hero?[1.42,1.39,1.14]:0xffffff
  this.shadow(o,size*(rock?1.99:1.55))
  compose(mx,o.x,.055+Math.abs(pace)*.075*size,o.z,o.face,size)
  this.submit(type+'B',mx,tint)
  if(this.batches[type+'L']){
   for(const sign of [-1,1]){
    compose(local,sign*(rock?.305:.177),.597,0,0,1,1,sign*pace*.55)
    local.premultiply(mx);this.submit(type+'L',local,tint)
   }
  }
  if(this.batches[type+'A']){
   let attack=hero&&o.swing>0?(o.swing/.31-.5)*3.95:0
   compose(local,.443,1.136,0,attack,1,1,hero&&o.swing>0?-.24:pace*-.31)
   local.premultiply(mx);this.submit(type+'A',local,tint)
  }
 }
 resize(){
  this.w=Math.max(1,innerWidth);this.h=Math.max(1,innerHeight)
  const dpr=Math.min(devicePixelRatio||1,this.settings.high?1.75:1)
  this.el.width=this.w*dpr;this.el.height=this.h*dpr
  this.ctx.setTransform(dpr,0,0,dpr,0,0)
  this.u=Math.max(this.h/21,Math.min(this.w/14.5,this.h/15.75))
  this.hw=this.w/this.u/2;this.hh=this.h/this.u/2
  if(this.gl){
   this.gl.setPixelRatio(dpr);this.gl.setSize(this.w,this.h,false)
   Object.assign(this.camera,{left:-this.hw,right:this.hw,top:this.hh,bottom:-this.hh})
   this.camera.updateProjectionMatrix()
  }
 }
 x(a){return (a-this.cx)*this.u+this.w*.5}
 y(b,h=0){return ((b-this.cz)*sy-h*cy)*this.u+this.h*.5}
 visible(o,pad=2){return Math.abs(o.x-this.cx)<this.hw+pad&&Math.abs(o.z-this.cz)<this.hh/sy+pad}
 draw(g,dt){
  this.g=g
  const p=g.p,c=this.ctx,u=this.u,t=g.t
  const follow=t<.15?1:1-Math.exp(-dt*12)
  this.cx+=(p.x-this.cx)*follow;this.cz+=(p.z-.54-this.cz)*follow
  c.clearRect(0,0,this.w,this.h)
  const sceneProps=this.world.filter(o=>this.visible(o,5)&&(this.settings.high||o.name!=='grass'||o.size>.92))
  const mobs=g.mobs.filter(o=>this.visible(o,3)),items=g.items.filter(o=>this.visible(o))
  if(this.gl)try{
   this.camera.position.set(this.cx,sy*44,this.cz+cy*44);this.camera.lookAt(this.cx,0,this.cz)
   for(const b of Object.values(this.batches))b.count=0
   for(const o of sceneProps){
    const tall=o.name==='pine'||o.name==='oak'||o.name==='arch'
    const range=Math.hypot((o.x-p.x)*1.3,o.z-p.z-(tall?1.8:.35))
    const fade=tall?Math.max(.09,Math.min(1,(range-2.2)*.55)):Math.max(.2,Math.min(1,range-.25))
    const size=o.size*fade
    this.submit(o.name,compose(mx,o.x,0,o.z,o.a,size))
    if(o.name!=='grass')this.shadow(o,(tall?3.4:o.name==='boulder'?2.4:1.28)*size)
   }
   for(const o of items){
    const isXp=o.kind==='xp',h=.37+.096*Math.sin(4*t+o.x)
    this.submit('jewel',compose(mx,o.x,h,o.z,t*2,isXp?.26:.42,isXp?.26:.42,0,0,.53),isXp?0x54f1ff:o.kind==='heal'?0xff403c:0xc881ff)
   }
   for(const o of mobs)this.character(o,o.model,this.modelSize(o))
   for(const o of g.helpers)this.character(o,'ally',.66)
   this.character(p,'h'+g.hero,1.13)
   for(const b of Object.values(this.batches)){b.visible=b.count>0;if(b.visible){b.instanceMatrix.needsUpdate=true;b.instanceColor.needsUpdate=true}}
   this.gl.render(this.scene,this.camera)
  }catch(error){console.warn('Программная отрисовка',error);this.gl=null}
  if(!this.gl)softwareScene(this,sceneProps,mobs,items)
  this.paintFX(sceneProps,mobs,items)
 }
 modelSize(o){return o.boss?(o.id===15?1.72:1.51):o.id===3||o.id===7||o.id===11?.99:.83}
 glow(x,y,r,col,alpha=.6){
  const c=this.ctx,grad=c.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col);grad.addColorStop(1,col+'00')
  c.globalAlpha=alpha;c.globalCompositeOperation='lighter';c.fillStyle=grad;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
 ellipse(x,y,r,stroke,fill=null,width=1.5){
  const c=this.ctx;c.beginPath();c.ellipse(x,y,r,r*sy,0,0,tau)
  if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
 }
 paintFX(props,mobs,items){
  const c=this.ctx,u=this.u,g=this.g,p=g.p,t=g.t,px=this.x(p.x),py=this.y(p.z)
  const X=o=>this.x(o.x),Y=(o,h=0)=>this.y(o.z,h)
  c.lineCap='round'
  c.strokeStyle='#7edce797';c.lineWidth=2;c.strokeRect(this.x(-limit),this.y(-limit),limit*2*u,limit*2*u*sy)
  for(const o of props)if((o.name==='torch'||o.name==='crystal')&&dist(o,p)>1.4){
   const fire=o.name==='torch',x=X(o),y=Y(o,(fire?1.64:.64)*o.size),r=(1.03+.086*Math.sin(o.z+t*9))*u*o.size
   this.glow(x,y,r*1.65,fire?'#ff8b21':'#914fff',.4)
   this.glow(x,y,r*.54,fire?'#ffbf35':'#c783ff',.99)
   if(fire){
    c.fillStyle='#ffec98';c.beginPath();c.ellipse(x,y,r*.096,r*.18,Math.sin(t*7)*.23,0,tau);c.fill()
    for(let i=0;i<4;i++){const f=(t*1.2+i*.26)%1;c.fillRect(x+r*.16*Math.sin(i+f*6),y-r*(.2+f*.79),r*.04,r*.054)}
   }
  }
  for(const o of items){
   const x=X(o),y=Y(o,.37+.096*Math.sin(4*t+o.x)),xp=o.kind==='xp',col=xp?'#53dcff':o.kind==='heal'?'#ff5647':'#ce86ff'
   this.glow(x,y,u*(xp?.56:1),col,.64)
   c.fillStyle=xp?'#b8ffff':'#ffffff';c.save();c.translate(x,y)
   if(xp){c.rotate(.7854);c.fillRect(-u*.057,-u*.057,u*.114,u*.114)}
   else {c.font='bold '+Math.max(14,.46*u)+'px sans-serif';c.textAlign='center';c.fillText(o.kind==='heal'?'+':'✦',0,4)}
   c.restore()
  }
  for(const z of g.areas){
   const a=z.left/z.span,x=X(z),y=Y(z),r=z.r*u
   if(z.kind==='danger'||z.kind==='meteor'){
    if(z.kind==='meteor')c.setLineDash([6,6]);this.ellipse(x,y,r,z.c,z.c+'24',2);c.setLineDash([])
    this.ellipse(x,y,r*(1-a),z.c,z.c+'41',1)
    if(z.kind==='meteor')this.glow(x,y-r*a*2,.45*u,z.c,.93)
   }else{
    this.ellipse(x,y,r,z.c+'a0',z.c+'24')
    for(let j=0;j<7;j++){
     let f=t*2+j*.8976
     this.glow(x+Math.sin(f)*r*.69,y+Math.cos(f)*r*sy*.69,.49*u,z.c,.4)
    }
    if(z.kind==='pull')this.ellipse(x,y,.4*u,z.c,'#0e061c')
   }
  }
  this.ellipse(px,py,.83*u,'#ffe19fac',null,1.6)
  this.ellipse(px,py,.94*u,'#faca6947',null,1)
  for(const s of g.loadout)if(s.id===0||s.id===5){
   const n=s.id===0?3+Math.floor(s.lv/3):2
   for(let j=0;j<n;j++){
    const a=t*(s.id===0?4.7:-3.3)+j*tau/n,r=(s.id===0?2.16:1.55)+s.lv*.14
    const o=pos(p,a,r),col=skills[s.id][4]
    this.glow(X(o),Y(o,.48),.54*u,col)
    c.save();c.translate(X(o),Y(o,.48));c.rotate(-a);c.fillStyle=col;c.beginPath();c.moveTo(.4*u,0);c.lineTo(0,-.13*u);c.lineTo(-.39*u,0);c.lineTo(0,.13*u);c.fill();c.restore()
   }
  }
  for(const b of g.shots){
   const x=X(b),y=Y(b,.72),n=pos(b,b.a,-.72),r=u*(b.kind===-1?.17:.12)
   c.strokeStyle=b.c;c.lineWidth=r*.72;c.beginPath();c.moveTo(X(n),Y(n,.72));c.lineTo(x,y);c.stroke()
   this.glow(x,y,4.2*r,b.c,.81);c.fillStyle=b.kind===-1?'#ff4a38':'#fff3cd'
   c.beginPath();c.arc(x,y,r,0,tau);c.fill();if(b.kind===-1){c.strokeStyle='#ffdfa8';c.lineWidth=1;c.stroke()}
  }
  for(const f of g.fx){
   if(!this.visible(f,4))continue
   const x=X(f),y=Y(f),a=f.left/f.life,r=f.r*u
   c.save();c.globalAlpha=Math.min(1,a*2);c.strokeStyle=f.color;c.fillStyle=f.color
   if(f.type==='slash'||f.type==='ring'){
    c.translate(x,y-(f.type==='slash'?.46*u:0));c.scale(1,sy)
    const start=f.type==='ring'?0:Math.PI*.5-f.a-f.arc*.5,end=f.type==='ring'?tau:start+f.arc
    const rad=r*(f.type==='ring'?1-a*.85:.99-.15*a)
    c.globalAlpha=a*.26;c.beginPath();c.arc(0,0,rad,start,end);c.arc(0,0,rad*.58,end,start,true);c.fill()
    c.globalAlpha=a;c.lineWidth=Math.max(1.7,u*.129*a)
    c.beginPath();c.arc(0,0,rad,start,end);c.stroke()
    c.lineWidth=1.6;c.strokeStyle='#fffee6';c.beginPath();c.arc(0,0,rad*.928,start,end);c.stroke()
   }else if(f.type==='burst'){
    for(let j=0;j<9;j++){let v=r*(1-a)*(1+.29*Math.sin(j*13));c.fillRect(x+Math.sin(j*2.4)*v,y+Math.cos(j*2.4)*v*sy-.48*u,u*.111,u*.111)}
   }else if(f.type==='line'){
    const dx=this.x(f.tx)-x,dy=this.y(f.tz)-y
    c.lineWidth=u*.108;c.beginPath();c.moveTo(x,y-.6*u)
    for(let j=1;j<=6;j++)c.lineTo(x+dx*j/6,y+dy*j/6-.6*u+(j<6&&f.zig?Math.sin(j*8)*u*.27:0))
    c.stroke();c.lineWidth=1.55;c.strokeStyle='#fff9eb';c.stroke()
   }else if(f.type==='text'&&this.settings.numbers){
    const Y=y-(1.26+(1-a)*.86)*u,X=x+u*f.offset
    c.font='bold '+Math.max(12,Math.min(22,(f.crit?.5:.349)*u))+'px Manrope,sans-serif';c.textAlign='center'
    c.lineWidth=3;c.strokeStyle='#141423bb';c.strokeText(f.text,X,Y);c.fillText(f.text,X,Y)
   }
   c.restore()
  }
  for(const m of mobs){
   const x=X(m),y=Y(m,(m.id===15?3:m.id===2||m.id===8||m.id===9?1.27:2.26)*this.modelSize(m))
   if(m.hp<m.max&&!m.boss&&m.hp>0){
    c.fillStyle='#140d13';c.fillRect(x-u*.42,y,u*.84,4);c.fillStyle='#fc5e4d';c.fillRect(x-u*.42,y,u*.84*m.hp/m.max,3)
   }
  }
  if(this.settings.high){
   for(let i=0;i<68;i++){
    const x=(i*173.6+Math.sin(t*.51+i)*22+this.w*3-this.cx*8)%this.w
    const y=((i*591.71-t*9-this.cz*8)%this.h+this.h)%this.h
    c.fillStyle=i%3?'#8be2ca77':'#f9ce79ad';c.fillRect(x,y,1.89,2.1)
   }
  }
  const target=g.mobs.find(o=>o.boss&&o.hp>0)
  if(target){
   const dx=X(target)-this.w/2,dy=Y(target)-this.h/2
   const ratio=Math.max(Math.abs(dx)/(this.w*.5-23),Math.abs(dy)/(this.h*.5-32))
   if(ratio>1){
    c.save();c.translate(this.w*.5+dx/ratio,this.h*.5+dy/ratio);c.rotate(Math.atan2(dy,dx))
    c.fillStyle='#ffae56';c.strokeStyle='#270b05';c.lineWidth=2;c.beginPath();c.moveTo(13,0);c.lineTo(-8,-9);c.lineTo(-4,0);c.lineTo(-8,9);c.closePath();c.stroke();c.fill();c.restore()
   }
  }
  const v=c.createRadialGradient(this.w*.5,this.h*.5,this.h*.24,this.w*.5,this.h*.5,Math.hypot(this.w,this.h)*.54)
  v.addColorStop(0,'#00000000');v.addColorStop(1,p.immune>.4?'#cc120da0':'#03101cbb');c.fillStyle=v;c.fillRect(0,0,this.w,this.h)
 }
}
