'use strict';
(async function () {
const { $,t,tx,el,svg,btn,label,cover,picture,store,tags,url,resolve }=UI;
let show=UI.getShow();
const preview=url.searchParams.get('preview');
if(preview){
 try{
  // Passing a structured object, never code. Files remain on the device.
  if(!opener||opener.location.origin!==location.origin||opener.previewID!==preview)throw Error();
  show=structuredClone(opener.previewData);
 }catch{document.body.textContent=tx('bad');return}
}
if(url.searchParams.has('lang'))UI.setLang(url.searchParams.get('lang'));
const doc=document,stage=$('#stage'),video=$('#source'),room=$('#room'),home=$('#home'),player=$('#player'),cards=$('#cards'),gallery=$('#gallery'),dots=$('#dots'),scrub=$('#scrub'),canvas=$('#screen'),dialog=$('#dialog');
const state={item:null,video,show,room,muted:store('silent')==='1',gaze:store('gaze')==='1',status:'',xr:false,menu:false,angles:[0,0],fov:75,dirty:true};
let clock,serial=0,ownFull=false,hoverIndex=Math.floor(show.cards.length/2),trigger,scene,vrSupported=false,hideHint,autohide,timeout,scrollID;
const n=show.cards.length;
const wallButton=$('#wallButton'),theatre=$('#theatre'),theatreTools=$('#wallTools');
const wallOK=show.wall?.enabled!==false;
let localReel=null,wallClock,refreshTools,softWall=false;
wallButton.hidden=!wallOK;
function runWall(now){
 if(!localReel)return;
 localReel.tick(now,!doc.hidden);
 if(!softWall){
  try{softWall=!scene.rear($('#wallScene'),localReel)}catch{softWall=true}
  if(softWall){
   $('#wallScene').hidden=true;const mount=$('#wallFlat');mount.hidden=false;
   const layers=[];
   if(localReel.opts.light)layers.push(localReel.halo);
   mount.replaceChildren(...layers,localReel.frame);
  }
 }
 refreshTools();wallClock=requestAnimationFrame(runWall);
}
function visitWall(){
 if(state.item||state.xr||!wallOK||localReel)return;
 localReel=MediaWall.create(show,1600,Number(window.WALL_START)||0,state.muted);
 home.hidden=true;theatre.hidden=false;softWall=false;
 $('#wallScene').hidden=false;$('#wallFlat').hidden=true;
 theatreTools.replaceChildren();refreshTools=MediaWall.controls(theatreTools,localReel);
 veil();$('#leaveWall').focus({preventScroll:true});runWall(performance.now());
}
function leaveWall(){
 if(!localReel)return;
 cancelAnimationFrame(wallClock);localReel.close();localReel=null;
 scene.closeRear();$('#wallFlat').replaceChildren();theatreTools.replaceChildren();refreshTools=null;
 theatre.hidden=true;home.hidden=false;veil();requestAnimationFrame(onResize);wallButton.focus({preventScroll:true});
}
wallButton.onclick=visitWall;$('#leaveWall').onclick=leaveWall;
doc.addEventListener('keydown',e=>{
 if(!localReel)return;
 if(e.key==='Escape')leaveWall();
 else if(e.key==='ArrowLeft')localReel.step(-1);
 else if(e.key==='ArrowRight')localReel.step(1);
 else if(e.code==='Space'){e.preventDefault();localReel.toggle()}
 else if(e.key.toLowerCase()==='m'&&localReel.hasVideo)localReel.audio();
});
doc.addEventListener('visibilitychange',()=>{if(doc.hidden)localReel?.tick(performance.now(),false)});
window.addEventListener('pagehide',()=>localReel?.tick(performance.now(),false));
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const style=doc.documentElement.style;
style.setProperty('--accent',show.accent);style.setProperty('--count',n);
if(n===1)document.body.classList.add('single');
room.src=show.room;room.onerror=()=>{room.hidden=true};
video.muted=state.muted;
if(location.protocol==='file:')video.removeAttribute('crossorigin');
$('#name').textContent=show.name;
if(show.logo)picture(show.logo).then(im=>{
 const mark=el('canvas'),box=UI.crop(show,im);mark.width=box[2];mark.height=box[3];
 mark.getContext('2d').drawImage(im,...box,0,0,mark.width,mark.height);
 $('#brandMark').append(mark);
}).catch(()=>$('#brandMark').hidden=true);else $('#brandMark').hidden=true;
for(let i=0;i<30;i++){
 const b=el('b');b.style.cssText='left:'+Math.random()*100+'%;top:'+(Math.random()*47+50)+'%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(7+Math.random()*8)+'s';
 $('#dust').append(b);
}
for (const code of tags){
 const b=el('button','',code.toUpperCase());b.lang=code;label(b,UI.localeNames[code]);b.onclick=()=>language(code);$('#language').append(b);
}
show.cards.forEach((card,i)=>{
 const slot=el('div','slot'),a=el('button','card'),frame=el('canvas','cover'),icon=el('span','tileIcon'),title=el('span','title'),play=el('span','playHover');
 const pos=(i-(n-1)/2)/Math.max((n-1)/2,1);
 slot.style.cssText='--tint:'+card.tint+';--angle:'+(-pos*14)+';--bend:'+(Math.pow(pos,2)*4.1-1)+';--period:'+(2.6+.22*(i%4))+'s;--lag:-'+i*1.95+'s;--delay:'+(i*.055+.07)+'s';
 frame.width=528;frame.height=604;frame.setAttribute('aria-hidden','true');
 picture(card.image).then(img=>cover(frame.getContext('2d'),card,img,0,0,528,604)).catch(()=>frame.hidden=true);
 icon.innerHTML=svg(card.icon);play.innerHTML=svg('play');a.append(frame,icon,title,play);slot.append(a);cards.append(slot);
 a.onclick=()=>{trigger=a;hoverIndex=i;openMovie(i)};
 a.onfocus=()=>{if(a.matches(':focus-visible')&&gallery.scrollWidth>gallery.clientWidth)centerCard(i)};
 const dot=el('button');dot.onclick=()=>centerCard(i);dots.append(dot);
});
function centerCard(i,animate=true){
 const o=cards.children[i];if(!o)return;
 hoverIndex=i;
 gallery.scrollTo({left:cards.offsetLeft+o.offsetLeft+(o.offsetWidth-gallery.clientWidth)/2,behavior:animate&&!reduced?'smooth':'instant'});
 activeCard(i);
}
function activeCard(k){
 hoverIndex=k;
 [...cards.children].forEach((a,i)=>{a.classList.toggle('middle',i===k);dots.children[i].setAttribute('aria-pressed',String(i===k))});
}
gallery.addEventListener('scroll',()=>{cancelAnimationFrame(scrollID);scrollID=requestAnimationFrame(()=>{
 let x=gallery.scrollLeft+gallery.clientWidth/2,dist=Infinity,ind=0;
 [...cards.children].forEach((o,i)=>{const d=Math.abs(x-cards.offsetLeft-o.offsetLeft-o.offsetWidth/2);if(d<dist){dist=d;ind=i}});
 activeCard(ind);
})},{passive:true});
function onResize(){
 if(state.item||state.xr||localReel)return;
 const pad=(gallery.clientWidth-cards.firstElementChild.offsetWidth)/2;
 cards.style.setProperty('--pad',Math.max(0,pad)+'px');
 dots.style.visibility=n<2?'hidden':'';
 centerCard(hoverIndex,false);
}
window.addEventListener('resize',onResize);requestAnimationFrame(onResize);
function aboutName(){return UI.lang==="fr"&&/^[aeiouéèêh]/i.test(show.name)?"À propos d’"+show.name:tx("about")+" "+show.name}
function language(code){
 if(code){UI.setLang(code);store('lang',UI.lang)}
 doc.title=show.name+' · '+t(show.title)+' | 360°';
 $('#welcome').textContent=tx('welcome')+' '+show.name;
 $('h1').textContent=t(show.title);
 $('#lead').textContent=tx(n===1?'instructionOne':'instruction');
 $('#language').setAttribute('aria-label',tx('language'));
 [...$('#language').children].forEach(b=>b.setAttribute('aria-pressed',String(b.lang===UI.lang)));
 show.cards.forEach((item,i)=>{
  const title=cards.children[i].querySelector('.title'),str=t(item.title);
  title.textContent=str;title.classList.toggle('long',str.length>12);
  cards.children[i].firstChild.setAttribute('aria-label',str+' · 360°');
  label(dots.children[i],str);
 });
 btn($('#vr'),'vr',tx('start'),tx('start'));
 btn($('#about'),'info',aboutName(),aboutName());
 label($('#brand'),aboutName());
 const wallName=MediaWall.label('wall');
 btn(wallButton,'cinema',wallName,wallName);
 $('#wallTitle').textContent=show.name+'  ·  '+wallName;
 label($('#wallScene'),wallName);
 btn($('#leaveWall'),'home',tx('lobby'),tx('lobby'));
 btn($('#guide'),'help',tx('help'),tx('help'));
 btn($('#close'),'close',tx('close'));
 btn($('#center'),'target',tx('resetting'));
 btn($('#back'),'home',tx('lobby'),tx('lobby'));
 btn($('#hint'),'mouse',tx('gesture'),tx('gesture'));
 label(scrub,tx('seek'));buttons();if(scene)scene.refresh();
}
function buttons(){
 for(const b of doc.querySelectorAll('.audio'))btn(b,state.muted?'off':'on',tx(state.muted?'soundOn':'soundOff'));
 for(const b of doc.querySelectorAll('.full'))btn(b,doc.fullscreenElement?'shrink':'expand',tx(doc.fullscreenElement?'leaveFull':'fullscreen'));
 btn($('#play'),video.paused?'play':'pause',tx(video.paused?'play':'pause'));
}
function modal(kind){
 const copy=$('#copy');copy.replaceChildren();
 const h=el('h2','',kind==='about'?aboutName():tx(kind==='noVRFail'?'start':kind));h.id='modalHeading';copy.append(h);
 function row(ic,k,s){const a=el('h3');a.innerHTML=svg(ic);a.append(document.createTextNode(k));copy.append(a,el('p','',s))}
 if(kind==='help'){
  row('screen',tx('helpScreen'),tx('screenText'));row('vr','Meta Quest 3',tx('questText'));if(wallOK)row('cinema',MediaWall.label('wall'),MediaWall.label('hint'));
  const check=el('input');check.type='checkbox';check.checked=state.gaze;
  check.onchange=()=>{state.gaze=check.checked;store('gaze',state.gaze?'1':'0')};
  const l=el('label');l.append(check,document.createTextNode(tx('gaze')));copy.append(l,el('p','',tx('gazeText')));
 }else if(kind==='about'){
  copy.append(el('p','',t(show.about)));
 }else{
  copy.append(el('p','',tx(kind==='noVR'?'noVrText':'xrError')));
  if(!preview&&location.protocol!=='file:'){
   const input=el('input');input.type='text';input.readOnly=true;input.value=location.href;label(input,tx('copy'));
   const button=el('button','primary',tx('copy'));button.onclick=async()=>{input.select();try{await navigator.clipboard.writeText(input.value);button.textContent=tx('copied')}catch{doc.execCommand('copy')}};
   copy.append(input,button);
  }
 }
 if(!dialog.open)dialog.showModal();
}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)dialog.close()};
$('#brand').onclick=$('#about').onclick=()=>modal('about');$('#guide').onclick=()=>modal('help');
function toggleSound(){state.muted=!state.muted;video.muted=state.muted;store('silent',state.muted?'1':'0');buttons();if(scene)scene.refresh()}
for(const a of doc.querySelectorAll('.audio'))a.onclick=toggleSound;
async function fullscreen(auto=false){
 if(state.xr)return;
 try{
  if(doc.fullscreenElement){if(!auto){ownFull=false;await doc.exitFullscreen()}}
  else if(stage.requestFullscreen){ownFull=auto;await stage.requestFullscreen()}
 }catch(e){ownFull=false;console.info('Fullscreen',e.name,e.message);if(!auto)document.documentElement.requestFullscreen?.().catch(()=>{})}
}
for(const b of doc.querySelectorAll('.full')){b.onclick=()=>fullscreen();if(!doc.fullscreenEnabled)b.hidden=true}
doc.addEventListener('fullscreenchange',()=>{buttons();if(ownFull&&!doc.fullscreenElement){ownFull=false;if(state.item)back()}});
function wake(){
 if(!state.item||state.xr)return;
 clearTimeout(autohide);player.classList.remove('hideUI');
 if(!video.paused&&!state.status)autohide=setTimeout(()=>{if(!scrub.matches(':active'))player.classList.add('hideUI')},3100);
}
function tell(status){
 state.status=status;$('#message').hidden=!status;
 $('#loader').hidden=status!=='waiting';const resume=$('#resume');
 resume.hidden=status==='waiting'||!status;
 $('#messageText').textContent=status==='blocked'?'':tx(status);resume.textContent=tx(status==='error'?'retry':'blocked');
 if(status==='error'||status==='blocked')state.menu=true;
 if(status!=='waiting')clearTimeout(timeout);
 wake();
}
function recenter(){state.angles=[0,0];state.fov=75;state.dirty=true;if(state.xr)scene.center()}
$('#center').onclick=recenter;
function veil(){
 if(reduced||state.xr)return;
 $('#veil').animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-out'});
}
function playNow(){
 const id=serial;video.play().catch(e=>{
  if(id!==serial||!state.item||e.name==='AbortError')return;
  if(e.name==='NotAllowedError'&&!video.muted){
   video.muted=true;state.muted=true;buttons();playNow();return;
  }
  tell(e.name==='NotAllowedError'?'blocked':'error');
 });
}
function togglePlay(){
 if(!state.item)return;
 if(state.status==='error')return openMovie(show.cards.indexOf(state.item));
 if(video.paused||state.status==='blocked'){state.menu=false;tell('');playNow()}
 else{video.pause();state.menu=true}
 wake();
}
function openMovie(i){
 if(!show.cards[i])return;
 ++serial;clearTimeout(timeout);clearTimeout(hideHint);
 const item=show.cards[i];state.item=item;state.dirty=true;state.menu=false;state.angles=[0,0];state.fov=75;
 state.started=performance.now();
 $('#film').textContent=t(item.title);$('#demo').textContent=item.demo&&!item.video[UI.lang]?tx('demo'):'360°';
 home.hidden=true;player.hidden=false;
 $('#time').textContent=$('#total').textContent='0:00';scrub.value='0';
 $('#hint').classList.remove('dismiss');tell('waiting');veil();
 if(scene)scene.film();video.pause();
 if(!state.xr)fullscreen(true);
 video.src=resolve(item);video.muted=state.muted;video.load();playNow();
 if(!state.xr)renderDesktop();
 timeout=setTimeout(()=>{if(state.status==='waiting')tell('error')},25000);
}
function back(){
 if(!state.item)return;
 ++serial;state.item=null;state.menu=false;clearTimeout(timeout);clearTimeout(autohide);clearTimeout(hideHint);cancelAnimationFrame(clock);
 video.pause();video.removeAttribute('src');video.load();
 player.hidden=true;home.hidden=false;tell('');veil();
 if(ownFull&&doc.fullscreenElement)doc.exitFullscreen().catch(()=>{});
 ownFull=false;scene?.lobby();
 if(!state.xr){trigger?.focus({preventScroll:true});requestAnimationFrame(onResize)}
}
video.onplaying=()=>{if(!state.item)return;tell('');state.menu=false;state.dirty=true;hideHint=setTimeout(()=>$('#hint').classList.add('dismiss'),3200);buttons();wake()};
video.onpause=()=>{buttons();wake()};video.onended=back;
video.onerror=()=>{if(state.item&&video.getAttribute('src'))tell('error')};
video.onwaiting=()=>{if(state.item&&!state.status&&!video.paused)tell('waiting')};
video.oncanplay=()=>{if(state.status==='waiting'&&video.currentTime>0)tell('')};
video.onseeked=()=>{state.dirty=true};
video.onloadedmetadata=()=>{if(video.duration>0)$('#total').textContent=time(video.duration)};
function time(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')}
video.ontimeupdate=()=>{if(isFinite(video.duration)&&video.duration>0){
 if(!scrub.matches(':active'))scrub.value=video.currentTime/video.duration*1000;
 $('#time').textContent=time(video.currentTime);
}};
scrub.oninput=()=>{if(video.duration>0)video.currentTime=+scrub.value/1000*video.duration;wake()};
$('#back').onclick=back;$('#play').onclick=$('#resume').onclick=togglePlay;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function look(x,y){state.angles[0]+=x;state.angles[1]=clamp(state.angles[1]+y,-1.54,1.54);state.dirty=true;$('#hint').classList.add('dismiss')}
let drag;
canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};canvas.setPointerCapture(e.pointerId)};
player.onpointermove=e=>{wake();if(drag&&drag.id===e.pointerId){
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.total+=Math.abs(dx)+Math.abs(dy);
 const k=state.fov*.01745/innerHeight;look(-dx*k,dy*k);drag.x=e.clientX;drag.y=e.clientY;
}};
canvas.onpointerup=()=>{if(drag?.total<6){if(player.classList.contains('hideUI'))wake();else togglePlay()}drag=null};canvas.onpointercancel=()=>{drag=null};
canvas.onwheel=e=>{e.preventDefault();state.fov=clamp(state.fov+e.deltaY*.052,38,103);state.dirty=true;wake()};player.onfocusin=wake;player.onpointerdown=wake;
doc.addEventListener('keydown',e=>{
 if(!state.item||state.xr||dialog.open)return;
 if(e.key==='Escape'){back();return}
 if(e.target===scrub&&e.key.startsWith('Arrow'))return;
 const delta={ArrowLeft:[-.094,0],ArrowRight:[.094,0],ArrowUp:[0,.094],ArrowDown:[0,-.094]}[e.key];
 if(delta){look(...delta);e.preventDefault()}
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){togglePlay();e.preventDefault()}
 if(e.key.toLowerCase()==='m')toggleSound();wake();
});
doc.addEventListener('visibilitychange',()=>{if(doc.hidden&&!state.xr&&state.item)video.pause()});
function renderDesktop(){
 cancelAnimationFrame(clock);
 if(!state.item||state.xr)return;
 if(video.readyState>=2&&state.status!=='error'){
  try{scene.desktop(canvas)}catch(e){console.warn('360°',e);tell('error');return}
 }
 clock=requestAnimationFrame(renderDesktop);
}
function xrMode(on){
 state.xr=on;doc.body.classList.toggle('xr',on);
 if(!on){back();onResize();buttons()}
}
scene=makeSpace(state,{openMovie,back,togglePlay,toggleSound,language,xrMode,tell});
language();
if(window.WALL_PREVIEW||url.searchParams.get('view')==='wall')visitWall();
const support=async()=>{try{vrSupported=!!(await navigator.xr?.isSessionSupported('immersive-vr'))}catch{vrSupported=false}};
support();navigator.xr?.addEventListener('devicechange',support);
$('#vr').onclick=async()=>{
 if(!navigator.xr||!vrSupported){await support();if(!vrSupported){modal('noVR');return}}
 const launch=$('#vr');launch.disabled=true;
 try{await scene.enter()}catch(e){console.warn('WebXR',e);modal('noVRFail')}
 finally{launch.disabled=false}
};
})();
