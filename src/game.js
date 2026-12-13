import {heroes, skills, types, limit} from './data.js'
export const tau=Math.PI*2
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const pos=(p,a,r)=>({x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r})
const clamp=(x,n=limit)=>Math.max(-n,Math.min(n,x))
const roll=a=>a[Math.floor(Math.random()*a.length)]
export class Run {
 constructor(hero,minutes,perks,emit=()=>{}){
  this.hero=hero;this.duration=minutes*60;this.emit=emit
  const [, ,hp,speed,first]=heroes[hero]
  this.p={x:0,z:0,face:0,max:hp+perks[0]*10,speed:speed*(1+.03*perks[2]),power:1+.05*perks[1],pull:3.15+.5*perks[3],immune:0,swing:0,walk:0,move:0,regen:.16,haste:1,study:1}
  this.p.hp=this.p.max
  this.t=0;this.kills=0;this.coins=0;this.level=1;this.xp=0;this.need=5;this.uid=0
  this.gear=[];this.loadout=[];this.add(first)
  this.mobs=[];this.shots=[];this.items=[];this.areas=[];this.helpers=[];this.fx=[]
  this.spawnCD=0;this.bossIndex=0;this.bounty=0;this.state='play';this.options=[]
  for(let i=0;i<9;i++)this.spawn(i%3===0?2:0,tau*i/9,4.7+Math.random()*4.6)
 }
 add(id){
  const s=this.loadout.find(v=>v.id===id)
  if(s){s.lv=Math.min(8,s.lv+1);s.cd=0}
  else if(this.loadout.length<6)this.loadout.push({id,lv:1,cd:0})
 }
 spawn(id,ang=Math.random()*tau,r=13+Math.random()*4){
  const [hp,speed,damage,radius,model,name,range]=types[id],boss=id>=12
  let at=pos(this.p,ang,boss?9:r)
  for(let i=0;i<12&&(Math.abs(at.x)>limit||Math.abs(at.z)>limit);i++)at=pos(this.p,ang+(i+1)*.52,boss?9:r)
  at.x=clamp(at.x);at.z=clamp(at.z)
  const k=this.t/this.duration
  const max=Math.round(hp*(boss?(this.duration<900?.60:1):(1+k*1.45)*(1+k*k*1.2)))
  const e={...at,id,uid:++this.uid,hp:max,max,speed:speed*(boss?1:(.9+Math.random()*.2+k*.32)),damage,r:radius,model,name,range,boss,face:0,cd:1+Math.random()*(boss?.3:2),hit:0,slow:0,stun:0,walk:Math.random()*6}
  this.mobs.push(e);if(boss)this.emit('boss',name)
 }
 nearest(o,range=Infinity,seen=[]){
  let ans=null
  for(const m of this.mobs){if(m.hp<=0||seen.includes(m.uid))continue
   const d=dist(m,o)-m.r
   if(d<range){ans=m;range=d}
  }return ans
 }
 effect(type,at,color,r=.4,life=.3,extra={}){
  if(this.fx.length<190||type==='slash')this.fx.push({type,x:at.x,z:at.z,color,r,left:life,life,...extra})
 }
 hit(e,dmg,color,force=0){
  if(e.hp<=0||this.state!=='play')return
  const crit=Math.random()<.08,amt=Math.round(dmg*this.p.power*(crit?1.7:1))
  e.hp-=amt;e.hit=.115
  this.effect('text',e,crit?'#ffcd65':'#fff4d8',1,.6,{text:String(amt),crit,offset:Math.random()-.5})
  if(force&&!e.boss){const q=pos(e,angle(this.p,e),force);e.x=clamp(q.x);e.z=clamp(q.z)}
  if(e.hp>0)return
  this.kills++;this.effect('burst',e,color,e.boss?2:.65,.37)
  if(this.kills%20===0)this.coins++
  if(e.id===15){this.coins+=25;this.finish(true);return}
  if(e.boss){this.bounty++;this.coins+=10;this.p.hp=Math.min(this.p.max,this.p.hp+25);this.gather=true}
  else{
   const kind=Math.random()<.038?'heal':Math.random()<.014?'magnet':'xp'
   const value=(e.id>=7?3:e.id>=3?2:1)
   const item={x:e.x,z:e.z,kind,value}
   if(this.items.length<240||kind!=='xp')this.items.push(item)
   else {const v=this.items.find(i=>i.kind==='xp');if(v){v.value+=value;v.x=e.x;v.z=e.z}}
  }
 }
 hurt(value){
  const p=this.p
  if(p.immune>0||this.state!=='play')return
  const shield=this.loadout.find(s=>s.id===5)
  const damage=Math.round(value*(shield?(shield.lv===8?.65:.92-.02*shield.lv):1))
  p.hp=Math.max(0,p.hp-damage);p.immune=.66;this.emit('hurt')
  if(!p.hp)this.finish(false)
 }
 finish(won){if(this.state==='play'){this.state=won?'won':'lost';this.emit('finish',won)}}
 aoe(o,r,d,c,force=0,stun=0,slow=0){
  for(const m of this.mobs)if(m.hp>0&&dist(m,o)<r+m.r){
   this.hit(m,d,c,force);m.slow=Math.max(m.slow,m.boss?slow*.65:slow);m.stun=Math.max(m.stun,m.boss?stun*.18:stun)
  }
 }
 zone(o,r,kind,d,c,time,delay=0){
  this.areas.push({x:o.x,z:o.z,r,kind,d,c,left:time,span:time,delay,cd:0})
 }
 shoot(o,a,kind,speed,d,c,pierce=1,life=1.35,lv=1){
  this.shots.push({x:o.x,z:o.z,a,kind,speed,d,c,pierce,life,lv,seen:[]})
 }
 cast(s){
  const i=s.id,l=s.lv,u=l===8,p=this.p,near=this.nearest(p,13)
  if(!near)return .14
  const [, ,cd,base,c]=skills[i],d=base*(1+.23*(l-1)),a=angle(p,near),r=dist(p,near)-near.r
  const count=1+Math.floor((l-1)/3),fan=(n,spread,speed,pierce)=>{for(let j=0;j<n;j++)this.shoot(p,a+spread*(j-(n-1)*.5),i,speed,d,c,pierce,1.3,l)}
  if([0,5,7,10,4].includes(i)){
   const size=({0:2.55,5:1.9,7:3.25,10:4.2,4:4.45})[i]+.15*l+(u&&[0,4].includes(i)?1.8:0)
   if(r>size)return .045
   if(i===7){
    const arc=u?tau:Math.PI*1.15
    p.face=a;p.swing=.31
    for(const e of this.mobs)if(dist(p,e)<size+e.r&&Math.cos(a-angle(p,e))>=Math.cos(arc/2))this.hit(e,d,c,.23)
    this.effect('slash',p,c,size,.29,{a,arc})
   }else{
    this.aoe(p,size,d,c,i===4?1.9:0,u&&[4,10].includes(i)?1.6:0,i===10?1.9:0)
    this.effect('ring',p,c,size,i===0?.19:.45)
   }
  }else if(i===1)fan(3+count+(u?4:0),.145,14,u?50:2+count)
  else if(i===2){let n=(2+count)*(u?2:1);for(let j=0;j<n;j++)this.shoot(p,a+j*tau/n,i,10,d,c,30,1.55,l)}
  else if(i===3){for(let j=0;j<count+1;j++){let target=this.mobs[(j+this.mobs.indexOf(near))%this.mobs.length];this.shoot(p,angle(p,target),i,17,d,c,u?35:1,1.15,l)}}
  else if(i===6||i===9){
   let target=near,last=p,seen=[]
   for(let j=0;j<(2+l+(i===9?2:0))*(i===9&&u?2:1)&&target;j++){
    this.effect('line',last,c,.08,.23,{tx:target.x,tz:target.z,zig:i===9})
    this.hit(target,d,c);if(i===6&&u)target.stun=target.boss?.1:.55
    seen.push(target.uid);last=target;target=this.nearest(last,4.6,seen)
   }
  }else if(i===8)fan(count,.28,10,1)
  else if(i===11){for(let j=0;j<count+1+(u?3:0);j++)this.zone(j?roll(this.mobs):near,2+.12*l,'meteor',d,c,.6+j*.11)}
  else if(i===12)this.zone(near,2.75+l*.14,'toxin',d,c,u?6:3)
  else if(i===13)this.zone(near,u?5.5:3.45,'pull',d*(u?2:1),c,2.7)
  else if(i===14){let n=(6+l)*(u?2:1);for(let j=0;j<n;j++)this.shoot(p,a+j*tau/n,i,8,d,c,8,1.45,l)}
  else if(i===15){while(this.helpers.length<2+Math.floor(l/2)+(u?3:0))this.helpers.push({...pos(p,Math.random()*tau,1),face:0,cd:0,walk:0})}
  if(i===this.loadout[0].id){if(!p.swing)p.face=a;this.emit('cast',i)}
  return cd*(1-.042*(l-1))*p.haste
 }
 attack(e){
  const p=this.p
  if(e.boss||e.id===6||e.id===10||e.id===9){
   const n=e.id===15?6:e.boss?3:e.id===10?2:1
   for(let j=0;j<n;j++)this.zone(e.id===9?e:j?pos(p,tau*j/n+this.t,3.2):p,e.id===15?2.3:1.7,'danger',e.damage,'#ff484b',1.48+j*.12)
   if(e.id===9)e.hp=0
  }
  if(e.id===4||e.boss){
   let n=e.boss?9:1
   for(let j=0;j<n;j++)this.shoot(e,e.face+tau*j/n,-1,e.boss?4.3:5.7,e.damage,'#ff5539',1,3.4)
  }
 }
 updateAreas(dt){
  for(const z of this.areas){
   z.left-=dt;z.cd-=dt
   if(z.kind==='danger'||z.kind==='meteor'){
    if(z.left<=0){
     if(z.kind==='danger'){if(dist(z,this.p)<z.r)this.hurt(z.d)}
     else this.aoe(z,z.r,z.d,z.c)
     this.effect('burst',z,z.c,z.r,.4);this.effect('ring',z,z.c,z.r,.3)
    }
   }else{
    if(z.kind==='pull')for(const e of this.mobs)if(!e.boss&&dist(z,e)<z.r&&dist(z,e)>.3)Object.assign(e,pos(e,angle(e,z),dt*4))
    if(z.cd<=0){this.aoe(z,z.r,z.d,z.c);z.cd=.4}
   }
  }
  this.areas=this.areas.filter(z=>z.left>0)
 }
 updateShots(dt){
  for(const b of this.shots){
   b.life-=dt
   if(b.kind===2){b.a=b.life>.8?b.a+dt*.88:angle(b,this.p);if(b.life<.8&&dist(b,this.p)<.4)b.life=0}
   Object.assign(b,pos(b,b.a,b.speed*dt))
   if(b.kind===-1){
    if(dist(b,this.p)<.57){this.hurt(b.d);b.life=0}
   }else for(const e of this.mobs){
    if(e.hp<=0||b.seen.includes(e.uid)||dist(e,b)>e.r+.24)continue
    if(b.kind===8){
     this.aoe(b,1.85+b.lv*.1,b.d,b.c);this.effect('burst',b,b.c,1.65,.33)
     if(b.lv===8)this.zone(b,2.5,'burn',b.d*.4,b.c,2.45)
    }else this.hit(e,b.d,b.c)
    b.seen.push(e.uid);if(--b.pierce<=0){b.life=0;break}
   }
  }this.shots=this.shots.filter(b=>b.life>0)
 }
 drops(dt){
  const p=this.p
  for(const v of this.items){
   if(this.gather)v.attract=true
   let d=dist(p,v)
   if(d<p.pull)v.attract=true
   if(!v.attract)continue
   if(d>.59){Object.assign(v,pos(v,angle(v,p),Math.min(d,dt*(12+d*2))));continue}
   v.taken=true
   if(v.kind==='heal'){p.hp=Math.min(p.max,p.hp+22);this.effect('text',p,'#72ffac',1,.8,{text:'+22',offset:0});this.emit('heal')}
   else if(v.kind==='magnet'){for(const i of this.items)i.attract=true;this.emit('magnet')}
   else {this.xp+=v.value*p.study;this.emit('xp')}
  }
  this.gather=false;this.items=this.items.filter(i=>!i.taken)
 }
 choices(again=false){
  if(!again){this.state=this.bounty?'relic':'level';this.rerolled=false
   if(this.bounty)this.bounty--
   else{this.xp-=this.need;this.level++;this.need=Math.round(5+this.level*(this.duration===180?3.5:2.55));this.p.hp=Math.min(this.p.max,this.p.hp+6)}
  }else if(this.rerolled)return
  else this.rerolled=true
  let pool=[],learn=this.loadout.filter(s=>s.lv<8).map(s=>s.id),old=again?this.options:[]
  if(this.state==='relic')pool=[0,1,2,3,4,5].filter(id=>!this.gear.includes(id))
  else{
   pool=[...learn]
   if(this.loadout.length<6)for(let i=0;i<skills.length;i++)if(!this.loadout.some(s=>s.id===i))pool.push(i)
   if(pool.length<3)pool.push(-1,-2,-3)
  }
  this.options=[]
  while(this.options.length<3){
   let rest=pool.filter(x=>!this.options.includes(x)),fresh=rest.filter(x=>!old.includes(x))
   let allowed=fresh.length?fresh:rest
   if(this.state==='level'&&!this.options.length&&learn.some(x=>allowed.includes(x)))allowed=learn.filter(x=>allowed.includes(x))
   this.options.push(roll(allowed))
  }
  this.emit('choice')
 }
 choose(id){
  if(!['level','relic'].includes(this.state)||!this.options.includes(id))return
  const p=this.p
  if(this.state==='relic'){
   this.gear.push(id)
   if(id===0)p.power*=1.25
   if(id===1)p.speed*=1.15
   if(id===2)p.regen+=2
   if(id===3){p.max+=45;p.hp=p.max}
   if(id===4)p.haste*=.85
   if(id===5){p.pull+=3;p.study*=1.2}
  }else if(id===-1)p.hp=Math.min(p.max,p.hp+48)
  else if(id===-2)p.power+=.06
  else if(id===-3)this.coins+=3
  else this.add(id)
  this.options=[];this.state='play';this.emit('resume')
 }
 tick(dt,x=0,z=0){
  if(this.state!=='play')return
  this.t+=dt;const p=this.p,k=Math.min(1,this.t/this.duration)
  p.swing=Math.max(0,p.swing-dt);p.immune-=dt;p.hp=Math.min(p.max,p.hp+dt*p.regen)
  p.move=Math.min(1,Math.hypot(x,z));if(p.move>.02){
   const scale=p.speed*dt/Math.max(1,Math.hypot(x,z));p.x=clamp(p.x+scale*x);p.z=clamp(p.z+scale*z)
   p.walk+=dt*13*p.move;if(!p.swing)p.face=Math.atan2(x,z)
  }
  for(const f of this.fx)f.left-=dt
  this.fx=this.fx.filter(f=>f.left>0)
  if(k+1e-10>=[.2,.4,.6,1][this.bossIndex]){this.spawn(12+this.bossIndex);this.bossIndex++}
  this.spawnCD-=dt
  if(this.spawnCD<=0&&this.mobs.length<104){
   const cap=Math.min(12,3+Math.floor(k*12))
   let id=Math.floor(Math.random()*cap)
   if([4,6,10].includes(id)&&Math.random()<.55)id=2
   this.spawn(id)
   this.spawnCD=(1/(1.14+3.4*k))*(this.duration===180?.82:1)*(k>=1?1.6:1)
  }
  for(const s of this.loadout){s.cd-=dt;if(s.cd<=0)s.cd=this.cast(s)}
  const summon=this.loadout.find(s=>s.id===15)
  for(const h of this.helpers){
   const target=this.nearest(h,10),dest=dist(h,p)>10?p:target||p
   h.cd-=dt;h.face=angle(h,dest)
   if(dist(h,dest)>(dest===p?1.6:1.12)){Object.assign(h,pos(h,h.face,dt*7.9));h.walk+=dt*13}
   else if(h.cd<=0&&dest!==p){this.hit(dest,skills[15][3]*(1+.23*(summon.lv-1)),'#7cfbc7');h.cd=.81*p.haste;this.effect('slash',h,'#7cfbc7',1.29,.21,{a:h.face,arc:3.5})}
  }
  this.updateShots(dt);this.updateAreas(dt)
  if(this.state!=='play')return
  for(let j=0;j<this.mobs.length;j++){
   const m=this.mobs[j];if(m.hp<=0)continue
   m.cd-=dt;m.hit-=dt;m.stun-=dt;m.slow-=dt
   if(m.stun>0)continue
   const d=dist(m,p);m.face=angle(m,p)
   if(d>27&&!m.boss){m.hp=0;continue}
   if(m.range&&m.cd<=0&&d<10){this.attack(m);m.cd=m.range}
   if(m.id===9&&d<1.6){this.attack(m);continue}
   if(d<m.r+.48)this.hurt(m.damage)
   if(this.state!=='play')return
   if(d>(m.range&&!m.boss?5.3:m.r+.35)){
    const v=m.speed*(m.slow>0?.4:1)*(m.hit>0&&!m.boss?.2:1)
    Object.assign(m,pos(m,m.face,dt*v));m.walk+=dt*5*v
   }
   for(let i=0;i<j;i++){
    const n=this.mobs[i],dx=m.x-n.x,dz=m.z-n.z,sep=m.r+n.r
    if(dx>sep||dx< -sep||dz>sep||dz< -sep)continue
    const l=Math.sqrt(dx*dx+dz*dz)||.001
    if(l<sep){let f=(sep-l)*.4/l;m.x+=dx*f;m.z+=dz*f;n.x-=dx*f;n.z-=dz*f}
   }
   m.x=clamp(m.x);m.z=clamp(m.z)
  }
  this.mobs=this.mobs.filter(m=>m.hp>0)
  this.drops(dt)
  if(this.bounty>0||this.xp>=this.need)this.choices()
 }
}
