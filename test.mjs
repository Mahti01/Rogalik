import assert from 'node:assert/strict'
import {Run} from './src/game.js'
import {skills,heroes,types,limit} from './src/data.js'
import {actor,forest,prop,randomSeed} from './src/models.js'
const noPerks=[0,0,0,0]
Math.random=randomSeed(22117)
const run=()=>new Run(0,3,noPerks)
for(const name of new Set([...heroes.map((_,i)=>'h'+i),...types.map(e=>e[4]),'ally'])){
 for(const geo of Object.values(actor(name)))if(geo)for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite),name)
}
for(const name of new Set(forest().map(e=>e.name)))assert.ok(prop(name).attributes.position.array.every(Number.isFinite))
console.log('3D meshes OK')
for(let id=0;id<heroes.length;id++){
 const g=new Run(id,15,noPerks)
 for(let n=0;n<12*60;n++){
  g.tick(1/60,1,1)
  if(g.state==='level')g.choose(g.options[0])
 }
 assert(g.kills>0&&g.p.x<=limit&&g.p.z<=limit)
 assert.equal(g.loadout[0].id,heroes[id][4])
}
console.log('All heroes can move and attack')
for(let id=0;id<skills.length;id++){
 const g=run()
 g.loadout=[];g.mobs=[];g.spawnCD=100;g.p.immune=100
 for(let j=0;j<10;j++)g.add(id)
 assert.equal(g.loadout[0].lv,8)
 for(let j=0;j<9;j++)g.spawn(0,2*Math.PI*j/9,1.8)
 for(let j=0;j<180;j++){
  g.tick(1/60)
  if(g.state==='level')g.choose(g.options[0])
 }
 assert(g.kills>0,'Evolution '+id)
}
const full=run()
for(let i=0;i<16;i++)for(let j=0;j<8;j++)full.add(i)
assert.equal(full.loadout.length,6)
full.xp=full.need;full.choices()
assert.deepEqual(full.options.slice().sort(),[-1,-2,-3])
full.choices(true);const choices=full.options.slice();full.choices(true);assert.deepEqual(choices,full.options)
console.log('16 evolutions, six slots and rerolls OK')
for(const duration of [3,15]){
 const g=new Run(0,duration,noPerks)
 for(let i=0;i<4;i++){
  const t=[.2,.4,.6,1][i]*duration*60
  g.t=t-.5;g.tick(.1);assert.equal(g.bossIndex,i)
  g.t=t-.01;g.tick(.01);assert.equal(g.bossIndex,i+1)
  const boss=g.mobs.find(o=>o.id===12+i)
  assert.ok(boss)
  g.hit(boss,1000000,'#ffadda');g.tick(1/60)
  if(i<3){assert.equal(g.state,'relic');g.choose(g.options[0])}
 }
 assert.equal(g.state,'won');assert.equal(g.gear.length,3)
}
console.log('3 and 15 minute boss schedules, relics and final victory OK')
const fatal=run();fatal.hurt(9999);assert.equal(fatal.state,'lost');fatal.tick(1);assert.equal(fatal.t,0)
const live=run();live.xp=5;live.tick(.015)
const restored=Object.assign(run(),JSON.parse(JSON.stringify(live)))
assert.equal(restored.state,'level');restored.choose(restored.options[1]);assert.equal(restored.state,'play');assert.equal(restored.level,2)
assert.equal(restored.loadout.length,2)
console.log('Death and reload at level-up OK')
for(const minutes of [3,15]){
 let wins=0
 for(let h=0;h<5;h++){
  let g=new Run(h,minutes,noPerks)
  let reloaded=false
  for(let n=0;n<30*(minutes*60+100);n++){
   const a=g.t*.51,boss=g.mobs.find(e=>e.boss),target=boss||{x:0,z:0}
   g.tick(1/30,target.x-g.p.x+Math.cos(a)*5,target.z-g.p.z+Math.sin(a)*5)
   if(['level','relic'].includes(g.state)){
    assert.equal(new Set(g.options).size,3);assert.ok(g.options.every(Number.isInteger))
    g.choose(g.options[g.loadout.length<4?1:0])
   }
   if(!reloaded&&g.t>15){g=Object.assign(run(),JSON.parse(JSON.stringify(g)));reloaded=true}
   if(g.state!=='play')break
  }
  assert.ok(['won','lost'].includes(g.state))
  assert(g.level>1&&g.kills>20&&g.coins>0)
  console.log(minutes,heroes[h][0],g.state,g.level,g.kills)
  if(g.state==='won')wins++
 }
 assert.ok(wins>0)
}
