import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tau} from './game.js'

const v=new T.Vector3(),w=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),m=new T.Matrix4(),euler=new T.Euler()
const form={
 cube:new T.BoxGeometry(),stone:new T.DodecahedronGeometry(.5),gem:new T.OctahedronGeometry(.5),leaf:new T.IcosahedronGeometry(.5),
 post:new T.CylinderGeometry(.42,.52,1,7),cone:new T.ConeGeometry(.5,1,7),hex:new T.CylinderGeometry(.5,.5,1,8)
}
const shapes={}
for(const [name,obj] of Object.entries(form)){let g=obj.index?obj.toNonIndexed():obj;g.deleteAttribute('uv');g.computeVertexNormals();shapes[name]=g}
let parts=[]
function bit(type,c,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0){
 const g=shapes[type].clone()
 m.compose(v.set(x,y,z),typeof rx==='number'?q.setFromEuler(euler.set(rx,ry,rz)):rx,w.set(sx,sy,sz))
 g.applyMatrix4(m)
 const co=new T.Color(c),ar=new Float32Array(g.attributes.position.count*3)
 for(let i=0;i<ar.length;i+=3)co.toArray(ar,i)
 g.setAttribute('color',new T.BufferAttribute(ar,3));parts.push(g)
}
function rod(c,d,x,y,z,X,Y,Z,type='post'){
 const dir=v.set(X-x,Y-y,Z-z),len=dir.length()
 q.setFromUnitVectors(up,dir.normalize())
 bit(type,c,(x+X)/2,(y+Y)/2,(z+Z)/2,d,len,d,q)
}
function done(){const g=mergeGeometries(parts);parts=[];return g}
export const gold=0xf5b84b,steel=0x657996,night=0x172134,bone=0xe7d6b7,red=0xc3202e
export function actor(model){
 const h=Number(model[1]),hero=model.startsWith('h'),knight=h===0, mage=h===1, hunt=h===2, necro=h===3,rogue=h===4
 const rock=model==='stone',ent=model==='ent',demon=model==='demon',bug=['mite','spider','boom'].includes(model),ally=model==='ally'
 const ghost=['ghost','cult','mage'].includes(model),dark=model==='dark',ghoul=model==='ghoul'
 const robe=hero?[red,0x235acc,0x29855a,0x115e61,0x8233aa][h]:ally?0x2ad5b2:ent?0x586837:rock?0x65718c:bug?0x442241:demon?0x8c1f3a:dark?0x53304b:ghoul?0x769669:model==='ghost'?0x628699:0x73235a
 const armor=hero?(knight?steel:robe):rock?0x686781:ent?0x754c35:ghost?0x392952:demon?0x772743:ghoul?0x627560:dark?0x30324a:bug?0x35203e:bone
 const trim=hero?gold:ally?0x75ffdd:rock?0xff653e:ent?0xff953b:dark?0xe36758:0x9f7471
 const eyes=hero?(necro?0x6fffbe:0xffe786):ally?0x52ffce:0xff3527
 if(bug){
  bit('stone',model==='boom'?0xe5312f:armor,0,.49,-.18,.88,.86,1)
  bit('leaf',0x663158,0,.43,.28,.7,.62,.56)
  bit('gem',model==='mite'?0xddf066:0xfe4260,0,.88,-.2,.36,.19,.4)
  for(const s of [-1,1]){
   bit('stone',eyes,s*.135,.52,.535,.18,.16,.115)
   rod(bone,.105,s*.17,.43,.45,s*.15,.22,.59,'cone')
   for(let j=0;j<3;j++){
    const a=(j-1)*.42
    rod(armor,.12,s*.28,.42,a*.5,s*.66,.57,a)
    rod(0x282132,.145,s*.66,.57,a,s*.8,.02,a*1.45,'cone')
   }
  }
  return {body:done()}
 }
 if(ent||rock){
  bit('stone',armor,0,1.08,0,1.15,1.49,.88)
  bit('stone',robe,0,1.72,.1,.87,.8,.8)
  bit('cube',night,0,1.7,.45,.6,.16,.08)
  bit('gem',trim,0,1.15,.42,.33,.64,.18)
  for(const s of [-1,1]){
   bit('stone',armor,s*.66,1.33,0,.72,.86,.98)
   bit('stone',robe,s*.76,.79,.19,.62,.8,.72)
   bit('cube',0xff9948,s*.14,1.71,.51,.19,.08,.04,0,0,s*.27)
   if(ent){
    rod(armor,.23,s*.28,1.71,0,s*.72,2.38,-.1)
    rod(armor,.12,s*.72,2.38,-.1,s*.57,2.84,-.13,'cone')
    rod(armor,.14,s*.6,2.2,-.08,s*1.22,2.43,.04,'cone')
    for(let i=0;i<4;i++)bit('leaf',i%2?0x516331:0x99432a,s*(.42+.2*i),2.51+.16*Math.cos(i),-.17,.65,.49,.59)
   }else bit('gem',trim,s*.7,1.68,0,.27,.68,.26,0,0,-s*.44)
  }
 }else{
  const face=hero&&!knight?(necro?bone:hunt?0xf9cb94:0x282336):armor
  if(hero||ghost||dark||demon||ally||model==='archer'){
   bit('post',robe,0,.83,-.27,.91,1.12,.34,.3)
   bit('post',trim,0,.31,-.42,.952,.06,.36,.3)
   bit('hex',robe,0,1.23,0,.81,.21,.76,.14)
  }
  bit('post',hero?night:armor,0,.91,0,.67,.64,.53)
  bit('hex',trim,0,.74,0,.7,.105,.55)
  bit('gem',trim,0,1,.29,.26,.38,.09)
  if(ghost||mage||necro)bit('post',robe,0,.55,0,.86,.82,.72)
  if(hero||ghost||dark||model==='archer'){
   bit('stone',knight?steel:dark?armor:robe,0,1.66,-.045,.92,.89,.87)
   if(!knight)bit('cone',robe,0,1.99,-.19,.75,.49,.67,-.39)
  }
  bit('stone',face,0,1.56,.095,.75,.76,.68)
  if(knight||dark){
   bit('post',armor,0,1.69,.06,.83,.49,.83)
   bit('hex',trim,0,1.78,.06,.849,.065,.849)
   bit('gem',trim,0,1.81,.477,.155,.52,.07)
   bit('cone',armor,0,1.997,.06,.787,.29,.78)
   bit('cube',night,0,1.61,.39,.69,.15,.13)
  }else if(!hero&&!ghost&&!ghoul&&!demon){
   bit('cube',bone,0,1.34,.21,.4,.21,.23)
   for(let j=-1;j<2;j++)bit('cube',night,j*.09,1.32,.332,.027,.107,.04)
   for(let j=0;j<3;j++)bit('hex',bone,0,.86+j*.123,0,.72,.065,.58)
  }
  for(const s of [-1,1]){
   bit('stone',hero?knight?steel:robe:armor,s*.4,1.12,0,.45,.41,.58)
   if(hero||dark)bit('post',trim,s*.42,1.064,0,.44,.068,.51,0,0,s*.25)
   if(!hero||necro)bit('stone',night,s*.155,1.62,.38,.25,.232,.13)
   bit('cube',eyes,s*.152,1.63,.454,knight?.27:.119,.063,.043,0,0,s*.21)
   if(knight||demon||dark||necro){
    for(let j=0;j<(knight?3:1);j++)rod(knight?gold:necro?0xb3ae94:0xd9a072,.168,s*.34,1.63+j*.09,.03,s*(.63-j*.056),1.96+j*.17,-.28,'cone')
   }
   if(hunt)bit('stone',0xd16b28,s*.294,1.47,.24,.15,.5,.21)
  }
  if(mage)bit('cone',0xd5e2e8,0,1.29,.41,.49,.62,.38,Math.PI-.29)
  if(rogue)bit('post',0x251739,0,1.42,.21,.59,.22,.53)
  if(ghost||hero&&!knight)bit('gem',trim,0,1.935,.264,.198,.32,.14)
  if(knight||dark){bit('hex',night,-.52,.83,.28,.73,.18,.82,1.35);bit('hex',trim,-.52,.86,.37,.63,.1,.71,1.35);bit('gem',red,-.52,.89,.45,.38,.5,.15)}
 }
 const body=done()
 if(!ghost){
  bit('post',hero?night:armor,0,-.254,0,rock||ent?.42:hero?.262:.192,.49,.27)
  bit('cube',hero?steel:armor,0,-.5,.053,rock||ent?.45:.254,.214,.4)
  if(hero)bit('hex',gold,0,-.385,.01,.287,.06,.296)
 }
 const leg=!ghost?done():null
 if(!rock&&!ent){
  bit('post',hero?night:armor,0,-.17,.063,.22,.45,.22,-.28)
  bit('stone',hero?steel:armor,0,-.36,.163,.28,.27,.29)
  if(mage||necro||ghost){
   rod(0xbe8d49,.09,.08,-1,.19,.08,1.04,.24);bit('gem',necro?0x53ffac:mage?0x79deff:0xf850c2,.08,1.06,.24,.36,.57,.36)
  }else if(hunt||model==='archer'){
   for(let j=-2;j<2;j++)rod(gold,.078,0,-.28+j*.36,.53-.082*j*j,0,-.28+(j+1)*.36,.53-.082*(j+1)**2)
   rod(0xe6e1d3,.023,0,-1,.2,0,.44,.2)
  }else if(!ghoul&&!demon||rogue){
   const L=knight?1.52:rogue?.73:.95
   rod(trim,.1,0,-.46,.01,0,-.28,.53)
   rod(trim,.102,-.265,-.28,.47,.265,-.28,.47)
   bit('gem',hero?0xdefaff:ally?0x73ffcf:0xb49d9b,0,-.26+L*.149,.46+L*.46,.239,.138,L*1.32,-.31)
  }
 }
 return {body,leg,arm:parts.length?done():null}
}
export function randomSeed(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function prop(name){
 let rand=randomSeed(157)
 if(name==='pine'||name==='oak'){
  const bark=0x433846
  rod(bark,.72,0,0,0,-.18,2.4,.15)
  for(let i=0;i<6;i++)rod(bark,.48,0,.54,0,Math.sin(i)*1.13,.01,Math.cos(i)*1.13,'cone')
  if(name==='pine'){
   for(let j=0;j<4;j++){
    bit('cone',[0x103036,0x13433f,0x1b5451,0x256662][j],-.18,1.98+j*.89,.15,3.52-.57*j,2.73,3.33-.58*j,.06,j*.67,.03)
    for(let i=0;i<7;i++)bit('cone',j<2?0x194847:0x25605b,Math.sin(i*.898)*(1.13-.19*j)-.18,1.63+j*.89,Math.cos(i*.898)*(1.13-.19*j)+.15,.85-j*.14,1.72,.92-j*.153,Math.cos(i*.898)*-.73,0,Math.sin(i*.898)*.66)
   }
  }else{
   rod(bark,.57,-.18,2.36,.15,.25,3.9,.05)
   for(let i=0;i<8;i++){
    const x=Math.sin(i*2.39),z=Math.cos(i*2.39),y=1.5+i*.3
    rod(bark,.28,0,y,0,x*1.35,y+.5,z*1.35)
    rod(bark,.18,x*1.35,y+.5,z*1.35,x*1.78,y+1.62,z*1.78,'cone')
    rod(bark,.15,x*1.3,y+.5,z*1.3,x*2.16,y+.71,z*2.16,'cone')
    if(i>2)bit('leaf',i%2?0x185051:0x113942,x*1.45,y+1.41,z*1.45,2.45,1.52,2.25)
   }
  }
 }else if(name==='pillar'||name==='torch'||name==='arch'){
  const slate=0x495362
  for(const s of name==='arch'?[-1.85,1.85]:[0]){
   bit('cube',slate,s,.16,0,1.17,.32,1.19);bit('cube',0x72787d,s,.39,0,.98,.17,1)
   const top=name==='torch'?1.09:name==='pillar'?2.37:3.34
   bit('post',slate,s,top/2,0,.87,top,.84)
   bit('hex',0x9b7856,s,top-.24,0,.858,.105,.884)
   bit('cube',0x646973,s,top,0,.94,.21,.97)
   if(name==='torch'){
    bit('post',0x572f2a,s,1.28,0,.86,.24,.89,Math.PI)
    bit('hex',gold,s,1.408,0,.82,.055,.82)
    bit('gem',0xff7c21,s,1.73,0,.55,1.05,.48,.2)
    bit('gem',0xffd96b,s,1.59,.18,.38,.72,.36)
   }else{
    bit('gem',0x8bcfbb,s,top-.59,.376,.18,.36,.076)
    for(let j=0;j<6;j++)bit('leaf',0x33644a,s+rand()-.5,top+.13,rand()-.5,.54,.32,.54)
   }
  }
  if(name==='arch')for(let j=0;j<11;j++){const a=j*Math.PI/10;bit('cube',j===5?0x987558:0x5b626f,1.85*Math.cos(a),3.35+1.85*Math.sin(a),0,j===5?1.06:.68,.56,.84,0,0,a)}
 }else if(name==='grave'){
  bit('cube',0x6a7280,0,.61,0,.69,1.16,.33,0,0,.1)
  bit('stone',0x697683,-.045,1.14,0,.8,.68,.37)
  bit('gem',0x98bdbc,0,.86,.18,.29,.45,.04)
  bit('cube',0x46525c,0,.1,0,1.08,.24,.68)
 }else if(name==='boulder'){
  for(let i=0;i<4;i++){const a=i*2.2,s=.37+rand()*.78
   bit('stone',i%2?0x506478:0x3e4659,Math.sin(a)*.47,s*.23,Math.cos(a)*.48,s*1.6,s*1.4,s,0,a,a*.22)
   bit('leaf',0x2d5947,Math.sin(a)*.47,s*.68,Math.cos(a)*.48,s*1.48,s*.49,s)
  }
 }else if(name==='crystal'){
  for(let i=-1;i<2;i++)bit('gem',i===0?0x8f68f2:0xb49bff,i*.26,.48-Math.abs(i)*.27,0,.39,1.62-Math.abs(i)*.71,.37,.06,.12,-i*.45)
 }else if(name==='grass'){
  for(let j=0;j<15;j++){
   const x=rand()*1.5-.75,z=rand()-.5
   rod(j%3===0?0x458360:0x2d6553,.144,x,0,z,x*1.4,.16+rand()*.4,z*1.58,'cone')
   if(j===0||j===6){bit('post',bone,x,.147,z,.035,.28,.035);bit('stone',0xe57241,x,.31,z,.24,.14,.23)}
  }
 }
 return done()
}
export function forest(){
 const rng=randomSeed(4037),list=[]
 const add=(name,x,z,size=1,a=rng()*tau)=>list.push({name,x,z,size,a})
 add('arch',0,-8.5,1.07,0);add('arch',-17,12,1,.6);add('arch',14,-17,.92,-.45);add('arch',5,21,1,.1)
 for(let s of [-1,1]){
  add('torch',s*4.85,-3.6);add('torch',s*5.2,4.35)
  add('pillar',s*6.8,-4.82);add('grave',s*7.9,1.55)
  add('pine',s*9,-4.6,1.15);add('oak',s*10.4,4.46);add('crystal',s*6.5,2)
  add('boulder',s*7.72,-3.52);add('boulder',s*8.6,3.6)
  for(let i=-34;i<35;i+=1.84){
   for(let j=0;j<2;j++){
    const a=31+rng()*4,b=i+rng()
    add(rng()<.7?'pine':'oak',s*a,b,.83+rng()*.56)
    add(rng()<.7?'pine':'oak',b,s*a,.83+rng()*.56)
   }
  }
 }
 for(let i=0;i<820;i++){
  const x=rng()*59-29.5,z=rng()*59-29.5,d=Math.hypot(x,z)
  const name=i<65?(rng()<.54?'pine':'oak'):i<105?'pillar':i<174?'boulder':i<222?'grave':i<256?'torch':i<283?'crystal':'grass'
  if(d<(i<283?10.4:4.8))continue
  add(name,x,z,.59+rng()*.64)
 }
 return list
}
