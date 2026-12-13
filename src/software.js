// Orthographic CPU rasterization of the same low-poly meshes on browsers without WebGL2.
// Cache small views by orientation and pose. Shading and a depth buffer are evaluated per view.
import {actor,prop} from './models.js'
import {tau} from './game.js'

const pitch=.89,sy=Math.sin(pitch),cy=Math.cos(pitch)
const cache=new Map(),assets=new Map()
const scaleChannel=x=>Math.round(Math.min(255,255*Math.pow(x,1/2.2)))
const staticSizes={grass:1.9,oak:6.4,pine:6.3,arch:6.3,torch:2.8,crystal:2.3,boulder:3.1,pillar:3.4,grave:2.3}
let usage=0
function bake(name,angle,pace,swing){
 const isProp=!!staticSizes[name],hero=name[0]==='h'
 if(!assets.has(name))assets.set(name,isProp?{body:prop(name)}:actor(name))
 const model=assets.get(name),wide=staticSizes[name]|| (hero?4.7:3.2)
 const res=isProp?(name==='grass'?40:63):hero?86:56
 const side=Math.ceil(wide*res),ox=side>>1,oy=Math.floor(side*(isProp?.714:.68))
 const el=document.createElement('canvas');el.width=el.height=side
 const ctx=el.getContext('2d'),img=ctx.createImageData(side,side),rgb=img.data
 const depth=new Float32Array(side*side).fill(-100)
 const C=Math.cos(angle),S=Math.sin(angle)
 function piece(mesh,tx=0,ty=0,tz=0,xrot=0,yrot=0){
  const co=mesh.attributes.color.array,vert=mesh.attributes.position.array
  const ca=Math.cos(xrot),sa=Math.sin(xrot),cb=Math.cos(yrot),sb=Math.sin(yrot)
  const X=[],Y=[],Z=[]
  for(let i=0;i<vert.length;i+=9){
   for(let j=0;j<3;j++){
    const k=i+j*3,dx=vert[k],dy=vert[k+1],dz=vert[k+2],z0=dz*ca+dy*sa
    const x=dx*cb+z0*sb+tx,y=dy*ca-dz*sa+ty,z=z0*cb-dx*sb+tz
    const wx=x*C+z*S,wz=z*C-x*S
    X[j]=ox+wx*res;Y[j]=oy+(wz*sy-y*cy)*res;Z[j]=y*sy+wz*cy
   }
   const x0=X[0],y0=Y[0],dx1=X[1]-x0,dy1=Y[1]-y0,dx2=X[2]-x0,dy2=Y[2]-y0
   const D=dx1*dy2-dy1*dx2
   if(D>-.001)continue
   const dz1=Z[1]-Z[0],dz2=Z[2]-Z[0]
   const nx=(dy1*dz2-dy2*dz1)*res,ny=(dz1*dx2-dz2*dx1)*res,nz=D
   const length=Math.hypot(nx,ny,nz)||1
   const L=Math.max(0,(-.57*nx-.65*ny-.5*nz)/length)
   const R=Math.max(0,(.58*nx-.81*ny+.09*nz)/length)
   const amb=isProp?.47:hero?.85:.69
   const cr=scaleChannel(co[i]*(amb+1.12*L+.32*R)),cg=scaleChannel(co[i+1]*(amb+.92*L+.78*R)),cb2=scaleChannel(co[i+2]*(amb+.85*L+1.24*R))
   const minX=Math.max(0,Math.floor(Math.min(...X))),maxX=Math.min(side-1,Math.ceil(Math.max(...X)))
   const minY=Math.max(0,Math.floor(Math.min(...Y))),maxY=Math.min(side-1,Math.ceil(Math.max(...Y)))
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const a=((x-x0)*dy2-(y-y0)*dx2)/D,b=((y-y0)*dx1-(x-x0)*dy1)/D
    if(a<-.00001||b<-.00001||a+b>1.00001)continue
    const z=Z[0]+a*dz1+b*dz2,k=y*side+x
    if(z<depth[k])continue
    depth[k]=z;rgb[4*k]=cr;rgb[4*k+1]=cg;rgb[4*k+2]=cb2;rgb[4*k+3]=255
   }
  }
 }
 piece(model.body)
 if(model.leg)for(const s of [-1,1])piece(model.leg,s*(name==='ent'||name==='stone'?.305:.177),.597,0,s*pace*.55)
 if(model.arm)piece(model.arm,.443,1.136,0,swing?-.24:-pace*.31,swing)
 let l=side,r=0,t=side,b=0
 for(let y=0;y<side;y++)for(let x=0;x<side;x++)if(rgb[(y*side+x)*4+3]){
  l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 }
 el.width=Math.max(1,r-l+1);el.height=Math.max(1,b-t+1);ctx.putImageData(img,-l,-t)
 return {el,x:(ox-l)/res,y:(oy-t)/res,w:el.width/res,h:el.height/res,pixels:el.width*el.height}
}
function sprite(ctx,name,x,y,s,a,walk=0,attack=0){
 const steps=staticSizes[name]?name==='arch'?32:4:name[0]==='h'?24:12
 const dir=(Math.round(a*steps/tau)+steps)%steps
 const pace=Math.round(walk),swing=Math.round(attack*2)*.5
 const id=[name,dir,pace,swing].join('/')
 let im=cache.get(id)
 if(!im){
  im=bake(name,dir*tau/steps,pace,swing)
  usage+=im.pixels
  while(usage>8000000&&cache.size){const key=cache.keys().next().value;usage-=cache.get(key).pixels;cache.delete(key)}
 }else cache.delete(id)
 cache.set(id,im)
 ctx.drawImage(im.el,x-im.x*s,y-im.y*s,im.w*s,im.h*s)
}
export function softwareScene(view,props,mobs,items){
 const c=view.ctx,g=view.g,u=view.u,w=u*18
 const x=o=>view.x(o.x),y=o=>view.y(o.z)
 c.fillStyle='#173138';c.fillRect(0,0,view.w,view.h)
 if(view.floor.naturalWidth)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const left=view.x(i*18-9),top=view.y(j*18-9)
  if(left>view.w||top>view.h||left+w<0||top+w*sy<0)continue
  c.save();c.translate(left+(i%2?w:0),top+(j%2?w*sy:0));c.scale(i%2?-1:1,j%2?-1:1)
  c.drawImage(view.floor,0,0,w+1,w*sy+1);c.restore()
 }
 c.fillStyle='#06152126';c.fillRect(0,0,view.w,view.h)
 c.drawImage(view.mandala,view.x(-4.8),view.y(-4.8),u*9.6,u*9.6*sy)
 const list=[]
 for(const o of props){
  const tall=['pine','oak','arch'].includes(o.name)
  const range=Math.hypot((o.x-g.p.x)*1.3,o.z-g.p.z-(tall?1.8:.35))
  const fade=tall?Math.max(.09,Math.min(1,(range-2.2)*.55)):Math.max(.2,Math.min(1,range-.25))
  const s=o.size*fade*u
  if(o.name!=='grass')view.ellipse(x(o),y(o),s*(tall?1.54:o.name==='boulder'?1.1:.67),null,'#03141e78')
  list.push({o,s,name:o.name,a:o.a})
 }
 for(const o of items){
  const X=x(o),Y=view.y(o.z,.37+.096*Math.sin(4*g.t+o.x)),s=u*.19
  c.fillStyle=o.kind==='heal'?'#ff5257':o.kind==='xp'?'#48f1ff':'#bc70ff'
  c.beginPath();c.moveTo(X,Y-s);c.lineTo(X+s*.69,Y);c.lineTo(X,Y+s);c.lineTo(X-s*.69,Y);c.fill()
 }
 for(const o of [...mobs,...g.helpers,g.p]){
  const hero=o===g.p,s=u*(hero?1.13:o.model?view.modelSize(o):.66)
  view.ellipse(x(o),y(o),s*.75,null,'#02081094')
  const walk=Math.sin(o.walk)*(hero?o.move:1)
  list.push({o,s,name:hero?'h'+g.hero:o.model||'ally',a:o.face,walk,swing:o.swing?(o.swing/.31-.5)*3.95:0})
 }
 list.sort((a,b)=>a.o.z-b.o.z)
 for(const {o,s,name,a,walk,swing} of list){
  if(o.hit>0)c.filter='brightness(1.7)'
  sprite(c,name,x(o),y(o)-(walk?Math.abs(walk)*s*.075:0),s,a,walk,swing)
  if(o.hit>0)c.filter='none'
 }
}
