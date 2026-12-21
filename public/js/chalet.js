(function(){
var box=document.getElementById('chalet');if(!box)return;
function win(x,y){return '<rect x="'+x+'" y="'+y+'" width="30" height="30" rx="3" fill="url(#cw)" stroke="#3a2015" stroke-width="4"/><path d="M'+(x+15)+' '+y+'v30M'+x+' '+(y+15)+'h30" stroke="#3a2015" stroke-width="2"/>'}
function pin(x,h){return '<path d="M'+x+' '+(190-h)+'l'+h*.3+' '+h+'h-'+h*.6+'z" fill="#14473a"/><path d="M'+x+' '+(190-h)+'l'+h*.1+' '+h*.34+'l-'+h*.1+' -5l-'+h*.1+' 5z" fill="#eef7fd"/>'}
var s='<svg viewBox="0 0 320 220"><defs><radialGradient id="cw"><stop stop-color="#fff6c8"/><stop offset="1" stop-color="#f0a237"/></radialGradient><radialGradient id="ch"><stop stop-color="#ffc56e" stop-opacity=".5"/><stop offset="1" stop-color="#ffc56e" stop-opacity="0"/></radialGradient><radialGradient id="cs"><stop offset=".3" stop-color="#e8f3fb" stop-opacity=".85"/><stop offset="1" stop-color="#cfe3f1" stop-opacity="0"/></radialGradient></defs><ellipse cx="160" cy="130" rx="150" ry="90" fill="url(#ch)"/><ellipse cx="160" cy="194" rx="160" ry="24" fill="url(#cs)"/>'+pin(38,96)+pin(66,62)+pin(268,108)+pin(295,66);
s+='<path d="M208 70V35h22v55" fill="#7c3b30"/><rect x="204" y="30" width="30" height="8" rx="4" fill="#eef7fd"/>';
for(var i=0;i<3;i++)s+='<circle class="fum" style="animation-delay:-'+i*1.3+'s" cx="219" cy="24" r="8" fill="#dfeaf2"/>';
s+='<path d="M90 105L160 52l70 53v85H90z" fill="#80492b"/>';
for(i=112;i<190;i+=13)s+='<path d="M90 '+i+'h140" stroke="#4c2918" stroke-width="2"/>';
s+='<path d="M70 115L160 42l90 73-8 9-82-64-82 64z" fill="#8e2f3d"/><path d="M68 112L160 37l92 75q-12 10-20-4-10 10-20-6L160 58l-44 36q-9 17-21 8-12 18-27 10z" fill="#f4faff"/>';
s+=win(103,132)+win(187,132)+win(145,83)+'<path d="M143 190v-42q17-19 34 0v42z" fill="#5a2f1b" stroke="#e0b867" stroke-width="2"/><circle cx="170" cy="168" r="2.5" fill="#ffd98a"/><circle cx="160" cy="132" r="9" fill="none" stroke="#2f7d52" stroke-width="6"/><circle cx="160" cy="141" r="3.5" fill="#d5404f"/>';
for(i=0;i<15;i++)s+='<circle class="amp" style="animation-delay:-'+(i%4)*.4+'s" cx="'+(90+i*10)+'" cy="'+(120+Math.sin(i*.9)*4)+'" r="2.8" fill="'+['#ffd98a','#ff6f83','#8fd3ff','#86e3b4'][i%4]+'"/>';
box.innerHTML=s+'</svg>';
var css=document.createElement('style');css.textContent='#chalet{display:block;width:min(340px,92vw);margin:0 auto -8px;padding:0;background:none;border:0;cursor:pointer;transition:transform .9s cubic-bezier(.6,0,.9,.4),filter .3s;transform-origin:50% 76%}#chalet svg{display:block;width:100%;overflow:visible}#chalet:hover{filter:brightness(1.13)}#chalet.go{transform:scale(9);position:relative;z-index:20}.fum{animation:fum 4s linear infinite;opacity:0}@keyframes fum{15%{opacity:.6}to{transform:translate(22px,-40px);opacity:0}}.amp{animation:amp 1.6s infinite alternate}@keyframes amp{to{opacity:.3}}#atelier{position:fixed;inset:0;z-index:999;background:#160d09;opacity:0;transition:opacity .7s;overflow:hidden;touch-action:none}#atelier canvas{display:block}#atelier button{position:absolute;top:calc(14px + env(safe-area-inset-top));left:14px;padding:10px 16px;border-radius:30px;border:1px solid #e0b867;background:#2a1710;color:#fff1d0;cursor:pointer}.bulle{position:absolute;transform:translate(-50%,-100%);background:#fffaf0;color:#2a1710;padding:8px 12px;border-radius:16px;font:700 13px/1.3 system-ui;width:max-content;max-width:150px;text-align:center;pointer-events:none}';document.head.appendChild(css);
var busy=false;
function lib(){return window.THREE?Promise.resolve():new Promise(function(ok,ko){var j=document.createElement('script');j.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';j.onload=ok;j.onerror=function(){j.remove();ko()};document.head.appendChild(j)})}
box.onclick=function(){if(busy)return;busy=true;box.classList.add('go');Promise.all([lib(),new Promise(function(r){setTimeout(r,850)})]).then(open).catch(function(){busy=false;box.classList.remove('go')})};

function open(){
var T=THREE,el=document.createElement('div');el.id='atelier';document.body.appendChild(el);
var R=new T.WebGLRenderer({antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;el.appendChild(R.domElement);
var S=new T.Scene();S.background=new T.Color('#160d09');var C=new T.PerspectiveCamera(45,1,.1,100),mats={};
function mat(c,e){return mats[c+e]||(mats[c+e]=new T.MeshStandardMaterial({color:c,roughness:.75,emissive:e?c:'#000'}))}
function add(g,c,x,y,z,p,e){var m=new T.Mesh(g,mat(c,e));m.position.set(x,y,z);m.castShadow=!e;m.receiveShadow=true;(p||S).add(m);return m}
function B(w,h,d,c,x,y,z,p,e){return add(new T.BoxGeometry(w,h,d),c,x,y,z,p,e)}
function O(r,c,x,y,z,p,e){return add(new T.SphereGeometry(r,20,16),c,x,y,z,p,e)}
function Y(a,b,h,c,x,y,z,p){return add(new T.CylinderGeometry(a,b,h,16),c,x,y,z,p)}
function grp(x,y,z,p){var g=new T.Group();g.position.set(x,y,z);(p||S).add(g);return g}
function gift(w,c,x,y,z,p){var g=grp(x,y,z,p);B(w,w*.8,w,c,0,0,0,g);B(w*1.03,w*.82,w*.18,'#f3d27a',0,0,0,g);B(w*.18,w*.82,w*1.03,'#f3d27a',0,0,0,g);O(w*.14,'#f3d27a',0,w*.48,0,g);return g}
var COL=['#c23b4a','#2c7a55','#2f6f9f','#8a4fa8','#e08a2e'];
// pièce : plancher, mur en rondins, poutres
for(var i=-12;i<=12;i++)B(.98,.2,14,i%2?'#7a4a2b':'#6b3f24',i,-.1,1);
for(i=0;i<18;i++){var l=Y(.24,.24,26,i%2?'#8a5533':'#754428',0,.2+i*.44,-4.3);l.rotation.z=Math.PI/2}
[-7,-3.5,3.5,7].forEach(function(x){B(.35,8,.35,'#4a2a18',x,4,-3.95)});B(26,.45,.45,'#4a2a18',0,5.7,-3.6);
// fenêtres enneigées
var snow=[];[-5.2,5.2].forEach(function(x){B(2,1.9,.1,'#20456b',x,3.5,-4,0,1);B(2,.4,.15,'#eef7fd',x,2.75,-3.95);for(var k=0;k<22;k++){var f=O(.03,'#ffffff',x+Math.random()*1.8-.9,2.7+Math.random()*1.7,-3.88,0,1);snow.push(f)}B(.1,1.9,.2,'#4a2a18',x,3.5,-3.85);B(2.2,.14,.25,'#4a2a18',x,4.45,-3.9);B(2.2,.14,.4,'#4a2a18',x,2.5,-3.85)});
// cheminée
B(2.4,2.5,.7,'#8d4a3c',0,1.25,-3.8);B(2.8,.22,1,'#4a2a18',0,2.55,-3.75);B(1.4,1.4,.1,'#140a06',0,.75,-3.42);
var flammes=[-.3,0,.3].map(function(x){return add(new T.ConeGeometry(.22,.8,8),x?'#ff7a1a':'#ffd23f',x,.55,-3.3,0,1)});
var feu=new T.PointLight('#ff8a30',1.4,9);feu.position.set(0,1,-2.6);S.add(feu);
var clock=grp(0,3.6,-3.95);var d=Y(.55,.55,.15,'#fff4dc',0,0,0,clock);d.rotation.x=Math.PI/2;add(new T.TorusGeometry(.57,.08,8,32),'#e0b867',0,0,.1,clock);var aig=grp(0,0,.14,clock);B(.05,.4,.03,'#222222',0,.18,0,aig);
// étagères, sapin, traîneau
[-2.5,2.5].forEach(function(x){[2,3.1,4.2].forEach(function(y,j){B(1.9,.1,.6,'#4a2a18',x,y,-3.8);for(var k=0;k<3;k++){var px=x-.6+k*.6;if((j+k)%3)gift(.34,COL[(j*2+k)%5],px,y+.2,-3.8);else{O(.18,'#b98556',px,y+.23,-3.8);O(.13,'#b98556',px,y+.48,-3.8)}}})});
[0,1,2].forEach(function(k){add(new T.ConeGeometry(1.1-k*.27,1.2,20),'#17523d',-6,1+k*.7,-2.6)});for(i=0;i<16;i++){var a=i*2.4,h=.7+i*.13,r=1.05-i*.055;O(.08,COL[i%5],-6+Math.sin(a)*r,h,-2.6+Math.cos(a)*r,0,1)}O(.18,'#ffd23f',-6,3.2,-2.6,0,1);
var luge=grp(5.9,0,-.4);B(1.7,.6,1.1,'#a5202f',0,.65,0,luge);B(.25,1,1.1,'#a5202f',.85,1.1,0,luge);[-.5,.5].forEach(function(z){B(2.2,.1,.1,'#e0b867',0,.15,z,luge)});for(i=0;i<5;i++)gift(.5,COL[i],-.5+(i%3)*.45,1.2+(i>2)*.4,(i%2)*.3-.15,luge);
// guirlandes
var amp=[];for(i=0;i<=44;i++){var x=-9+i*.41,y=5.35-Math.abs(Math.sin(i*.45))*.5;amp.push(O(.075,['#ffd98a','#ff6f83','#8fd3ff','#86e3b4'][i%4],x,y,-3,0,1))}
// tapis roulant
B(8,.3,1.1,'#35363c',0,.75,1.5);B(8.1,.1,.1,'#e0b867',0,.86,2.08);[-3.8,-1.3,1.3,3.8].forEach(function(x){B(.2,.65,.8,'#4a2a18',x,.32,1.5)});
var rl=[];for(i=0;i<20;i++)rl.push(B(.07,.02,1,'#60616a',0,.91,1.5));
var colis=[];for(i=0;i<6;i++){var sz=i==3?.75:.34+(i%3)*.08;var c=gift(sz,COL[i%5],0,.9+sz*.4,1.5);colis.push(c)}
// établis
[-1.7,1.7].forEach(function(x){B(1.8,.15,.8,'#a06a40',x,1,-1.2);[-.75,.75].forEach(function(o){B(.12,1,.6,'#4a2a18',x+o,.5,-1.2)})});
var roul=Y(.12,.12,1,'#c23b4a',-2,1.2,-1.1);roul.rotation.z=1.57;var paq=gift(.4,'#2f6f9f',-1.35,1.25,-1.2);var ours=grp(1.7,1.25,-1.2);O(.2,'#b98556',0,0,0,ours);O(.15,'#b98556',0,.28,0,ours);[-.11,.11].forEach(function(x){O(.06,'#b98556',x,.42,0,ours)});
// lutins
var TL=new T.TextureLoader();
function lutin(n,x,z,tenue,bas,poil,long,repliques){
var g=grp(x,0,z),corps=grp(0,0,0,g),bras=[];
[-.2,.2].forEach(function(o){Y(.12,.1,.55,bas,o,.42,0,g);O(.17,'#3a2015',o,.14,.08,g).scale.set(1,.7,1.5);O(.07,'#f3d27a',o,.2,.37,g)});
Y(.25,.48,.85,tenue,0,1.1,0,corps);Y(.38,.4,.12,'#2a1710',0,.95,0,corps);B(.16,.14,.05,'#f3d27a',0,.95,.4,corps);Y(.34,.34,.1,'#fff4dc',0,1.54,0,corps);
[-1,1].forEach(function(k){var a=grp(k*.34,1.45,0,corps);Y(.09,.11,.6,tenue,0,-.28,0,a);O(.12,'#d9a27c',0,-.62,0,a);a.rotation.z=k*.3;bras.push(a)});
var t=grp(0,2.02,0,corps);var peau=['#c98d6c','#d2a086','#b98262','#cc9474'][n-1];
O(.5,peau,0,0,0,t);var tx=TL.load('/images/elfes/elfe'+n+'.png');
var face=new T.Mesh(new T.SphereGeometry(.512,32,32,1.5708-.98,1.96,.55,2.05),new T.MeshBasicMaterial({map:tx,transparent:true,color:'#f4e6da'}));t.add(face);
var ch=add(new T.SphereGeometry(.54,24,12,0,6.283,0,.8),poil,0,.02,-.04,t);ch.rotation.x=-.25;
var dos=add(new T.SphereGeometry(.54,24,16,Math.PI+.35,Math.PI-.7,.5,long?2:1.4),poil,0,0,-.02,t);if(long)Y(.4,.46,.55,poil,0,-.3,-.25,t);
[-.5,.5].forEach(function(o){var e=add(new T.ConeGeometry(.1,.36,8),peau,o*1.08,.02,0,t);e.rotation.z=-o*2.4});
var bo=grp(0,.4,-.05,t);bo.rotation.x=-.2;add(new T.ConeGeometry(.38,.7,20),tenue,0,.3,0,bo);var rb=add(new T.TorusGeometry(.37,.07,8,24),'#fff4dc',0,0,0,bo);rb.rotation.x=1.57;O(.1,'#f3d27a',0,.68,0,bo);
var b=document.createElement('div');b.className='bulle';b.hidden=true;el.appendChild(b);
return{g:g,c:corps,t:t,a:bras,b:b,x:x,r:repliques,n:n,fin:0,i:0,saut:0}}
var L=[
lutin(1,-1.7,-2,'#c23b4a','#2c7a55','#2b1a12',1,['Qui a encore pris le scotch ?!','Ce n’est pas le bon ruban !','Un nœud parfait. Comme moi.','Quelqu’un a vu mes ciseaux ?']),
lutin(2,-3.3,.4,'#2c7a55','#c23b4a','#17100d',1,['Attention, le cadeau arrive !','J’ai encore oublié l’étiquette…','C’est qui qui a emballé ça ?!','Il est énorme celui-là !']),
lutin(3,1.7,-2,'#7a4aa8','#e08a2e','#1d120c',0,['Il manque une oreille à ce nounours.','On est en retard, dépêchez-vous !','Quelqu’un veut un chocolat chaud ?','Atchoum ! Pardon, la neige.']),
lutin(4,3.3,.4,'#2f6f9f','#f3d27a','#4a2d1a',0,['Le Père Noël va bientôt passer !','Encore un pour le traîneau !','La liste est fausse ou c’est moi ?','La Skelly Fest, ça se mérite !'])];
S.add(new T.HemisphereLight('#ffe6c4','#3a2418',.65));var sun=new T.DirectionalLight('#ffd9a0',.7);sun.position.set(-3,8,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);var sc=sun.shadow.camera;sc.left=sc.bottom=-9;sc.right=sc.top=9;S.add(sun);
var out=document.createElement('button');out.textContent='← Sortir du chalet';el.appendChild(out);
var W,H,D;function size(){W=el.clientWidth;H=el.clientHeight;R.setSize(W,H);C.aspect=W/H;C.updateProjectionMatrix();D=Math.max(10.5,13/C.aspect)}size();addEventListener('resize',size);
var mx=0;el.onpointermove=function(e){mx=e.clientX/W-.5};
var t0=performance.now(),raf,next=1,last=-1,v=new T.Vector3();
function dire(l,txt,t){l.b.textContent=txt;l.b.hidden=false;l.fin=t+3;l.saut=t}
function tick(now){raf=requestAnimationFrame(tick);var t=(now-t0)/1000;
var z=Math.max(0,1-t/2),k=z*z;C.position.set(mx*2+Math.sin(t*.2)*.3,3.6+D*.08,D+k*6);C.lookAt(0,1.7,-1);
rl.forEach(function(r,i){r.position.x=(i*.4+t*.7)%8-4});
colis.forEach(function(c,i){c.position.x=(i*1.4+t*.7)%8.4-4.2;c.visible=Math.abs(c.position.x)<3.9});
L.forEach(function(l,i){var w=t*(2.4+i*.5)+i;l.c.position.y=Math.abs(Math.sin(w))*.05;l.t.rotation.set(Math.sin(w*.5)*.08,Math.sin(t*.6+i*2)*.25,Math.sin(t*.9+i)*.07);
l.a[0].rotation.x=-1+Math.sin(w*2)*.45;l.a[1].rotation.x=-1+Math.cos(w*2)*.45;
var j=t-l.saut;l.g.position.y=j<.6?Math.sin(j/.6*Math.PI)*.35:0;
if(i%2)l.g.position.x=l.x+Math.sin(t*.45+i)*.55;
var fete=(t+i*7)%29<3&&t>6;l.g.rotation.y=fete?t*5:-l.x*.08;if(fete)l.a[0].rotation.z=-2.5;else l.a[0].rotation.z=-.3;
if(t>l.fin)l.b.hidden=true;
if(!l.b.hidden){v.set(l.g.position.x,3.25,l.g.position.z).project(C);l.b.style.left=Math.max(80,Math.min(W-80,(v.x+1)*W/2))+'px';l.b.style.top=(1-v.y)*H/2+'px'}});
paq.rotation.y=t*.8;ours.rotation.y=Math.sin(t*2)*.5;roul.rotation.x=t*3;
if(t>next){var n;do n=Math.random()*4|0;while(n==last);last=n;var l=L[n];dire(l,l.r[l.i++%l.r.length],t);next=t+2+Math.random()*3}
flammes.forEach(function(f,i){f.scale.y=.8+Math.sin(t*9+i*2)*.25});feu.intensity=1.3+Math.sin(t*11)*.2+Math.random()*.15;
amp.forEach(function(a,i){a.scale.setScalar(1+Math.sin(t*3+i)*.25)});
snow.forEach(function(f){f.position.y-=.006;if(f.position.y<2.7)f.position.y=4.4});aig.rotation.z=-t*.3;
R.render(S,C)}
raf=requestAnimationFrame(tick);requestAnimationFrame(function(){el.style.opacity=1});
function close(){cancelAnimationFrame(raf);removeEventListener('resize',size);removeEventListener('keydown',esc);S.traverse(function(o){if(o.geometry)o.geometry.dispose()});R.dispose();R.forceContextLoss();el.remove();box.classList.remove('go');busy=false}
function esc(e){if(e.key=='Escape')close()}
out.onclick=close;addEventListener('keydown',esc);out.focus();
}
})();
