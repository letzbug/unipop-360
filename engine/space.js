'use strict';
// A single local renderer, no CDN. The eye pose and projection always come from WebXR.
function makeSpace(s,act) {
const {video,show}=s,{t,tx,picture,cover}=UI, pi=Math.PI,tau=2*pi;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)), mul=(a,n)=>a.map(v=>v*n),sum=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/Math.max(1e-8,Math.hypot(...a)));
const forward=(a,p=0)=>[Math.sin(a)*Math.cos(p),Math.sin(p),-Math.cos(a)*Math.cos(p)],right=a=>[Math.cos(a),0,Math.sin(a)],up=[0,1,0];
const rot=(a,p)=>[...right(a),...cross(right(a),forward(a,p)),...mul(forward(a,p),-1)];
const pos=m=>[m[12],m[13],m[14]],dir=m=>[-m[8],-m[9],-m[10]],yaw=d=>Math.atan2(d[0],-d[2]);
const orient=(a,v)=>[v[0]*Math.cos(a)-v[2]*Math.sin(a),v[1],v[2]*Math.cos(a)+v[0]*Math.sin(a)];

const common='#version 300 es\nprecision highp float;\n';
const baseVert=common+ 'const vec2 V[6]=vec2[](vec2(-1,1),vec2(-1,-1),vec2(1,1),vec2(1,1),vec2(-1,-1),vec2(1,-1));\n';
const cameraVS=baseVert+'uniform mat3 R; uniform vec4 P; out vec3 d;void main(){vec2 v=V[gl_VertexID]; d=R*vec3((v+P.zw)*P.xy,-1.);gl_Position=vec4(v,0.,1.);}';
const skyFS=common+String.raw`
in vec3 d;
out vec4 frag;
uniform sampler2D tex;
uniform vec3 eye;
uniform int displayMode;
uniform sampler2D slideTex,lightTex;
const vec2 halfPanel=vec2(2.40,1.35);
const float rise=.22;
vec2 panelXY(vec3 p){return vec2(atan(-p.x,p.z)*4.,p.y-rise);}
vec2 panelUV(vec2 xy){return .5+xy*vec2(.5,-.5)/halfPanel;}
vec3 glowColor(vec2 uv){
 vec3 c=texture(lightTex,clamp(uv,.0,1.)*.86+.07).rgb;
 return max(vec3(.012),mix(vec3(dot(c,vec3(.22,.7,.08))),c,1.4));
}
uniform float angle,fade;
uniform vec4 crop;
uniform int movie;
uniform vec3 accent;
const float PI=3.14159265;
const float T=6.283185307;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float light(float x,float w){return 1.-smoothstep(w,w+max(fwidth(x)*.85,.0001),abs(x));}
vec3 room(vec3 r){
 // Intersections with the window drum, timber floor and recessed ceiling. World units in metres.
 float c=dot(r.xz,r.xz),b=dot(eye.xz,r.xz);
 float wall=(-b+sqrt(max(.001,b*b+c*(29.16-dot(eye.xz,eye.xz)))))/max(.000001,c);
 float surface=((r.y<0.?-1.6:2.1)-eye.y)/(abs(r.y)<.00001?.00001:r.y);
 // 4.8 by 2.7 m arc on a cylinder 4 m from the centre. Work in room
 // coordinates, including each eye's translation, not in viewer-space UVs.
 if(displayMode>0&&r.z>-.35){
  float det=b*b+c*(16.-dot(eye.xz,eye.xz));
  float dRear=(-b+sqrt(max(.0,det)))/max(c,.000001);
  if(det>.0&&dRear>0.&&dRear<wall&&(surface<0.||dRear<surface)){
   vec2 xy=panelXY(eye+dRear*r);
   vec2 v=abs(xy)-halfPanel+.047;
   float sd=length(max(v,0.))+min(max(v.x,v.y),0.)-.047;
   if(sd<.061){
    vec2 uv=panelUV(xy);
    if(sd<-.004)return texture(slideTex,uv).rgb;
    vec3 bevel=vec3(.025,.024,.044)+vec3(.07,.08,.095)*smoothstep(-1.3,1.35,xy.y);
    bevel+=vec3(.33,.31,.36)*light(sd-.05,.003);
    bevel+=vec3(.12,.13,.16)*light(sd-.009,.003);
    return mix(texture(slideTex,uv).rgb,bevel,smoothstep(-.004,.003,sd));
   }
  }
 }
 if(wall<surface||surface<0.){
  vec3 hit=eye+wall*r;float a=abs(atan(hit.x,-hit.z));
  float u=atan(hit.x,-hit.z)/2.52+.5;
  float v=.501-hit.y*.114;
  vec3 w=texture(tex,vec2(clamp(u,.0001,.9999),v)).rgb;
  if(a<1.244)return w;
  float grain=fract(a*17.);
  vec3 back=mix(vec3(.048,.038,.071),vec3(.20,.109,.072),.43+.4*sin(a*79.)+.095*sin(a*810.));
  back*=.48+.38*smoothstep(-1.6,2.,hit.y)+.65*pow(abs(cos(a*6.)),12.);
  back+=vec3(1.,.61,.30)*(.4*exp(-abs(hit.y+1.50)*6.)+.54*exp(-abs(hit.y-2.0)*6.));
  float strip=abs(fract((a-1.245)*2.1)-.5);
  back+=vec3(1.,.81,.53)*(light(strip,.003)+.24*exp(-strip*17.));
  if(abs(a-1.254)<.024)back=vec3(.047,.036,.047)+.19*pow(abs(sin((a-1.23)*60.)),7.);
  if(displayMode==2&&hit.z>0.){
   vec2 xy=panelXY(hit);
   float gap=length(max(abs(xy)-halfPanel,0.));
   back+=glowColor(panelUV(xy))*(.61*exp(-gap*3.4)+.19*exp(-gap*.95));
  }
  return back;
 }
 vec2 p=eye.xz+r.xz*surface;float rad=length(p);float a=atan(p.x,-p.y);
 vec3 gold=vec3(1.,.76,.50);vec3 warm=vec3(.96,.43,.18);
 if(r.y<0.){
  vec2 plank=vec2(p.x*4.,p.y*.48);plank.y+=floor(plank.x)*.387;
  vec2 g=fract(plank);float scuff=hash(floor(plank));
  float oak=.93+.18*scuff+.045*sin(p.x*194.+sin(p.y*6.+p.x*8.))+.024*sin(p.x*745.+sin(p.y*2.7));
  vec3 floorC=mix(vec3(.18,.096,.073),vec3(.46,.238,.115),scuff*.44)*oak;
  floorC*=.8+.2*smoothstep(.0,.02,min(g.x,g.y*7.));
  floorC+=warm*(.34*exp(-4.*abs(p.x+.7*p.y))+.27*exp(-5.*abs(rad-5.3)));
  if(rad<2.77)floorC=mix(vec3(.056,.05,.106),accent*.24,.4+.4*smoothstep(0.,2.8,rad));
  float x=rad-2.72;
  floorC+=accent*(.34*exp(-abs(x)*4.5)+.52*exp(-abs(x)*37.)+.73*light(x,.014));
  floorC+=vec3(.71)*light(x,.008)+accent*.55*light(x-.086,.003);
  if(displayMode==2&&p.y>1.){
   float spread=exp(-abs(p.y-3.85)*1.5-max(0.,abs(p.x)-2.15)*3.);
   floorC+=glowColor(vec2(.5-p.x*.21,.92))*.27*spread;
  }
  return floorC;
 }
 vec3 wood=vec3(.166,.094,.069)*(.76+.135*sin(a*338.)+.07*sin(a*664.));
 vec3 top=rad<2.97?vec3(.089,.074,.117)+accent*.062:wood;
 if(rad>3.32&&rad<3.65)top*=.3;
 top+=gold*(.81*light(rad-2.95,.023)+.5*exp(-abs(rad-2.95)*10.)+.17*exp(-abs(rad-2.95)*1.8));
 float f=length(vec2(rad-4.215,(fract(a/T*24.)-.5)*1.1));
 top+=gold*(.98*light(f,.036)+.4*exp(-f*14.)+.17*exp(-abs(rad-5.35)*8.));
 if(displayMode==2&&p.y>1.)top+=glowColor(vec2(.5-p.x*.21,.08))*.19*exp(-abs(p.y-4.)*2.-max(0.,abs(p.x)-2.15)*3.);
 return top;
}
void main(){
 vec3 r=normalize(d),c;
 if(movie==1){
   float u=fract(.5+atan(r.x,-r.z)/T+angle);
   vec2 tc=vec2(u,acos(clamp(r.y,-1.,1.))/PI)*crop.xy+crop.zw;
   vec2 pad=.5/vec2(textureSize(tex,0));c=texture(tex,clamp(tc,crop.zw+pad,crop.xy+crop.zw-pad)).rgb;
 }else if(movie==2)c=vec3(.034,.024,.062);else c=room(r);
 frag=vec4(c*fade,1.);
}`;
const quadVS=baseVert+'uniform mat4 proj,view;uniform vec3 center,X,Y;out vec2 uv;void main(){vec2 a=V[gl_VertexID];uv=a*vec2(.5,-.5)+.5;gl_Position=proj*view*vec4(center+X*a.x+Y*a.y,1.);}';
const quadFS=common+`
uniform sampler2D tex;in vec2 uv;out vec4 frag;
uniform vec3 color;uniform vec4 fx;uniform int kind;
void main(){
 if(kind==1){float u=abs(uv.x*2.-1.);frag=vec4(color,(1.-smoothstep(.0,.83,u))*.76);return;}
 if(kind==2){
  vec2 p=uv*2.-1.;float r=length(p);float prog=fract(.5+atan(-p.x,p.y)/6.283185);
  float a=1.-smoothstep(.23,.36,r);
  if(fx.z>=0.0&&r>.59&&r<.88)a=prog<fx.z?1.:.28;
  frag=vec4(color,a);return;
 }
 vec2 q=(uv-.5)*fx.w+.5;
 vec4 c=texture(tex,clamp(q,0.,1.));
 if(fx.w>1.){
   vec2 d=abs(q-.5)*vec2(fx.y,1.)-.5*vec2(fx.y,1.)+.053;
   float x=length(max(d,0.))+min(max(d.x,d.y),0.)-.053;
   c.rgb+=.12*fx.x;
   float a=exp(-abs(x)*55.)*(.25+.71*fx.x);
   if(x<.001)c.rgb=mix(c.rgb,color,a*.52);
   else c=vec4(color,a);
 }
 frag=vec4(c.rgb,c.a*fx.z);
}`;
function core(canvas,immersive){
 const g=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',xrCompatible:immersive});
 if(!g)return null;
 const programs=[];
 function program(vs,fs){
  const prog=g.createProgram();
  for(const [code,type] of [[vs,g.VERTEX_SHADER],[fs,g.FRAGMENT_SHADER]]){
   const shader=g.createShader(type);g.shaderSource(shader,code);g.compileShader(shader);
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(shader));
   g.attachShader(prog,shader);g.deleteShader(shader);
  }
  g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog));
  const u={prog};programs.push(prog);
  for(let i=0;i<g.getProgramParameter(prog,g.ACTIVE_UNIFORMS);i++){
   const k=g.getActiveUniform(prog,i).name;u[k]=g.getUniformLocation(prog,k);
  }
  return u;
 }
 const sky=program(cameraVS,skyFS),obj=immersive?program(quadVS,quadFS):null;
 const textures=new Set();
 function texture(image,mip=false){
  const a=g.createTexture();textures.add(a);g.bindTexture(g.TEXTURE_2D,a);
  const param=(k,v)=>g.texParameteri(g.TEXTURE_2D,k,v);
  param(g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);param(g.TEXTURE_MAG_FILTER,g.LINEAR);
  param(g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);param(g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  if(image){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);if(mip)g.generateMipmap(g.TEXTURE_2D)}
  else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  return a;
 }
 const film=texture(),wall=immersive?texture(s.room):null;
 let frameStamp=-1,slide=null,lightMap=null,lastWall=null,lastStamp=-1,mode=0;
 function syncWall(feed){
  mode=0;
  if(!feed||!feed.stamp)return;
  mode=feed.opts.light?2:1;
  if(lastWall===feed&&lastStamp===feed.stamp)return;
  if(!slide){slide=texture();lightMap=texture()}
  g.bindTexture(g.TEXTURE_2D,slide);
  if(lastWall!==feed)g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,feed.frame);
  else g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,feed.frame);
  if(mode===2){
   g.bindTexture(g.TEXTURE_2D,lightMap);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,feed.halo);
  }
  lastWall=feed;lastStamp=feed.stamp;
 }
 function upload(){
  if(!s.item||video.readyState<2||video.videoWidth===0)return false;
  const stamp=video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime;
  if(frameStamp!==stamp||s.dirty){
   g.bindTexture(g.TEXTURE_2D,film);
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,video);frameStamp=stamp;s.dirty=false;
  }
  return true;
 }
 function skyView(basis,p,eye,index,ready,fade,offset){
  const u=sky;g.disable(g.BLEND);g.useProgram(u.prog);g.bindTexture(g.TEXTURE_2D,ready?film:wall||film);
  g.uniform1i(u.displayMode,mode);
  if(mode){
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,slide);g.uniform1i(u.slideTex,1);
   g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,lightMap);g.uniform1i(u.lightTex,2);
   g.activeTexture(g.TEXTURE0);
  }
  g.uniformMatrix3fv(u.R,false,basis);g.uniform4fv(u.P,p);g.uniform3fv(u.eye,eye);
  g.uniform3fv(u.accent,rgb(show.accent));g.uniform1i(u.movie,ready?1:(s.item?2:0));g.uniform1f(u.fade,fade);
  g.uniform1f(u.angle,((s.item?.yaw||0)/360)-offset/tau);
  const type=s.item?.projection;
  g.uniform4fv(u.crop,type==='tb'?[1,.5,0,index*.5]:type==='sbs'?[.5,1,index*.5,0]:[1,1,0,0]);
  g.drawArrays(g.TRIANGLES,0,6);
 }
 function begin(view){
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.useProgram(obj.prog);
  g.uniformMatrix4fv(obj.view,false,view.transform.inverse.matrix);g.uniformMatrix4fv(obj.proj,false,view.projectionMatrix);
 }
 function quad(p,x,y,tex,color=[1,1,1],kind=0,fx=[0,1,1,1]){
  const u=obj;
  g.bindTexture(g.TEXTURE_2D,tex||film);g.uniform3fv(u.center,p);g.uniform3fv(u.X,x);g.uniform3fv(u.Y,y);
  g.uniform4fv(u.fx,fx);g.uniform3fv(u.color,color);g.uniform1i(u.kind,kind);g.drawArrays(g.TRIANGLES,0,6);
 }
 const drop=a=>{g.deleteTexture(a);textures.delete(a)};
 return {g,upload,syncWall,skyView,texture,begin,quad,drop,dispose(){textures.forEach(drop);programs.forEach(p=>g.deleteProgram(p))}};
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}
let rearGL=null,screenKey='',rearFeed=null;
function rear(canvas,feed){
 if(!rearGL)rearGL=core(canvas,false);
 if(!rearGL)return false;
 const a=canvas.clientWidth,b=canvas.clientHeight;if(!a||!b)return true;
 const key=[a,b,feed.stamp].join(',');
 if(rearFeed===feed&&key===screenKey)return true;
 screenKey=key;rearFeed=feed;
 const scale=Math.min(2,devicePixelRatio||1,2400/a,1600/b);
 const w=Math.round(a*scale),h=Math.round(b*scale);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const z=Math.max(.633, .84*h/w);
 rearGL.g.viewport(0,0,w,h);rearGL.syncWall(feed);
 rearGL.skyView(rot(pi,.062),[z*w/h,z,0,0],[0,0,0],0,false,1,0);return true;
}
function closeRear(){rearGL?.dispose();rearGL=null;rearFeed=null;screenKey=''}
let flat=null,soft=null,lastTS=-1,lastLook='',lastStart=-1;
function desktop(canvas){
 if(!flat&&!soft){
  flat=core(canvas,false);
  if(!flat)soft=cpu(canvas);
 }
 const look=[...s.angles,s.fov,innerWidth,innerHeight].join('/');
 const idx=video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime;
 if(lastTS===idx&&look===lastLook&&!s.dirty&&s.started===lastStart)return;
 lastTS=idx;lastLook=look;lastStart=s.started;
 const m=rot(...s.angles),z=Math.tan(s.fov*pi/360),p=[z*innerWidth/innerHeight,z,0,0];
 if(soft){soft(m,p);s.dirty=false;return}
 const ratio=Math.min(2,devicePixelRatio||1,2560/innerWidth);
 const w=Math.round(innerWidth*ratio),h=Math.round(innerHeight*ratio);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 flat.g.viewport(0,0,w,h);flat.skyView(m,p,[0,0,0],0,flat.upload(),1,0);
}
// Software fallback for browsers with hardware acceleration switched off.
function cpu(canvas){
 const d=canvas.getContext('2d',{alpha:false}),src=document.createElement('canvas'),v=src.getContext('2d',{willReadFrequently:true});
 const w=1536,h=768;src.width=w;src.height=h;
 let lookup,prev='';
 return (m,p)=>{
  const width=Math.min(900,Math.round(innerWidth*.85)),height=Math.round(width*innerHeight/innerWidth);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const sw=video.videoWidth/(s.item.projection==='sbs'?2:1),sh=video.videoHeight/(s.item.projection==='tb'?2:1);
  v.drawImage(video,0,0,sw,sh,0,0,w,h);
  const input=new Uint32Array(v.getImageData(0,0,w,h).data.buffer),im=d.createImageData(width,height),out=new Uint32Array(im.data.buffer);
  const sig=[lastLook,s.item.yaw].join();
  if(sig!==prev){
   lookup=new Uint32Array(width*height);prev=sig;
   for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++,k++){
    const x=(2*i/width-1)*p[0],y=(1-2*j/height)*p[1],lon=Math.atan2(x*m[0]+y*m[3]-m[6],-x*m[2]-y*m[5]+m[8]);
    const lat=Math.acos(clamp((x*m[1]+y*m[4]-m[7])/Math.hypot(x,y,1),-1,1));
    lookup[k]=Math.min(h-1,Math.floor(h*lat/pi))*w+Math.floor(w*(1.5+lon/tau+(s.item.yaw||0)/360))%w;
   }
  }
  for(let k=0;k<out.length;k++)out[k]=input[lookup[k]];d.putImageData(im,0,0);
 };
}
let session,ref,hw,tex=new Map(),assets=[],sceneOrigin=null,stageYaw=0,filmYaw=0,desired=false;
let head,camDir,heading,menuYaw=0,menuY=0,shown=0,elapsed=0,menuVisible=false,selectedHand,previous,ignoreUntil=0,lookDown=0;
let release='',focused='',hoverTime=0,ringRatio=0,lastDraw=0,lastGaze=false;
const lift=new Map(),sheets=new Map();
let imgBrand,reel=null;
function stopWall(){reel?.close();reel=null}
function startWall(){
 stopWall();
 if(!s.item&&show.wall?.enabled!==false)reel=MediaWall.create(show,1600,0,s.muted);
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
function text2d(ctx,str,x,y,max,size,color='#fff',weight=700){
 ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font=weight+' '+size+'px Manrope,sans-serif';
 ctx.fillText(str,x,y,max);
}
function surface(key,w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;const a=c.getContext('2d');
 paint(a,w,h);const old=tex.get(key);if(old)hw.drop(old);tex.set(key,hw.texture(c,true));
}
function box(a,w,h,bg,fg,round=32){
 a.beginPath();a.roundRect(2,2,w-4,h-4,round);a.fillStyle=bg;a.fill();
 a.lineWidth=3;a.strokeStyle=fg;a.stroke();
}
function caption(key,title,width=560,accent=false){
 surface(key,width,140,(c,w,h)=>{
  box(c,w,h,accent?show.accent:'#161223ed',accent?'#ffffffcc':'#ffffff65',62);
  text2d(c,title,w/2,h/2,w-50,52,accent?'#19142a':'white');
 });
}
function refresh(){
 if(!hw)return;
 for(const [k,v] of tex)hw.drop(v);
 tex.clear();
 show.cards.forEach((card,i)=>surface('card'+i,448,700,(a,w,h)=>{
  box(a,w,h,'#171123',card.tint,36);a.clip();
  if(assets[i])cover(a,card,assets[i],0,0,w,550);
  const grad=a.createLinearGradient(0,245,0,700);
  grad.addColorStop(0,'#14102500');grad.addColorStop(.64,'#141025f9');grad.addColorStop(1,'#141025');
  a.fillStyle=grad;a.fillRect(0,225,w,h);a.fillStyle=card.tint+'27';a.fillRect(0,0,w,h);
  a.save();a.translate(w/2-36,448);a.scale(3,3);a.strokeStyle=card.tint;a.lineJoin=a.lineCap='round';a.lineWidth=1.6;a.stroke(new Path2D(UI.iconPaths[card.icon]||UI.iconPaths.vr));a.restore();
  const lines=t(card.title).split(/[ \u00ad]/);
  if(t(card.title).length>12&&lines.length>=2){
   text2d(a,lines[0]+(t(card.title).includes("\u00ad")?"-":""),w/2,562,w-36,45);text2d(a,lines.slice(1).join(' '),w/2,616,w-36,45);
  }else text2d(a,t(card.title),w/2,582,w-38,50);
  a.lineWidth=9;a.strokeStyle=card.tint;a.stroke();
 }));
 surface('welcome',1536,318,(a,w,h)=>{
  a.shadowColor='#080514';a.shadowBlur=28;
  text2d(a,(tx('welcome')+' '+show.name).toUpperCase(),w/2,68,w-60,51,show.accent);
  text2d(a,t(show.title),w/2,191,w-65,100);
 });
 surface('mark',900,190,(a,w,h)=>{
  a.font='700 92px Manrope,sans-serif';
  let x=0;
  if(imgBrand){
   const b=UI.crop(show,imgBrand);x=108*b[2]/b[3]+30;
   a.drawImage(imgBrand,...b,(w-Math.min(w-220,a.measureText(show.name).width)-x)/2,41,x-30,108);
  }
  text2d(a,show.name,(w+x)/2,98,w-220,92);
 });
 for(const key of ['laserHint','gazeHint','turn','clickMenu','gazeMenu','waiting','error','blocked']){
  surface(key,1500,152,(a,w,h)=>{
   box(a,w,h,'#151326d9','#ffffff38',74);text2d(a,tx(key),w/2,h/2,w-64,55);
  });
 }
 for(const code of UI.tags)caption(code,code.toUpperCase(),200,code===UI.lang);
 for(const key of ['play','pause','lobby','exit','reset','retry','muted','sound'])caption(key,tx(key),550,key==='play'||key==='retry');
 caption('wallPrev',MediaWall.label('prev'),480);
 caption('wallNext',MediaWall.label('next'),480);
 caption('wallQuiet',tx('soundOff'),600);
 caption('wallLoud',tx('soundOn'),600);
 caption('gaze',tx('gaze'),600,s.gaze);
 surface('current',1200,180,(a,w,h)=>{
  a.shadowColor='#080514';a.shadowBlur=20;
  text2d(a,(s.item?t(s.item.title).replace('\u00ad',''):'')+(s.item?.demo&&!s.item.video[UI.lang]?'   ·   '+tx('demo'):''),w/2,90,w-80,80);
 });
}
function resetFocus(){focused='';hoverTime=0;ringRatio=0;lift.clear();ignoreUntil=performance.now()+520}
function center(){
 desired=true;resetFocus();
 if(s.item&&camDir)filmYaw=yaw(camDir);
}
function lobby(){if(session){startWall();release='*';center();menuVisible=false;shown=performance.now();s.menu=false;lookDown=0}}
function film(){
 if(!session)return;
 stopWall();
 filmYaw=yaw(camDir||[0,0,-1]);menuVisible=false;lookDown=0;resetFocus();
 surface('current',1200,180,(a,w,h)=>{a.shadowColor='#080514';a.shadowBlur=18;text2d(a,t(s.item.title).replace('\u00ad','')+(s.item.demo&&!s.item.video[UI.lang]?'   ·   '+tx('demo'):''),w/2,90,w-80,80)});
}
function menu(){
 if(!s.item)return;
 s.menu=true;menuYaw=heading;menuY=clamp(camDir[1]*1.65,-.88,.8);menuVisible=true;resetFocus();
}
function action(id){
 if(!id)return;
 resetFocus();
 if(id.startsWith('card'))act.openMovie(Number(id.slice(4)));
 else if(id==='wallPrev')reel?.step(-1);
 else if(id==='wallNext')reel?.step(1);
 else if(id==='wallPlay')reel?.toggle();
 else if(id==='wallSound')reel?.audio();
 else if(id==='lobby')act.back();
 else if(id==='exit')session?.end();
 else if(id==='reset')center();
 else if(UI.tags.includes(id))act.language(id);
 else if(id==='gaze'){s.gaze=!s.gaze;UI.store('gaze',s.gaze?'1':'0');refresh();ignoreUntil=performance.now()+1300}
 else if(id==='mute')act.toggleSound();
 else if(id==='play'||id==='retry'){act.togglePlay();if(!video.paused)s.menu=false;menuVisible=s.menu}
}
function panels(now,gaze){
 const all=[];
 function put(key,id,angle,y,r,w,h,offset=0,col=show.accent,card=false,origin=sceneOrigin,localY=stageYaw){
  const k=lift.get(id)||0,ang=localY+angle,f=forward(ang),x=right(ang);
  const mid=sum(origin,sum(sum(mul(f,r-(card ? .205 : .075)*k),mul(x,offset)),mul(up,y)));
  const scale=1+k*(card ? .067 : .06);
  all.push({key,id,x,y:up,n:mul(f,-1),center:mid,w:w*scale,h:h*scale,k,col:rgb(col),card});
 }
 if(!s.item){
  const n=show.cards.length;
  const delta=Math.min(.33,2.13/Math.max(1,n-1));const r=2.92,w=Math.min(.844,r*delta*.91);
  put('welcome','',0,1.35,3.55,3.69,.765);
  for(let i=0;i<n;i++){
   const k=i-(n-1)/2,d=now*.001+i*1.04,floating=reduced?0:Math.sin(d*1.41)*.021;
   put('card'+i,'card'+i,k*delta,-.052+floating-.009*k*k,r,w,w*1.56,0,show.cards[i].tint,true);
  }
  put(gaze?'gazeHint':'laserHint','',0,-.995,2.95,2.29,.231);
  [-1,0,1].forEach((num,i)=>put(UI.tags[i],UI.tags[i],num*.13,-1.268,2.9,.32,.222));
  put('exit','exit',.335,-1.268,2.9,.746,.205);
  put('gaze','gaze',-.335,-1.268,2.9,.746,.205);
  if(reel){
   put('mark','',pi,1.83,4.12,1.24,.262);
   const ops=[];
   if(reel.count>1)ops.push(['wallPrev','wallPrev']);
   ops.push([reel.paused?'play':'pause','wallPlay']);
   if(reel.count>1)ops.push(['wallNext','wallNext']);
   if(reel.hasVideo)ops.push([reel.sound?'wallQuiet':'wallLoud','wallSound']);
   ops.push(['reset','reset']);
   ops.forEach(([key,id],i)=>put(key,id,pi+(i-(ops.length-1)/2)*.241,-1.25,3.69,.795,.219));
  }else{
   put('mark','',pi,.385,3.8,2.48,.526);put('turn','',pi,-.025,3.84,3.18,.322);
   put('reset','reset',pi,-.405,3.5,1.17,.302);
  }
  for(const a of [1.97,-1.97])put('reset','reset',a,-.405,3.5,1.17,.302);
 }else{
  const blocked=s.status==='blocked'||s.status==='error',open=s.menu||blocked;
  if(open&&!menuVisible)menu();if(!open)menuVisible=false;
  const b=(key,id,y,x,w,h)=>put(key,id,0,y,2,w,h,x,show.accent,false,head,menuYaw);
  if(open){
   b(s.status||'current','',menuY+.22,0,2.47,s.status ? .249 : .369);
   b('lobby','lobby',menuY-.153,-.61,.578,.165);
   b(s.status==='error'?'retry':video.paused||blocked?'play':'pause',s.status==='error'?'retry':'play',menuY-.153,0,.542,.165);
   b(s.muted?'muted':'sound','mute',menuY-.153,.61,.523,.165);
  }else if(s.status==='waiting'){
   put('waiting','',0,0,2.4,1.84,.186,0,show.accent,false,head,filmYaw);
   put('lobby','lobby',0,-.42,2.4,.74,.205,0,show.accent,false,head,filmYaw);
  }else if(now-s.started<3200){
   put(gaze?'gazeMenu':'clickMenu','',0,-.82,2.6,2.1,.213,0,show.accent,false,head,filmYaw);
  }
 }
 return all;
}
function hit(ray,all){
 let distance=12,id='',target;
 for(const p of all){
  if(!p.id)continue;
  const den=dot(ray.d,p.n);
  if(den>-.07)continue;
  const z=dot(sub(p.center,ray.o),p.n)/den;if(z<=0||z>=distance)continue;
  const v=sub(sum(ray.o,mul(ray.d,z)),p.center);
  if(Math.abs(dot(v,p.x))<=p.w*.5&&Math.abs(v[1])<=p.h*.5){distance=z;id=p.id;target=p}
 }
 return {id,distance,target};
}
function fromController(frame,src){
 if(!src?.targetRaySpace)return null;
 const x=frame.getPose(src.targetRaySpace,ref);
 if(!x)return null;
 const m=x.transform.matrix;
 return {o:pos(m),d:dir(m),src};
}
function pointer(frame){
 if(s.gaze)return null;
 const choices=[];
 for(const a of session.inputSources){
  if(a.targetRayMode!=='tracked-pointer'&&a.targetRayMode!=='transient-pointer')continue;
  const p=fromController(frame,a);if(!p)continue;
  choices.push(p);
 }
 if(!choices.length)return null;
 let winner=choices.find(p=>p.src===selectedHand)||choices.find(p=>p.src.handedness==='right')||choices[0];
 for(const p of choices){
  const old=sheets.get(p.src);
  if(old&&dot(old,p.d)<.9996&&p.src!==winner.src&&dot(sheets.get(winner.src)||winner.d,winner.d)>.99992)winner=p;
  sheets.set(p.src,p.d);
 }
 selectedHand=winner.src;return winner;
}
function trigger(e){
 if(!head||performance.now()<ignoreUntil)return;
 selectedHand=e.inputSource;
 if(s.item&&!s.menu&&!s.status){menu();return}
 const a=fromController(e.frame,e.inputSource);
 const aim=s.gaze||!a?{o:head,d:camDir}:a;
 const pick=hit(aim,panels(performance.now(),s.gaze));
 if(pick.id)action(pick.id);else if(s.item&&!s.status){s.menu=false;menuVisible=false}
}
function draw(now,frame){
 if(!session||session!==frame.session)return;
 session.requestAnimationFrame(draw);
 const pose=frame.getViewerPose(ref);if(!pose)return;
 const m=pose.transform.matrix;
 head=pos(m);camDir=dir(m);heading=yaw(camDir);
 if(!sceneOrigin||desired){sceneOrigin=head.slice();stageYaw=heading;desired=false;if(s.item){filmYaw=heading;menuYaw=heading}}
 const dt=Math.min(.065,(now-lastDraw)*.001);lastDraw=now;
 const rearLook=Math.cos(heading-stageYaw);
 if(reel){
  reel.tick(now,session.visibilityState==='visible'&&rearLook<.16);
  try{hw.syncWall(reel)}catch{stopWall();hw.syncWall(null)}
 }else hw.syncWall(null);
 const ctrl=pointer(frame),gaze=!ctrl;
 let ray=ctrl||{o:head,d:camDir};
 if(s.item&&!s.menu&&!s.status&&gaze&&camDir[1]<-.76){
  if(!lookDown)lookDown=now;
  if(now-lookDown>660){menu();lookDown=0}
 }else lookDown=0;
 const all=panels(now,gaze),aim=hit(ray,all);
 if(release==='*')release=aim.id;
 if(!gaze||release!==aim.id)release='';
 if(aim.id!==focused||gaze!==lastGaze||now<ignoreUntil){focused=aim.id;hoverTime=now;lastGaze=gaze}
 ringRatio=focused&&gaze&&!release?clamp((now-hoverTime)/1700):0;
 if(ringRatio===1&&now>=ignoreUntil){release=focused;action(focused);return}
 for(const p of all)if(p.id)lift.set(p.id,p.k+((focused===p.id?1:0)-p.k)*(1-Math.exp(-11*dt)));
 const {g}=hw,layer=session.renderState.baseLayer;
 let ready=false;
 if(s.item&&s.status!=='error')try{ready=hw.upload()}catch(e){act.tell('error')}
 if(ready&&!previous)elapsed=now;previous=ready;
 g.bindFramebuffer(g.FRAMEBUFFER,layer.framebuffer);
 g.clearColor(.03,.024,.044,1);g.clear(g.COLOR_BUFFER_BIT);
 const alpha=s.item?(ready?clamp((now-elapsed)/340):1):clamp((now-shown)/520);
 for(const view of pose.views){
  const vp=layer.getViewport(view),pr=view.projectionMatrix,mt=view.transform.matrix;
  const localEye=orient(-stageYaw,sub(pos(mt),sceneOrigin));
  const basis=[];for(const col of [0,4,8])basis.push(...orient(s.item?0:-stageYaw,[mt[col],mt[col+1],mt[col+2]]));
  g.viewport(vp.x,vp.y,vp.width,vp.height);
  hw.skyView(basis,[1/pr[0],1/pr[5],pr[8],pr[9]],localEye,view.eye==='right'?1:0,ready,alpha*(s.item&&s.menu ? .52 : 1),filmYaw);
  hw.begin(view);
  for(const o of all){
   if(dot(sub(o.center,head),camDir)<-.25||!tex.get(o.key))continue;
   const ex=o.card?1.19:1;
   hw.quad(o.center,mul(o.x,o.w*.5*ex),mul(o.y,o.h*.5*ex),tex.get(o.key),o.col,0,[o.k,o.w/o.h,s.item?1:alpha,ex]);
  }
  if(!(reel&&rearLook<-.45&&!aim.id)&&(!s.item||s.menu||s.status==='waiting')){
   const distance=aim.id?aim.distance-.008:2.68,end=sum(ray.o,mul(ray.d,distance));
   const tint=aim.target?.col||[.95,.9,1];
   if(ctrl){
    const from=sum(ray.o,mul(ray.d,.048)),half=mul(sub(end,from),.5);
    hw.quad(sum(from,half),mul(unit(cross(ray.d,sub(pos(mt),ray.o))),.0044),half,null,tint,1);
   }
   const size=distance*(gaze ? .013 : .011);
   hw.quad(end,mul(right(heading),size),mul(cross(right(heading),camDir),size),null,tint,2,[0,0,gaze?ringRatio:-1,1]);
  }
 }
}
async function enter(){
 const xr=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','hand-tracking']});
 session=xr;sceneOrigin=null;head=null;release='';selectedHand=null;sheets.clear();resetFocus();
 xr.addEventListener('end',()=>{
  if(session!==xr)return;
  stopWall();session=null;hw?.dispose();hw=null;tex.clear();assets=[];act.xrMode(false);
 },{once:true});
 try{
  const canvas=document.createElement('canvas');
  hw=core(canvas,true);if(!hw)throw Error('WebGL 2');
  await hw.g.makeXRCompatible();
  const layer=new XRWebGLLayer(xr,hw.g,{alpha:false,antialias:false,depth:false,stencil:false,framebufferScaleFactor:1});
  xr.updateRenderState({baseLayer:layer,depthNear:.035,depthFar:24});
  ref=await xr.requestReferenceSpace('local');ref.addEventListener('reset',center);
  await Promise.all([document.fonts.ready,s.room.decode(),...show.cards.map(async(c,i)=>{try{assets[i]=await picture(c.image)}catch{}}),show.logo?picture(show.logo).then(x=>imgBrand=x).catch(()=>{}):null]);
  if(!session)return;
  startWall();refresh();act.xrMode(true);shown=performance.now();previous=false;
  xr.addEventListener('select',trigger);
  xr.addEventListener('squeeze',center);
  xr.addEventListener('visibilitychange',()=>{if(xr.visibilityState!=='visible')reel?.tick(performance.now(),false);if(xr.visibilityState!=='visible'&&s.item){video.pause();s.menu=true}});
  xr.requestAnimationFrame(draw);
 }catch(e){await xr.end().catch(()=>{});throw e}
}
return {desktop,rear,closeRear,center,lobby,film,refresh,enter};
}
