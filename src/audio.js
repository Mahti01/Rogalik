let ctx,last=0
export function unlock(){
 try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
}
function note(freq,end,len,gain,type='sine',delay=0){
 if(!ctx)return
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len)
 v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(gain,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+len)
 o.connect(v);v.connect(ctx.destination);o.start(t);o.stop(t+len+.01)
}
export function audio(name){
 if(!ctx)return
 if(name==='xp'){if(ctx.currentTime-last<.14)return;last=ctx.currentTime;note(625,920,.135,.037)}
 else if(name==='hurt')note(145,36,.27,.11,'triangle')
 else if(name==='cast')note(237,48,.166,.059,'triangle')
 else if(name==='click'){note(260,135,.13,.06);note(462,470,.13,.025)}
 else if(name==='boss'){note(83,41,1.45,.17,'triangle');note(113,64,1,.08,'sine',.26)}
 else if(name==='lost')[310,246,196,155].forEach((n,j)=>note(n,n*.96,.87,.104,'triangle',j*.18))
 else if(['choice','heal','magnet','won','begin'].includes(name))[293,440,587,880].forEach((n,j)=>note(n,n,.67,.063,'sine',j*.091))
}
