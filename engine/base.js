'use strict';
const UI = (() => {
const localeNames = {de:'Deutsch',fr:'Français',en:'English'};
const tags=Object.keys(localeNames);
const $=s=>document.querySelector(s);
const loc=(de,fr,en)=>({de,fr,en});
const dict={
 welcome:loc('Willkommen bei','Bienvenue chez','Welcome to'),
 instructionOne:loc('Wähle die Kachel für dein 360°-Erlebnis','Sélectionnez la vignette pour une expérience à 360°','Select the card for a 360° experience'),
 instruction:loc('Wähle ein Thema für dein 360°-Erlebnis','Choisissez un thème pour votre expérience à 360°','Choose a topic for your 360° experience'),
 start:loc('VR starten','Entrer en VR','Enter VR'),
 about:loc('Über','À propos de','About'),
 help:loc('Bedienung','Commandes','Controls'),
 close:loc('Schließen','Fermer','Close'),
 language:loc('Sprache','Langue','Language'),
 soundOn:loc('Ton einschalten','Activer le son','Unmute'),
 soundOff:loc('Ton ausschalten','Couper le son','Mute'),
 fullscreen:loc('Vollbild','Plein écran','Full screen'),
 leaveFull:loc('Vollbild verlassen','Quitter le plein écran','Exit full screen'),
 play:loc('Abspielen','Lecture','Play'),
 pause:loc('Pausieren','Pause','Pause'),
 seek:loc('Videoposition','Position de lecture','Playback position'),
 pauseTitle:loc('Pause','Pause','Paused'),
 resetting:loc('Blick zentrieren','Recentrer la vue','Recenter view'),
 lobby:loc('Zur Lobby','Accueil','Lobby'),
 exit:loc('VR verlassen','Quitter la VR','Exit VR'),
 waiting:loc('Video wird geladen …','Chargement de la vidéo…','Loading video…'),
 blocked:loc('Wiedergabe starten','Lancer la vidéo','Start playback'),
 retry:loc('Erneut versuchen','Réessayer','Try again'),
 error:loc('Video nicht verfügbar. Bitte prüfe die Videodatei, das Format und die Verbindung.','Vidéo indisponible. Vérifiez le fichier, le format et la connexion.','Video unavailable. Check the file, format and connection.'),
 helpScreen:loc('Am Bildschirm','Sur écran','On screen'),
 screenText:loc('Eine Kachel öffnet das Video. Ziehe mit der Maus oder einem Finger, um dich umzusehen. Nutze das Mausrad zum Zoomen. Leertaste pausiert, Esc führt zurück.','Ouvrez une vidéo en sélectionnant une vignette. Faites glisser la souris ou le doigt pour regarder autour de vous. Zoom avec la molette, pause avec Espace et retour avec Échap.','Select a card to open its video. Drag with your mouse or a finger to look around. Scroll to zoom. Space pauses and Esc takes you back.'),
 questText:loc('Öffne diese Seite im Browser der Quest und wähle „VR starten“. Zeige auf eine Kachel und drücke den Trigger. Im Film öffnet der Trigger das Menü. Die seitliche Grifftaste zentriert die Ansicht.','Ouvrez cette page dans le navigateur du Quest et sélectionnez « Entrer en VR ». Visez une vignette et appuyez sur la gâchette. Dans la vidéo, la gâchette affiche le menu. Le bouton de préhension recentre la vue.','Open this page in the Quest browser and select “Enter VR”. Point at a card and press the trigger. In a video, press the trigger for the menu. Squeeze the grip button to recenter.'),
 gaze:loc('Blicksteuerung','Sélection par le regard','Gaze control'),
 gazeText:loc('Mit dem Kopf auf eine Kachel zielen und 1,7 Sekunden halten. Im Film nach unten schauen, um das Menü zu öffnen.','Alignez le viseur avec la tête pendant 1,7 seconde. Dans la vidéo, regardez vers le bas pour ouvrir le menu.','Aim with your head for 1.7 seconds. Look down in the video to show the menu.'),
 noVR:loc('Auf der Quest öffnen','Ouvrir sur le Quest','Open on Quest'),
 noVrText:loc('Für den räumlichen Modus öffne diesen Link direkt im Browser der Meta Quest 3. Hier kannst du jede Kachel auch ohne Brille im 360°-Modus erleben.','Pour la réalité virtuelle, ouvrez ce lien dans le navigateur du Meta Quest 3. Sur cet écran, sélectionnez une vignette pour la voir à 360° sans casque.','For immersive VR, open this link in the Meta Quest 3 browser. You can also explore any card in 360° here without a headset.'),
 xrError:loc('VR-Start nicht möglich. Prüfe, ob die Seite direkt über HTTPS geöffnet ist und die VR-Berechtigung erteilt wurde.','Impossible de démarrer la VR. Ouvrez la page en HTTPS et autorisez le mode VR.','Unable to start VR. Open this page directly over HTTPS and allow VR access.'),
 copy:loc('Link kopieren','Copier le lien','Copy link'),copied:loc('Link kopiert','Lien copié','Link copied'),
 gesture:loc('Ziehen zum Umsehen','Glissez pour regarder autour de vous','Drag to look around'),
 gazeHint:loc('1,7 Sekunden anvisieren','Visez pendant 1,7 seconde','Aim for 1.7 seconds'),
 laserHint:loc('Kachel anvisieren und Trigger drücken','Visez une vignette et appuyez sur la gâchette','Point and press the trigger'),
 demo:loc('360°-Demo','Démo 360°','360° demo'),
 turn:loc('Umdrehen oder Ansicht zentrieren','Tournez-vous ou recentrez la vue','Turn around or recenter'),
 bad:loc('Diese Vorschau ist abgelaufen. Bitte öffne sie im Studio erneut.','Cet aperçu a expiré. Rouvrez-le dans le studio.','This preview expired. Reopen it from the studio.'),
 more:loc('Weitere Themen','Autres thèmes','More topics'),
 gazeMenu:loc('Für das Menü nach unten schauen','Regardez vers le bas pour le menu','Look down for the menu'),
 clickMenu:loc('Trigger für das Menü','Gâchette pour le menu','Trigger for menu'),
 muted:loc('Stumm','Muet','Muted'),sound:loc('Ton','Son','Sound'),menu:loc('Menü','Menu','Menu'),
 reset:loc('Zentrieren','Recentrer','Recenter'),
};
const iconPaths={
 forward:'M4 5l11 7-11 7V5zM19 5v14',
 rewind:'M20 5L9 12l11 7V5zM5 5v14',
 cinema:'M2 5q10 3 20 0v14q-10-3-20 0zM10 10l4 2-4 2z',
 mediaAdd:'M12 16V4M7 9l5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 bin:'M3 6h18M10 3h4M6 6l1 14h10l1-14M10 10v6m4-6v6',
 higher:'M6 15l6-6 6 6',lower:'M6 9l6 6 6-6',
 chat:'M20 11c0 3.9-3.8 7-8.5 7-1 0-2-.1-3-.4L4 20l.9-4C3.1 14.7 2 13 2 11c0-3.9 4.1-7 9.5-7 4.7 0 8.5 3.1 8.5 7ZM20 9c1.4 1 2 2.4 2 4 0 2-1 3.9-2.8 5.2L20 21l-4.1-2-2 .2',
 laptop:'M4 16V5.8C4 4.8 4.8 4 5.8 4h12.4c1 0 1.8.8 1.8 1.8V16M3 16h18l1 2.7Q22 20 20.5 20h-17Q2 20 2 18.7zM10 16v1h4v-1',
 lotus:'M12 19C5 12 12 3 12 3s7 9 0 16Zm-3-8L3 8c0 9 6 11 9 11s9-2 9-11l-6 3M2 14l-1 0c1 5 7 7 11 5 4 2 10 0 11-5h-1',
 palette:'M12 2a10 10 0 0 0 0 20c1.9 0 2.6-1.6 1.7-3l-.5-.8c-1-1.8.4-3.2 2-3.2H18c2.6 0 4-1.9 4-4.2C22 6 17 2 12 2ZM7 13a.8.8 0 1 1-1.6 0 .8.8 0 1 1 1.6 0M9 8a.8.8 0 1 1-1.6 0 .8.8 0 1 1 1.6 0M14 6.5a.8.8 0 1 1-1.6 0 .8.8 0 1 1 1.6 0M18 9a.8.8 0 1 1-1.6 0 .8.8 0 1 1 1.6 0',
 growth:'M1.5 20 10 5l8.5 15zM13.5 11 16.8 7 23 20h-5M7 11l3 2 3-2M10 5V2h5v3h-5',
 chef:'M6 14a4.5 4.5 0 0 1 1-9 5.5 5.5 0 0 1 10 0 4.5 4.5 0 0 1 1 9v7H6zM6 17h12M10 14v-3m4 3v-3',
 temple:'M2 8l10-6 10 6v1H2zM5 11v7m5-7v7m4-7v7m5-7v7M3.5 19h17M2 22h20',
 music:'M9 17V5l12-3v13M9 17c0 4-7 5-7 1s7-5 7-1m12-2c0 4-7 5-7 1s7-5 7-1M9 9l12-3',
 vr:'M3 6.4C6.8 5 17.2 5 21 6.4c2.3.8 2.2 9.9-.5 11.6-1.6 1-4.8.3-6-1.5l-1-1.7c-.8-1-2.2-1-3 0l-1 1.7C8.3 18.3 5.1 19 3.5 18 1 16.4.7 7.2 3 6.4Z',
 on:'M3 9h4l5-4v14l-5-4H3zM15.5 8.5a5 5 0 0 1 0 7M18.5 5a9.5 9.5 0 0 1 0 14',
 off:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m-6 0 6-6',
 expand:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
 shrink:'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
 help:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M9 9c0-4 6.2-4 6.2 0 0 2.6-3.2 2.7-3.2 5M12 17.4v.03',
 info:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 11v6M12 7v.15',
 close:'M6 6l12 12M6 18 18 6',
 play:'M7 4.8q0-1.4 1.2-.6L20 11.3q1 .7 0 1.4L8.2 19.8q-1.2.8-1.2-.6z',
 pause:'M7 5v14m10-14v14',
 home:'M3 10 12 3l9 7v10H3zM9 20v-7h6v7',
 target:'M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0ZM2 12h5m10 0h5M12 2v5m0 10v5',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 eye:'M1.5 12Q12-4 22.5 12 12 28 1.5 12ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
 screen:'M2 4h20v13H2zM12 17v3m-5 1h10'
};
const svg=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(n==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(n==='pause'?4:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+(iconPaths[n]||iconPaths.vr)+'"/></svg>';
const store=(k,v)=>{try{return v===undefined?localStorage.getItem('pano.'+k):localStorage.setItem('pano.'+k,v)}catch{}};
let lang;
const setLang=v=>{lang=tags.includes(v)?v:'de';document.documentElement.lang=lang};
const t=v=>typeof v==='string'?v:(v?.[lang]||v?.de||v?.en||v?.fr||'');
const tx=k=>t(dict[k]||k);
const el=(tag,c,txt)=>{const a=document.createElement(tag);if(c)a.className=c;if(txt!==undefined)a.textContent=txt;return a};
const label=(a,v)=>{a.title=v;a.setAttribute('aria-label',v)};
const btn=(a,ic,title,text)=>{a.innerHTML=svg(ic);if(text)a.append(el('span','',text));label(a,title)};
const resolve=c=>c.video[lang]||c.video.all||c.video.de||c.video.fr||c.video.en;
const url=new URL(location.href);
const slug=()=>url.searchParams.get('show')==='jukebox'?'jukebox':'default';
function alternative(){return structuredClone(window.ALTERNATE||window.TOUR)}
function crop(item,img){
 const w=img.naturalWidth,h=img.naturalHeight;
 if(Number.isInteger(item.cell))return [(item.cell%4+.009)*w/4,(Math.floor(item.cell/4)+.009)*h/2,.982*w/4,.982*h/2];
 if(item.logoCrop){const b=item.logoCrop;return [b[0]*w,b[1]*h,b[2]*w,b[3]*h];}
 return [0,0,w,h];
}
const cache=new Map();
function picture(src){if(!cache.has(src))cache.set(src,new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src}));return cache.get(src)}
function cover(ctx,item,img,x,y,w,h){
 let [sx,sy,sw,sh]=crop(item,img);const r=Math.max(w/sw,h/sh);
 ctx.drawImage(img,sx+(sw-w/r)*.5,sy+(sh-h/r)*.5,w/r,h/r,x,y,w,h);
}
function getShow(){return slug()==='jukebox'?alternative():structuredClone(window.TOUR)}
setLang(url.searchParams.get('lang')||store('lang')||getShow().lang);
return {get lang(){return lang},setLang,t,tx,el,svg,iconPaths,$,btn,label,loc,store,resolve,crop,cover,picture,getShow,alternative,localeNames,tags,dict,url};
})();
