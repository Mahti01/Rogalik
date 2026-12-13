import {Run} from './game.js'
import {heroes,skills,relics,legacy,clock,cost} from './data.js'
import {ico} from './icons.js'
import {audio,unlock} from './audio.js'
import {Renderer} from './render.js'
const $=q=>document.querySelector(q)
const home=$('#home'),field=$('#field'),overlay=$('#overlay'),modal=$('#modal'),joy=$('#joystick')
const persist=(key,data)=>{try{if(data===null)localStorage.removeItem('novix-seal-'+key);else localStorage.setItem('novix-seal-'+key,JSON.stringify(data))}catch{}}
const get=key=>{try{return JSON.parse(localStorage.getItem('novix-seal-'+key))}catch{return null}}
const profile={high:true,numbers:true,sound:true,coins:0,best:0,wins:0,perks:[0,0,0,0],hero:0,minutes:15,...get('profile')}
let saved=get('run'),g=null,view=null,active='',selected=profile.hero,minutes=profile.minutes,tap=null,keys={},last=0,frame=0,lastSave=0,noticeUntil=0,raf=0,lock=0
const save=()=>persist('profile',profile)
const play=key=>{if(profile.sound)audio(key)}
const action=(id,label,cls='plain',icon='')=>'<button class="'+cls+'" data-action="'+id+'">'+(icon?ico(icon):'')+label+'</button>'
const close=()=>'<button class="round xbtn" aria-label="Закрыть" data-action="back">'+ico('close')+'</button>'
const title=(small,big)=>'<div class="eyebrow">'+small+'</div><h2>'+big+'</h2>'
const record=()=>{
 if(!g||['lost','won'].includes(g.state))return
 saved={...g,fx:[],emit:undefined,format:1};persist('run',saved);lastSave=g.t
}
const clear=()=>{if(tap&&field.hasPointerCapture(tap.id))field.releasePointerCapture(tap.id);tap=null;keys={};joy.hidden=true}
function show(name,html){
 home.inert=field.inert=true;active=name;clear();modal.innerHTML=html;overlay.hidden=false;overlay.scrollTop=0
}
function hide(){home.inert=field.inert=false;active='';overlay.hidden=true;modal.innerHTML=''}
function soundIcon(){
 const b=$('[data-action="sound"]')
 b.innerHTML=ico(profile.sound?'sound':'mute');b.setAttribute('aria-pressed',String(profile.sound));b.title=profile.sound?'Выключить звук':'Включить звук'
}
function main(){
 cancelAnimationFrame(raf);clear();hide();field.hidden=true;home.hidden=false;g=null
 const has=!!saved&&saved.format===1
 $('[data-action="continue"]').hidden=!has
 const b=$('[data-action="select"]');b.className=has?'link':'major';b.innerHTML=ico('swords')+(has?'Новая игра':'Начать игру')
 $('#best').textContent=profile.best?'Рекорд · '+profile.best+'  /  Побед · '+profile.wins:''
 soundIcon()
}
function soundToggle(){profile.sound=!profile.sound;if(profile.sound){unlock();play('click')}save();soundIcon()}
function settings(){
 const list=[['sound','Звуковые эффекты'],['high','Высокая детализация'],['numbers','Числа урона']]
 show('settings',close()+title('Печать Бездны','Настройки')+'<div class="settings">'+list.map(([key,label])=>'<button class="row" data-action="pref" data-key="'+key+'" aria-pressed="'+profile[key]+'">'+label+'<i class="toggle"></i></button>').join('')+'</div>'+action('back','Готово','major'))
}
function guide(){
 show('guide',close()+title('Проклятый лес','Как играть')+'<div class="guide">'+[
 ['wing','Веди пальцем или мышью по полю. На клавиатуре используй WASD или стрелки. Герой атакует сам.'],
 ['star','Собирай голубые осколки опыта. Красный кристалл лечит, фиолетовый притягивает добычу.'],
 ['sword','Выбирай до шести способностей. На 8-м уровне каждая получает особое усиление.'],
 ['skull','Уходи из красных кругов. Побеждай стражей, забирай реликвии и одолей Древнего энта, когда выйдет время.'],
 ['diamond','Каждые 20 побед над врагами дают один янтарь. Трать его в «Наследии» на постоянные улучшения.']
 ].map(([icon,s])=>'<p>'+ico(icon)+s+'</p>').join('')+'</div>'+action('back','Понятно','major'))
}
function heritage(){
 show('legacy',close()+title('Янтарь · '+profile.coins,'Наследие')+'<p class="note">Улучшения действуют на всех героев со следующего забега.</p><div class="perks">'+legacy.map(([name,desc,icon],i)=>{
  let n=profile.perks[i],max=n>=5
  return '<button class="perk" data-action="buy" data-id="'+i+'" '+(max||profile.coins<cost(n)?'disabled':'')+'>'+ico(icon)+'<span><b>'+name+' · '+n+'/5</b><small>'+desc+'</small></span><em>'+(max?'Макс.':ico('diamond')+cost(n))+'</em></button>'
 }).join('')+'</div>'+action('back','В меню'))
}
function select(){
 show('select',close()+title('Проклятый лес','Выбери героя')+'<div class="heroes">'+heroes.map(([name],i)=>'<button data-action="hero" aria-label="'+name+'" data-id="'+i+'" class="hero"><div class="portrait" style="--pos:'+i*25+'%"></div><span>'+name+'</span></button>').join('')+'</div><div id="details"></div><div class="switch"><button data-action="duration" data-id="15">Обычный · 15 мин</button><button data-action="duration" data-id="3">Быстрый · 3 мин</button></div>'+action('begin','В бой','major','swords'))
 detail()
}
function detail(){
 document.querySelectorAll('.hero').forEach((el,i)=>el.setAttribute('aria-pressed',String(selected===i)))
 document.querySelectorAll('.switch button').forEach(el=>el.setAttribute('aria-pressed',String(minutes===Number(el.dataset.id))))
 const [name,desc,,,id]=heroes[selected]
 $('#details').innerHTML='<h3>'+ico(skills[id][7])+name+'<span class="skillName">'+skills[id][0]+'</span></h3><p>'+desc+'</p>'
}
function boons(){
 const relic=g.state==='relic',extra=[['Живая вода','Восстанавливает до 48 здоровья','heart'],['Отвага','Сила атак +6%','swords'],['Янтарь','Ещё 3 янтаря в конце забега','diamond']]
 show('choice',title(relic?'Страж повержен':'Уровень '+g.level,relic?'Выбери реликвию':'Выбери улучшение')+'<div class="options">'+g.options.map(id=>{
  const isSkill=!relic&&id>=0,data=id<0?extra[-id-1]:relic?relics[id]:skills[id]
  const lv=isSkill?(g.loadout.find(v=>v.id===id)?.lv||0)+1:0,up=lv===8
  const label=relic?'Реликвия':!isSkill?'Бонус':up?'Эволюция · '+data[0]:lv===1?'Новая способность':'Уровень '+lv+' из 8'
  const desc=up?data[6]:id===15&&lv>1?('Урон скелета '+Math.round(data[3]*(1+(lv-2)*.23))+' → '+Math.round(data[3]*(1+(lv-1)*.23))+'. Скелетов в отряде — '+(2+Math.floor(lv/2))):!isSkill||lv===1?data[1]:data[1]+'. Урон '+Math.round(data[3]*(1+(lv-2)*.23))+' → '+Math.round(data[3]*(1+(lv-1)*.23))
  return '<button class="option" data-action="choice" data-id="'+id+'" style="--tone:'+(isSkill?data[4]:'#f5c377')+'"><div class="glyph">'+ico(data[isSkill?7:2])+'</div><small>'+label+'</small><strong>'+data[up?5:0]+'</strong><p>'+desc+'</p></button>'
 }).join('')+'</div>'+(g.rerolled?'<p class="note">Варианты обновлены</p>':action('reroll','Обновить выбор','plain','reroll')))
 lock=performance.now()+190;record()
}
const stats=()=>'<div class="summary"><div><strong>'+clock(g.t)+'</strong>Время</div><div><strong>'+g.kills+'</strong>Враги</div><div><strong>'+g.level+'</strong>Уровень</div><div><strong>+'+g.coins+'</strong>Янтарь</div></div>'
function collection(){
 const card=(icon,color,name,desc)=>'<article><div style="color:'+color+'">'+ico(icon)+'</div><div><b>'+name+'</b><p>'+desc+'</p></div></article>'
 const cards=g.loadout.map(({id,lv})=>{
  const s=skills[id]
  return card(s[7],s[4],(lv===8?s[5]:s[0])+' · '+lv+'/8',s[lv===8?6:1])
 }).concat(g.gear.map(id=>{const [name,desc,icon]=relics[id];return card(icon,'#ffd680',name,desc)}))
 show('collection',close()+title(heroes[g.hero][0]+' · Уровень '+g.level,'Силы героя')+'<div class="collection">'+cards.join('')+'</div>'+action('back','К паузе'))
}
function pause(){
 if(!g||g.state!=='play')return
 record();show('pause',title('Проклятый лес','Пауза')+stats()+'<div class="stack">'+action('resume','Продолжить','major')+action('collection','Силы героя','link','star')+action('settings','Настройки','link','gear')+action('guide','Как играть','link','book')+action('suspend','Сохранить и выйти','link')+action('giveup','Завершить забег','link')+'</div>')
}
function askEnd(isNew){
 show('confirm',close()+title('Печать Бездны','Завершить забег?')+'<p class="note">Прогресс забега сбросится. Заработанный янтарь сохранится.</p><div class="stack">'+action(isNew?'replace':'end','Завершить','major')+action('back','Отмена','link')+'</div>')
}
function cash(run,won){
 profile.coins+=run.coins;profile.best=Math.max(profile.best,run.kills);if(won)profile.wins++
 saved=null;persist('run',null);save()
}
function finish(won){
 cash(g,won);play(won?'won':'lost')
 show('finish',title('Проклятый лес',won?'Печать восстановлена':'Герой пал')+stats()+'<div class="stack">'+action('restart','Ещё раз','major','swords')+action('select','Сменить героя','link')+action('main','В меню','link')+'</div>')
}
function notice(text,seconds=3){
 $('#tip').textContent=text;$('#tip').style.opacity=1;noticeUntil=g.t+seconds
}
function emit(name,arg){
 play(name)
 if(name==='choice')boons()
 else if(name==='resume'){hide();updateSlots();record();loopStart()}
 else if(name==='finish')finish(arg)
 else if(name==='boss')notice(arg+' выходит на охоту',2.4)
 else if(name==='magnet')notice('Осколки притягиваются к тебе',1.8)
}
function updateSlots(){
 $('#slots').innerHTML=g.loadout.map(({id,lv})=>'<span class="slot" title="'+skills[id][0]+'" style="color:'+skills[id][4]+'">'+ico(skills[id][7])+'<small>'+lv+'</small></span>').join('')
}
function hud(){
 const p=g.p
 $('#hp b').style.width=p.hp/p.max*100+'%';$('#hp span').textContent=Math.ceil(p.hp)+' / '+p.max
 $('#xp b').style.width=Math.min(100,g.xp/g.need*100)+'%';$('#lv').textContent='Ур. '+g.level
 $('#time').textContent=clock(g.t);$('#until').textContent=g.t<g.duration?'из '+clock(g.duration):'Финал'
 $('#kills span').textContent=g.kills
 const boss=g.mobs.find(e=>e.boss&&e.hp>0)
 $('#bosshp').hidden=!boss
 if(boss){$('#bosshp span').textContent=boss.name;$('#bosshp b').style.width=100*boss.hp/boss.max+'%'}
 if(g.t>=noticeUntil)$('#tip').style.opacity=0
}
function begin(resume=false){
 clear();hide()
 if(!resume){profile.hero=selected;profile.minutes=minutes;save()}
 g=new Run(selected,minutes,profile.perks,emit)
 if(resume){Object.assign(g,saved);g.emit=emit;selected=g.hero;minutes=g.duration/60}
 home.hidden=true;field.hidden=false
 if(!view)view=new Renderer($('#world'),$('#effects'),profile)
 view.cx=g.p.x;view.cz=g.p.z-.54;view.resize()
 $('#face').style.setProperty('--pos',g.hero*25+'%')
 $('#kills').innerHTML=ico('skull')+'<span></span>';updateSlots();hud();view.draw(g,.016)
 const phone=matchMedia('(pointer:coarse)').matches||innerWidth<600
 notice(resume?'Забег продолжен':phone?'Веди пальцем по полю · Атака автоматическая':'Движение — WASD, стрелки или мышь · Атака автоматическая',4.5)
 play('begin');record()
 if(g.state!=='play')boons();else loopStart()
}
function loopStart(){cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(loop)}
function loop(time){
 if(!g||active||g.state!=='play')return
 const elapsed=Math.max(.001,Math.min(.125,(time-last)/1000));last=time
 let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)
 let z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)
 if(tap){x=tap.x;z=tap.z}
 const count=Math.ceil(elapsed*60)
 for(let i=0;i<count&&g.state==='play';i++)g.tick(elapsed/count,x,z)
 view.draw(g,elapsed)
 if(frame++%3===0||active)hud()
 if(!active){if(g.t-lastSave>5)record();raf=requestAnimationFrame(loop)}
}
function back(){
 if(g&&g.state==='play'){if(active==='pause'){hide();loopStart()}else pause()}
 else if(active==='confirm')select()
 else main()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return
 const {action:a,id,key}=b.dataset,i=Number(id)
 if(profile.sound){unlock();if(a!=='sound')play('click')}
 switch(a){
  case 'main':main();break
  case 'back':back();break
  case 'sound':soundToggle();break
  case 'settings':settings();break
  case 'pref':if(key==='sound')soundToggle();else profile[key]=!profile[key];b.setAttribute('aria-pressed',String(profile[key]));save();if(view)view.resize();break
  case 'full':if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{b.hidden=true});break
  case 'legacy':heritage();break
  case 'buy':{const price=cost(profile.perks[i]);if(profile.perks[i]<5&&profile.coins>=price){profile.coins-=price;profile.perks[i]++;save();heritage();play('heal')}break}
  case 'guide':guide();break
  case 'collection':collection();break
  case 'select':select();break
  case 'hero':selected=i;detail();break
  case 'duration':minutes=i;detail();break
  case 'begin':if(saved)askEnd(true);else begin();break
  case 'replace':cash(saved,false);begin();break
  case 'continue':begin(true);break
  case 'restart':begin();break
  case 'pause':pause();break
  case 'resume':hide();loopStart();break
  case 'suspend':record();main();break
  case 'giveup':askEnd(false);break
  case 'end':cash(g,false);main();break
  case 'choice':if(performance.now()>lock)g.choose(i);break
  case 'reroll':if(performance.now()>lock)g.choices(true);break
 }
})
field.addEventListener('pointerdown',e=>{
 if(active||tap||e.target.closest('button')||e.button!==0)return
 e.preventDefault();field.setPointerCapture(e.pointerId)
 tap={id:e.pointerId,x:0,z:0,left:e.clientX,top:e.clientY}
 joy.hidden=false;joy.style.left=tap.left+'px';joy.style.top=tap.top+'px';joy.firstElementChild.style.transform='none'
})
field.addEventListener('pointermove',e=>{
 if(tap?.id!==e.pointerId)return
 const x=e.clientX-tap.left,z=e.clientY-tap.top,d=Math.max(32,Math.hypot(x,z))
 tap.x=x/d;tap.z=z/d
 joy.firstElementChild.style.transform='translate('+tap.x*35+'px,'+tap.z*35+'px)'
})
for(const event of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(event,e=>{if(tap?.id===e.pointerId)clear()})
field.oncontextmenu=e=>e.preventDefault()
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!e.repeat){
  if(active&&active!=='choice')back()
  else if(!active&&g)pause()
 }else if(!active&&g){keys[e.code]=true;if(e.code.startsWith('Arrow'))e.preventDefault()}
})
window.addEventListener('keyup',e=>{keys[e.code]=false})
window.addEventListener('resize',()=>{clear();view?.resize();if(g&&active)view.draw(g,0)})
function freeze(){if(g&&!active)pause();clear()}
window.addEventListener('blur',freeze);document.addEventListener('visibilitychange',()=>{if(document.hidden)freeze()});window.addEventListener('pagehide',freeze)
document.querySelectorAll('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',ico(x.dataset.icon)))
if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)$('[data-action=full]').hidden=true
for(let i=0;i<41;i++){
 const node=document.createElement('i');node.style.cssText='left:'+(Math.random()*100)+'%;top:'+(37+Math.random()*70)+'%;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(5+Math.random()*9)+'s'
 $('#sparks').append(node)
}
main()
