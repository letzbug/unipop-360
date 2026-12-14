'use strict';
const MediaWall=(()=>{
const {el,btn,t,tx,loc,cover,picture}=UI;
const names={
 wall:loc('Medienwand','Mur multimédia','Media wall'),
 prev:loc('Zurück','Précédent','Previous'),next:loc('Weiter','Suivant','Next'),
 failed:loc('Medium nicht verfügbar','Média indisponible','Media unavailable'),
 video:loc('Video','Vidéo','Video'),photo:loc('Foto','Photo','Photo'),
 hint:loc('Dreh dich in der Lobby um. Unter der Leinwand kannst du blättern, pausieren und den Ton ein- oder ausschalten.','Dans le hall, retournez-vous. Sous l’écran, vous pouvez naviguer, faire une pause et régler le son.','Turn around in the lobby. Use the controls below the screen to browse, pause and toggle the sound.')
};
const label=k=>t(names[k]||UI.dict[k]||k);
const seconds=v=>Number.isFinite(+v)&&+v>=1&&+v<=600?+v:6;
function settings(w={}){
 w=w||{};
 return {enabled:w.enabled!==false,light:w.light!==false,loop:w.loop!==false,sound:w.sound===true,seconds:seconds(w.seconds),
 effect:['fade','black','cut'].includes(w.effect)?w.effect:'fade',fit:w.fit==='cover'?'cover':'contain',
 items:(w.items||[]).map(o=>({kind:o.kind==='video'?'video':'photo',src:o.src,name:typeof o.name==='string'?o.name.slice(0,170):'',...(o.seconds?{seconds:seconds(o.seconds)}:{})}))};
}
// A single frame stream for both eyes. Keep only the active file and a snapshot of the last one.
function create(show,W=1600,initial=0,muted=false){
 const opts=settings(show.wall),items=opts.items.length?opts.items:show.cards.map(card=>({kind:'card',card,src:card.image})),H=W*9/16;
 const hasVideo=items.some(o=>o.kind==='video'),count=items.length;
 function make(w,h){const c=el('canvas');c.width=w;c.height=h;return c}
 const frame=make(W,H),ink=frame.getContext('2d',{alpha:false}),previous=make(W,H),old=previous.getContext('2d',{alpha:false});
 const halo=make(12,7),glow=halo.getContext('2d',{alpha:false}),small=make(16,9),sm=small.getContext('2d',{alpha:false});
 const anim=matchMedia('(prefers-reduced-motion: reduce)').matches?'cut':opts.effect,duration=anim==='cut'?0:850;
 let index=-1,source=null,vid=null,serial=0,stamp=0,prevTime=null,elapsed=0,blend=0,delay=0;
 let running=false,paused=false,finished=false,waiting=false,bad=false,requested=false,sound=opts.sound&&!muted;
 let tickAt=-Infinity,videoAt=-1,dead=false,language=UI.lang,paintAgain=false;
 const active=()=>running&&!paused&&!finished&&!dead;
 function quiet(){if(vid){vid.muted=true;vid.pause();requested=false}}
 function unload(){
  if(vid){quiet();vid.onloadeddata=vid.onerror=vid.onended=null;vid.removeAttribute('src');vid.load();vid=null}
  source=null;
 }
 function play(){
  const v=vid;if(!v||!active()||bad||requested||v.ended)return;
  v.muted=!sound;requested=true;
  const token=serial;
  v.play().catch(e=>{
   if(token!==serial||!active()||v!==vid||e.name==='AbortError')return;
   requested=false;
   if(e.name==='NotAllowedError'){if(!v.muted){sound=false;play()}else paused=true}
   else fail();
  });
 }
 function fail(){if(dead)return;quiet();bad=true;waiting=false;elapsed=0;source=null;paintAgain=true}
 function ready(obj){waiting=false;source=obj;elapsed=0;prevTime=null;paintAgain=true;if(vid)play()}
 function load(i,immediate=false){
  if(dead||!count)return;
  const ticket=++serial;
  if(stamp)old.drawImage(frame,0,0);
  unload();bad=finished=false;waiting=true;requested=false;
  index=(i+count)%count;elapsed=delay=0;videoAt=-1;prevTime=null;paintAgain=false;
  blend=(immediate||!stamp)?duration:0;
  const o=items[index];
  if(o.kind==='video'){
   const v=vid=el('video');v.muted=true;v.playsInline=true;v.preload='auto';
   if(location.protocol!=='file:')v.crossOrigin='anonymous';
   v.onloadeddata=()=>{if(serial===ticket&&waiting)ready(v)};
   v.onerror=()=>{if(serial===ticket)fail()};
   v.onended=()=>{if(serial===ticket&&active())advance()};
   v.src=o.src;v.load();play();
  }else if(o.kind==='card'){
   if(!o.src){fail();return}
   picture(o.src).then(img=>{if(serial===ticket&&waiting)ready(img)},()=>{if(serial===ticket)fail()});
  }else{
   const img=new Image();
   img.onload=()=>{if(ticket===serial&&waiting)ready(img)};
   img.onerror=()=>{if(ticket===serial)fail()};
   img.src=o.src;
  }
 }
 function advance(){
  if((index===count-1&&!opts.loop)||(count===1&&bad)){finished=paused=true;quiet();return}
  if(count===1){
   if(vid){vid.currentTime=0;requested=false;play()}
   elapsed=0;return;
  }
  load(index+1);
 }
 function poster(card){
  const g=ink;g.save();g.scale(W/1600,H/900);
  cover(g,card,source,0,0,1600,900);
  const a=g.createLinearGradient(0,900,450,0);
  a.addColorStop(0,'#080616f2');a.addColorStop(.31,'#0e0716bd');a.addColorStop(.85,'#07071904');
  g.fillStyle=a;g.fillRect(0,0,1600,900);
  g.fillStyle=card.tint;g.fillRect(94,631,68,6);
  g.font='700 36px Manrope,sans-serif';g.textBaseline='middle';
  g.fillStyle='#fff';g.fillText(show.name.toUpperCase(),187,638,1150);
  g.font='700 104px Manrope,sans-serif';g.fillText(t(card.title).replaceAll('\u00ad',''),88,754,1420);
  g.restore();
 }
 function slide(){
  const o=items[index],g=ink;
  g.fillStyle='#0d0a17';g.fillRect(0,0,W,H);
  if(bad||!source){
   g.font='600 '+Math.round(W*.033)+'px Manrope,sans-serif';g.textBaseline='middle';g.textAlign='center';
   g.fillStyle='#fff';g.fillText(label(bad?'failed':'wall'),W/2,H/2,W*.9);g.textAlign='left';return;
  }
  if(o.kind==='card'){poster(o.card);return}
  const sw=vid?vid.videoWidth:source.naturalWidth,sh=vid?vid.videoHeight:source.naturalHeight;
  if(!sw||!sh)return;
  const k=(opts.fit==='cover'?Math.max:Math.min)(W/sw,H/sh),w=sw*k,h=sh*k;
  if(w<W-1||h<H-1){
   sm.drawImage(source,0,0,16,9);g.globalAlpha=.35;g.drawImage(small,0,0,W,H);g.globalAlpha=1;
  }
  g.drawImage(source,(W-w)*.5,(H-h)*.5,w,h);
 }
 function draw(){
  const g=ink,f=duration?blend/duration:1,p=f*f*(3-2*f);
  if(anim==='black'&&p<.5)g.drawImage(previous,0,0);else slide();
  if(p<1){
   if(anim==='black'){g.fillStyle='#090713';g.globalAlpha=1-Math.abs(2*p-1);g.fillRect(0,0,W,H)}
   else {g.globalAlpha=1-p;g.drawImage(previous,0,0)}
   g.globalAlpha=1;
  }
  if(opts.light){glow.globalAlpha=!stamp||!vid?1:.26;glow.drawImage(frame,0,0,12,7);glow.globalAlpha=1}
  stamp++;
 }
 function tick(now,on=true){
  if(dead||!count)return;
  if(running!==on){running=on;prevTime=null;if(!on)quiet();else play()}
  if(!on)return;
  if(index<0)load(Math.max(0,Math.min(initial,count-1)),true);
  const dt=prevTime===null?0:Math.min(250,Math.max(0,now-prevTime));prevTime=now;
  if(waiting){delay+=dt;if(delay>18000)fail();if(!stamp)draw();return}
  if(active())elapsed+=dt;
  const transitioning=blend<duration;
  if(transitioning)blend=Math.min(duration,blend+dt);
  const newTime=vid&&vid.readyState>=2?vid.currentTime:-1;
  if(language!==UI.lang||paintAgain||!stamp||((transitioning||newTime!==videoAt)&&(now-tickAt>=32||blend===duration&&transitioning))){
   try{draw()}catch{fail();draw()}
   paintAgain=false;language=UI.lang;videoAt=newTime;tickAt=now;
  }
  if(active()&&(bad||!vid)&&elapsed>=(bad?2600:1000*(items[index].seconds||opts.seconds)))advance();
 }
 function select(i){if(finished)paused=false;load(i,true)}
 function step(n){select(index+n)}
 function toggle(){if(finished){paused=false;load(0,true);return}paused=!paused;if(paused)quiet();else play()}
 function audio(){sound=!sound;if(vid){vid.muted=!sound||!active();if(active()&&vid.paused){requested=false;play()}}}
 function close(){dead=true;serial++;unload();previous.width=small.width=1}
 return {frame,halo,opts,count,hasVideo,tick,select,step,toggle,audio,close,
 get stamp(){return stamp},get index(){return index},get paused(){return paused},get sound(){return sound},
 get name(){const o=items[index];return o?.card?t(o.card.title):o?.name||''},get failed(){return bad}};
}
function controls(parent,live,update=()=>{}){
 const button=(fn,icon,key)=>{const a=el('button');btn(a,icon,label(key));a.onclick=()=>{fn();sync()};parent.append(a);return a};
 const prev=button(()=>live.step(-1),'rewind','prev'),toggle=button(live.toggle,'pause','pause'),next=button(()=>live.step(1),'forward','next');
 const num=el('output');parent.append(num);
 const sound=button(live.audio,'off','soundOn');
 prev.disabled=next.disabled=live.count<2;sound.hidden=!live.hasVideo;
 let last='';
 function sync(){
  const sig=[live.index,live.paused,live.sound,UI.lang].join();
  if(last===sig)return;last=sig;
  btn(toggle,live.paused?'play':'pause',tx(live.paused?'play':'pause'));
  btn(sound,live.sound?'on':'off',tx(live.sound?'soundOff':'soundOn'));
  num.textContent=(Math.max(0,live.index)+1)+' / '+live.count;
  update(live);
 }
 sync();return sync;
}
return {create,settings,controls,label};
})();
