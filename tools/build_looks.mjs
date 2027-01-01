// Builds css/looks.css and img/looks/*.svg: ten backgrounds (bg-*) and ten whole themes (th-*).   node tools/build_looks.mjs
import fs from 'node:fs';
const R=new URL('../',import.meta.url).pathname;

let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}; const r=(a,b)=>a+rnd()*(b-a); const f=n=>n.toFixed(1);
const W=1600,H=1000;
const svg=(id,body,w=W,h=H,par='xMidYMax slice')=>{fs.writeFileSync(R+`img/looks/${id}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="${par}">${body}</svg>\n`);return `url(../img/looks/${id}.svg)`};
const lg=(id,...s)=>`<linearGradient id="${id}" x2="0" y2="1">${s.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const rg=(id,cx,cy,rr,...s)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${rr}">${s.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const rect=(fill,x=0,y=0,w=W,h=H,e='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${e}/>`;
// solid silhouettes (45 x 45) after the site's own classic pieces
const P={
 P:'M22.5 9c-2.2 0-4 1.8-4 4 0 .9.3 1.7.8 2.4C17.3 16.5 16 18.6 16 21c0 2 .9 3.8 2.4 5C15.4 27.100 11 31.600 11 39.500H34c0-7.900-4.400-12.400-7.400-13.500C28 24.800 29 23 29 21c0-2.400-1.300-4.500-3.300-5.600.5-.7.8-1.500.8-2.400 0-2.200-1.800-4-4-4z',
 N:'M22 10C32.500 11 38.500 18 38 39H15c0-9 10-6.500 8-21 .4 2.900-5.500 7.400-8 9-3 2-2.800 4.300-5 4-1-.9 1.400-3 0-3-1 0 .2 1.200-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.900-1.900 2-3.500c-.7-1-.5-2-.5-3 1-1 3 2.500 3 2.500h2S19.300 8 21 7c1 0 1 3 1 3z',
 R:'M9 39h27v-3h-3v-4l-2-2.500V17l3-3V9h-4v2h-5V9h-5v2h-5V9h-4v5l3 3v12.500L12 32v4H9z',
 B:'M22.500 5a2.500 2.500 0 0 0-1.400 4.600C17 13 14 16.500 14 21c0 3 1.500 5 3 6.500L15.500 32l-2 4H9v3h27v-3h-4.500l-2-4-1.500-4.500c1.500-1.500 3-3.500 3-6.500 0-4.500-3-8-7.100-11.400A2.500 2.500 0 0 0 22.500 5z',
 K:'M21 5v2.500h-2.500v3H21V13c-2 .8-3.500 2.500-3 5-5-5-13-2-12 5 .5 3.500 4 5.500 5.500 8V39h22v-8c1.500-2.500 5-4.500 5.500-8 1-7-7-10-12-5 .5-2.500-1-4.200-3-5v-2.500h2.500v-3H24V5z',
 Q:'M6 10a2.500 2.500 0 1 0 1 4.500L11 29l1 3-1 7h23l-1-7 1-3 4-14.500a2.500 2.500 0 1 0-1.500-.5L31 22l-1.500-10a2.500 2.500 0 1 0-2 0L22.500 21l-5-9a2.500 2.500 0 1 0-2 0L14 22 8.500 14A2.500 2.500 0 0 0 6 10z'};
const pc=(k,x,y,s,fill,e='')=>`<path d="${P[k]}" transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="${fill}" ${e}/>`;
const noise=(id,freq,oct,col,a,extra='')=>`<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="4" ${extra}/><feColorMatrix values="0 0 0 0 ${col[0]} 0 0 0 0 ${col[1]} 0 0 0 0 ${col[2]} ${a}"/></filter>`;
const ridge=(y,amp,step,fill,peaky=1)=>{let d=`M-20 ${H}V${f(y)}`,up=1;for(let x=-20;x<=W+step;x+=step*r(.6,1.3)){d+=peaky?`L${f(x)} ${f(y-(up?r(.5,1):r(0,.3))*amp)}`:'';up=!up}return `<path d="${d}V${H}Z" fill="${fill}"/>`};
const hill=(y,amp,n,fill,ph=r(0,6))=>{let d=`M0 ${H}`;for(let x=0;x<=W;x+=20)d+=`L${x} ${f(y+Math.sin(x/W*n*6.28+ph)*amp+Math.sin(x/W*n*13+ph*2)*amp*.3)}`;return `<path d="${d}V${H}Z" fill="${fill}"/>`};
const pine=(x,y,h,fill)=>{const w=h*.36;let d=`M${f(x)} ${f(y-h)}`;const n=5;for(let i=1;i<=n;i++){const yy=y-h+h*i/n*.94,ww=w*i/n;d+=`L${f(x+ww)} ${f(yy)}L${f(x+ww*.5)} ${f(yy-h*.02)}`}d+=`L${f(x+w*.07)} ${f(y)}H${f(x-w*.07)}`;for(let i=n;i>=1;i--){const yy=y-h+h*i/n*.94,ww=w*i/n;d+=`L${f(x-ww*.5)} ${f(yy-h*.02)}L${f(x-ww)} ${f(yy)}`}return `<path d="${d}Z" fill="${fill}"/>`};
const pines=(w,y,h,step,fill)=>{let s='';for(let x=-10;x<w+20;x+=step*r(.6,1.2))s+=pine(x,y+r(0,14),h*r(.6,1.1),fill);return s};
/** a chessboard running to the horizon */
const floor=(y0,a,b,vp=W*.55)=>{let s='';const rows=9,ys=[...Array(rows+1)].map((_,i)=>y0+(H-y0)*Math.pow(i/rows,2.1)),at=(c,y)=>vp+(c-10)*(6+(y-y0)/(H-y0)*240);for(let i=0;i<rows;i++)for(let c=-12;c<32;c++){const A=at(c,ys[i]),B=at(c+1,ys[i]),C=at(c+1,ys[i+1]),D=at(c,ys[i+1]);if((i+c)&1||C<0||D>W)continue;s+=`M${f(A)} ${f(ys[i])}L${f(B)} ${f(ys[i])}L${f(C)} ${f(ys[i+1])}L${f(D)} ${f(ys[i+1])}Z`}return rect(a,0,y0,W,H-y0)+`<path d="${s}" fill="${b}"/>`};
const lines=(w,h,s,c,o,wd=1)=>{let d='';for(let x=0;x<=w;x+=s)d+=`M${x} 0V${h}`;for(let y=0;y<=h;y+=s)d+=`M0 ${y}H${w}`;return `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${wd}" fill="none"/>`};
const tile=(w,h)=>`0 0 / ${w}px ${h}px`;

const B=[];   // id, name, light page?, --bg, background layers
// 1
B.push(['slate','Slate',0,'#34424e',`radial-gradient(120% 90% at 60% -10%, #4b5d6c, transparent 70%), linear-gradient(#34424e, #2b3742)`]);
// 2
B.push(['walnut','Walnut board',0,'#4b2f20',`radial-gradient(110% 90% at 60% 0, rgba(255,205,150,.14), rgba(0,0,0,.2)), ${svg('walnut',`<defs>${noise('g','.004 .11',3,[.12,.05,.02],'0 0 0 1.1 -.35')}</defs>`+rect('#4b2f20',0,0,640,640)+[...Array(16)].map((_,i)=>(i+(i>>2))&1?rect('#5f3d29',i%4*160,(i>>2)*160,160,160):'').join('')+rect('#000',0,0,640,640,'filter="url(#g)"'),640,640)} ${tile(640,640)}`]);
// 3
B.push(['baize','Green baize',0,'#1d5543',`radial-gradient(75% 75% at 58% 30%, rgba(120,220,170,.1), transparent 70%), radial-gradient(120% 120% at 58% 40%, transparent 50%, rgba(0,20,14,.45)), ${svg('baize',`<defs>${noise('g','.8 .5',2,[0,.1,.06],'0 0 0 .9 -.28')}</defs>`+rect('#1d5543',0,0,300,300)+rect('#000',0,0,300,300,'filter="url(#g)"'),300,300)} ${tile(300,300)}`]);
// 4
{const t=fs.readFileSync(R+'img/topo.svg','utf8').replace('stroke="#000"','stroke="#266379"');fs.writeFileSync(R+'img/looks/contours.svg',t);
B.push(['contours','Contours',0,'#144152',`radial-gradient(100% 90% at 70% 0, rgba(90,190,200,.14), transparent 70%), url(../img/looks/contours.svg) 50% 50% / 900px, #144152`]);}
// 5: knight routes on squared paper
{let s=rect('#234a8a',0,0,1280,1280)+lines(1280,1280,80,'#fff',.1);const J=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
for(let k=0;k<9;k++){let x=1+((k*5)%15),y=1+((k*7+3)%15),d=`M${x*80+40} ${y*80+40}`,dots='';const st=[x,y];for(let i=0;i<5;i++){let m,q=0;do{m=J[Math.floor(rnd()*8)]}while((x+m[0]<0||x+m[0]>15||y+m[1]<0||y+m[1]>15)&&q++<40);x+=m[0];y+=m[1];d+=`L${x*80+40} ${y*80+40}`;dots+=`<circle cx="${x*80+40}" cy="${y*80+40}" r="5" fill="#bcd6ff" fill-opacity=".42"/>`}
s+=`<path d="${d}" fill="none" stroke="#bcd6ff" stroke-opacity=".28" stroke-width="2" stroke-dasharray="7 7"/>${dots}${pc('N',st[0]*80+7,st[1]*80+5,1.5,'#bcd6ff','fill-opacity=".2"')}`}
B.push(['routes','Knight routes',0,'#234a8a',`linear-gradient(rgba(10,25,60,0), rgba(10,25,60,.35)), ${svg('routes',s,1280,1280)} ${tile(1280,1280)}`]);}
// 6
{const w=480,h=240;let s=rect('#eef1ea',0,0,w,h);for(let i=0;i<6;i++)s+=`<path d="M0 ${i*40+.5}H${w}" stroke="#7fa6c9" stroke-opacity=".38"/>`;
s+=`<path d="M60.500 0V${h}M270.500 0V${h}" stroke="#7fa6c9" stroke-opacity=".38"/><path d="M.5 0V${h}M3.500 0V${h}" stroke="#d2625c" stroke-opacity=".4"/>`;
B.push(['scoresheet','Scoresheet',1,'#eef1ea',`${svg('scoresheet',s,w,h)} 216px 60px / ${w}px ${h}px`]);}
// 7
{const s=`<defs>${lg('s',[0,'#3a1e52'],[.45,'#8a3358'],[.75,'#d9693f'],[1,'#f0a050'])}${rg('u',.5,.5,.5,[0,'#ffe3a0'],[.3,'#ffc56b',.7],[1,'#ffb055',0])}${lg('v',[0,'#2a1238',.1],[1,'#1d0d2c',.75])}</defs>`+rect('url(#s)',0,0,W,760)+`<circle cx="1180" cy="690" r="330" fill="url(#u)" opacity=".75"/><circle cx="1180" cy="690" r="74" fill="#ffe2a2"/>`+hill(725,16,2,'#6b2a50',1)+floor(745,'#4a2148','#7c3a50',980)
+pc('K',1425,640,5.600,'#241030')+pc('P',1360,800,2.600,'#2c1338')+pc('N',205,720,4,'#241030')+rect('url(#v)',0,745,W,255);
B.push(['dusk','Board at dusk',0,'#5b2850',`linear-gradient(rgba(30,12,45,.42), rgba(30,12,45,.6) 62%, rgba(30,12,45,.3)), ${svg('dusk',s)} 50% 100% / cover`]);}
// 8
{const w=480,c=['N','R','P','Q','B','K','P','N'];let s=rect('#6a2436',0,0,w,w);for(let i=0;i<16;i++){const x=i%4,y=i>>2;s+=`<g transform="translate(${x*120+60} ${y*120+60}) rotate(${(x+y)&1?-14:12})">${pc(c[(x*3+y*5)%8],-41,-44,1.820,(x+y)&1?'#7d3044':'#571b2b')}</g>`}
B.push(['staunton','Scattered pieces',0,'#6a2436',`radial-gradient(100% 90% at 60% 0, rgba(255,170,160,.12), rgba(30,0,10,.3)), ${svg('staunton',s,w,w)} ${tile(w,w)}`]);}
// 9
{const v=(id,fr,sd,w,a)=>`<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${fr}" numOctaves="5" seed="${sd}"/><feColorMatrix values="0 0 0 0 .44 0 0 0 0 .47 0 0 0 0 .52 1 0 0 0 0"/><feComponentTransfer><feFuncA type="table" tableValues="${w.map(x=>x*a).join(' ')}"/></feComponentTransfer></filter>`;
const s=`<defs>${v('m','.0016 .0034',8,[0,0,0,0,0,0,0,0,0,.1,1,.1,0,0,0,0,0,0,0,0,0],.34)}${v('k','.003 .006',23,[0,0,0,0,0,0,0,0,0,0,.05,1,.05,0,0,0,0,0,0,0,0,0,0],.2)}${v('n','.0018 .003',5,[0,0,0,.1,.5,1,1],.32)}</defs>`+rect('#eff1f2')+['n','m','k'].map(k=>`<g transform="rotate(-24 800 500)">${rect('#000',-300,-400,2200,1800,`filter="url(#${k})"`)}</g>`).join('');
B.push(['marble','White marble',1,'#eceff1',`${svg('marble',s)} 50% 50% / cover`]);}
// 10
{seed=21;const s=`<defs>${lg('s',[0,'#2c4a6b'],[.6,'#5c86a3'],[1,'#8fb2bf'])}</defs>`+rect('url(#s)')+ridge(520,230,130,'#4d7792')+ridge(690,200,115,'#36607e')+ridge(830,170,100,'#274a66')+pines(W,960,120,34,'#234159')+pines(W,1010,130,40,'#183047');
B.push(['mist','Mountain mist',0,'#35566f',`linear-gradient(rgba(14,32,50,.5), rgba(14,32,50,.5) 50%, rgba(14,32,50,.2)), ${svg('mist',s)} 50% 100% / cover`]);}

/* ---- whole themes: p page, c card, accent..., bar colours and bar art */
const T=[];
// 1
{const pan=rect('#4a2d1b',0,0,320,420)+`<defs>${noise('g','.05 .004',3,[.1,.04,.01],'0 0 0 1.200 -.4')}</defs>`+rect('#000',0,0,320,420,'filter="url(#g)"')+`<path d="M0 0H320V420H0Z" fill="none" stroke="#2c190d" stroke-width="5"/><path d="M34 380V34H286" fill="none" stroke="#28160b" stroke-width="4"/><path d="M286 34V380H34" fill="none" stroke="#7a5234" stroke-width="3"/><path d="M46 46H274V368H46Z" fill="#fff" fill-opacity=".025"/>`;
const q=rect('#15392c',0,0,54,54)+`<path d="M0 0L27 27L0 54M54 0L27 27L54 54" stroke="#0c261c" stroke-width="2.500" fill="none"/><path d="M0 2L25 27M54 2L29 27" stroke="#2a5b48" stroke-width="1" fill="none"/><circle cx="27" cy="27" r="2.600" fill="#c9a04e"/><circle r="2.600" fill="#c9a04e"/><circle cx="54" r="2.600" fill="#c9a04e"/><circle cy="54" r="2.600" fill="#c9a04e"/><circle cx="54" cy="54" r="2.600" fill="#c9a04e"/>`;
T.push({id:'club',name:'Club room',bg:'#4a2d1b',page:`radial-gradient(90% 80% at 58% 0, rgba(255,196,110,.26), rgba(15,6,0,.42)), ${svg('club',pan,320,420)} ${tile(320,420)}`,card:'#2b190f',text:'#f8ecd9',muted:'#dcc4a6',dim:'#b89f83',line:'#674530',a:'#e0b860',ah:'#f2d592',al:'#cba24a',as:'#7e5f22',on:'#231603',hero:'#4b3518',side:'#15392c',bar:`linear-gradient(rgba(10,32,24,.55), rgba(10,32,24,.55)), ${svg('club-bar',q,54,54)} ${tile(54,54)}`,bt:'#f3ead2',bl:'#b08d47',on2:'#0b2219',sq:['#ecd3a4','#8f5a34']});}
// 2
T.push({id:'blueprint',name:'Blueprint',bg:'#1a4a94',page:`${svg('blueprint',rect('#1a4a94',0,0,800,800)+lines(800,800,20,'#fff',.07)+lines(800,800,100,'#fff',.16)+`<g fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.500"><circle cx="600" cy="600" r="150"/><circle cx="600" cy="600" r="94" stroke-dasharray="6 6"/><path d="M420 600H780M600 420V780"/></g>${pc('N',525,520,3.400,'none','stroke="#fff" stroke-opacity=".5" stroke-width=".5"')}${pc('R',100,110,4,'none','stroke="#fff" stroke-opacity=".32" stroke-width=".4"')}<path d="M100 320H280M100 312V328M280 312V328" stroke="#fff" stroke-opacity=".32"/>`,800,800)} 216px 60px / 800px 800px`,card:'#173f7f',text:'#f4f9ff',muted:'#d3e4fb',dim:'#a3c0e8',line:'#4d7dc2',a:'#ffe066',ah:'#ffeb9c',al:'#f2cf45',as:'#a8861a',on:'#14233f',hero:'#2b62b3',side:'#12356d',bar:`${svg('blueprint-bar',rect('#12356d',0,0,100,100)+lines(100,100,20,'#fff',.06),100,100)} ${tile(100,100)}`,bt:'#f4f9ff',bl:'#6f9be0',on2:'#1a4a94',sq:['#dce9fb','#5f8fd0']});
// 3
T.push({id:'hall',name:'Tournament hall',light:1,bg:'#e6ece2',page:`conic-gradient(#dde6d9 25%, #e9efe5 0 50%, #dde6d9 0 75%, #e9efe5 0) 216px 60px / 240px 240px`,card:'#ffffff',text:'#17281f',muted:'#45594d',dim:'#5d7065',line:'#cbd8c9',a:'#1c6e46',ah:'#135435',al:'#155a38',as:'#0d3c25',on:'#fff',hero:'#d3e7d5',side:'#1a5f3e',bar:`linear-gradient(#1f6e48, #154f33)`,bt:'#f2f8ef',bl:'#3d8a62',on2:'#0f4029',ba:'#ffd34d',sq:['#ebecd0','#739552']});
// 4
{seed=5;const s=`<defs>${lg('s',[0,'#fbd9b4'],[.7,'#fdeedd'],[1,'#fff3e2'])}</defs>`+rect('url(#s)')+`<circle cx="1240" cy="600" r="92" fill="#f6ab68" fill-opacity=".75"/>`+`<path d="M1000 900V640h30l12-26h96l14 26h30v260zM300 900V660l20-34h120l24 40v234z" fill="#eebd90"/>`+hill(770,20,1.500,'#f1c294',1)+hill(840,26,1.200,'#e7a873',3)+hill(920,22,1.700,'#e6a878',5)+[[1552,905,.8],[285,900,.5]].map(([x,y,k])=>`<g transform="translate(${x} ${y}) scale(${k})" stroke="#9a4d26" stroke-width="24" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M0 60V-130M0-20H-46V-74M0 6H44V-50"/></g>`).join('');
const b=`<defs>${lg('s',[0,'#9a4022'],[1,'#7a2d17'])}</defs>`+rect('url(#s)',0,0,216,900)+`<path d="M0 790Q60 752 120 780T216 764V900H0Z" fill="#6a2512"/><path d="M0 850Q70 812 216 842V900H0Z" fill="#561c0c"/><g stroke="#561c0c" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M160 850V730M160 790H136V758M160 804H184V770"/></g>`;
T.push({id:'desert',name:'Desert',light:1,bg:'#fbe3c8',page:`${svg('desert',s)} 50% 100% / cover`,card:'#fffaf3',text:'#3b1c0e',muted:'#57301b',dim:'#85583d',line:'#ecc9a6',a:'#b4441d',ah:'#782709',al:'#983613',as:'#6c250b',on:'#fff',hero:'#fbd8b4',side:'#8f3a1e',bar:`#9a4022`,sb:`${svg('desert-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #9a4022`,bt:'#fff1e2',bl:'#bb6a48',on2:'#6a2512',ba:'#ffc46b',sq:['#f6dcb4','#c67a48']});}
// 5
{seed=33;const s=`<defs>${lg('s',[0,'#cfe4f1'],[.7,'#eaf4f9'],[1,'#f5fafc'])}${lg('w',[0,'#9cc3d8'],[1,'#c4dde9'])}</defs>`+rect('url(#s)')+ridge(720,260,150,'#c3dae7')+ridge(800,200,120,'#a5c6d8')+ridge(850,130,90,'#86b0c7')+rect('url(#w)',0,850,W,150)+`<path d="M200 890H520M640 920H1000M1100 885H1500M60 955H360M820 965H1260" stroke="#fff" stroke-opacity=".6" stroke-width="3"/>`;
const b=`<defs>${lg('s',[0,'#14405f'],[1,'#0c2a41'])}</defs>`+rect('url(#s)',0,0,216,900)+`<path d="M-10 900V800L36 742L70 786L118 704L160 776L190 740L230 800V900Z" fill="#0a2337"/><path d="M118 704L134 732L120 726L108 738L101 733ZM36 742L48 758L36 754L26 755Z" fill="#cfe4f1" fill-opacity=".8"/>`;
T.push({id:'fjord',name:'Fjord',light:1,bg:'#e3eff6',page:`${svg('fjord',s)} 50% 100% / cover`,card:'#ffffff',text:'#0e2a3d',muted:'#2b4a5e',dim:'#4f6f84',line:'#c5dbe7',a:'#0f6591',ah:'#0b4d70',al:'#0b5378',as:'#073850',on:'#fff',hero:'#cfe5f1',side:'#123a57',bar:'#14405f',sb:`${svg('fjord-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #14405f`,bt:'#eaf5fb',bl:'#3b6b8b',on2:'#0a2337',ba:'#7fd0f5',sq:['#e4eef4','#7ba3bb']});}
// 6
{seed=12;const fl=(x,y,s,c='#f0a3bd')=>`<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)}) rotate(${f(r(0,72))})">${[0,72,144,216,288].map(a=>`<path d="M0 0C-9-6-8-17-2-19L0-16L2-19C8-17 9-6 0 0Z" transform="rotate(${a})" fill="${c}"/>`).join('')}<circle r="3" fill="#c2376b"/></g>`;
const br=(pts,w)=>`<path d="${pts}" stroke="#7b4a55" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
let s=rect('#fcebf0')+`<g>${br('M1620 120C1500 130 1420 190 1330 180S1210 220 1150 205',13)}${br('M1440 165C1400 110 1350 100 1300 70',7)}${br('M1640 900C1600 860 1590 760 1540 720',11)}${br('M1590 790C1580 720 1570 690 1560 620',6)}${br('M200 1040C280 985 340 1000 420 985',10)}</g>`;
for(const [x,y] of [[1150,205],[1190,215],[1240,200],[1300,182],[1350,182],[1400,172],[1450,155],[1500,140],[1560,128],[1300,70],[1340,92],[1380,112],[1410,140],[1540,720],[1565,752],[1585,800],[1592,845],[1560,620],[1570,670],[1580,720],[1610,880],[420,988],[370,994],[320,998],[270,994]])for(let k=0;k<3;k++)s+=fl(x+r(-16,16),y+r(-16,16),r(.8,1.5),k?'#f4b3c8':'#e98aaa');
for(let i=0;i<34;i++)s+=`<path d="M0 0C-5-4-5-11 0-13C5-11 5-4 0 0Z" transform="translate(${f(r(200,1600))} ${f(r(60,1000))}) rotate(${f(r(0,360))})" fill="#f2a9c0" fill-opacity=".7"/>`;
let b=rect('#5e2040',0,0,216,900)+br('M-10 890C50 850 70 780 140 750S190 690 200 660',8).replace('#7b4a55','#3d1228')+br('M90 780C80 730 60 715 54 680',5).replace('#7b4a55','#3d1228');for(const [x,y] of [[140,750],[170,715],[200,660],[54,680],[75,730],[100,775],[40,850]])for(let k=0;k<2;k++)b+=fl(x+r(-10,10),y+r(-10,10),r(.6,1),k?'#e98aaa':'#c75f86');
T.push({id:'blossom',name:'Blossom',light:1,bg:'#fcebf0',page:`${svg('blossom',s,W,H,'xMaxYMid slice')} 100% 50% / cover`,card:'#fffafc',text:'#3a1327',muted:'#5f3146',dim:'#855568',line:'#f0cbd7',a:'#b52f62',ah:'#8f1f4a',al:'#982451',as:'#6e1638',on:'#fff',hero:'#fbd3df',side:'#5e2040',bar:'#5e2040',sb:`${svg('blossom-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #5e2040`,bt:'#ffeaf1',bl:'#8c4466',on2:'#3d1228',ba:'#ff9fbe',sq:['#fbe3e6','#c9798f']});}
// 7
{let s='';const n=40;for(let y=0;y<26;y++)for(let x=0;x<n*2.500;x++){const cx=x*16+(y&1?8:0),cy=1000-y*16,d=(1-y/26)*6.200;if(d>.5)s+=`M${f(cx-d)} ${cy}a${f(d)} ${f(d)} 0 1 0 ${f(2*d)} 0a${f(d)} ${f(d)} 0 1 0 ${f(-2*d)} 0`}
const p=`<path d="${s}" fill="#1a1a1a" fill-opacity=".16"/>`;
T.push({id:'press',name:'Newsprint',light:1,bg:'#efeeea',page:`${svg('press',rect('#efeeea')+p)} 50% 100% / cover`,card:'#fbfaf7',text:'#141414',muted:'#3f3f3d',dim:'#5a5a57',line:'#1414142e',a:'#b81f24',ah:'#96151a',al:'#981619',as:'#5e0b0d',on:'#fff',hero:'#e6e4dd',side:'#fbfaf7',bar:'#fbfaf7',bt:'#141414',bl:'#141414',on2:'#141414',onT:'#fff',ba:'#b81f24',sq:['#f4f3ef','#8d8c88'],extra:`#deskbar { border-bottom: 5px double #141414; } L #sidebar { border-right: 2px solid #141414; } L :is(.card, .tile, .list, .op-card, .home-streak, .home-next, .board-block) { box-shadow: inset 0 0 0 1.5px #141414; } L :is(.card, .tile, .list, .op-card, .home-streak, .home-next, .btn, #nav a) { border-radius: 3px; } L :is(h1, h2, h3, .brand) { font-family: var(--serif); letter-spacing: -.01em; }`});}
// 8
{seed=9;const s=`<defs>${lg('s',[0,'#2d5a48'],[.6,'#40745a'],[1,'#5b8f6c'])}</defs>`+rect('url(#s)')+pines(W,780,330,58,'#37694f')+rect('#37694f',0,770,W,230)+pines(W,880,330,64,'#295440')+rect('#295440',0,870,W,130)+pines(W,1010,320,80,'#1a3d2d');
const b=`<defs>${lg('s',[0,'#143626'],[1,'#1c4632'])}</defs>`+rect('url(#s)',0,0,216,900)+pines(216,850,170,34,'#123022')+pines(216,910,180,44,'#0a2016');
T.push({id:'forest',name:'Pine forest',bg:'#24503d',page:`linear-gradient(rgba(10,34,24,.5), rgba(10,34,24,.34)), ${svg('forest',s)} 50% 100% / cover`,card:'#14352a',text:'#f0f6e9',muted:'#c0d4c3',dim:'#9cb5a3',line:'#3e6b56',a:'#c3dc74',ah:'#dcee a4'.replace(' ',''),al:'#aec85c',as:'#617526',on:'#16230a',hero:'#35603a',side:'#143626',bar:'#143626',sb:`${svg('forest-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #143626`,bt:'#eef5e6',bl:'#35604b',on2:'#26553f',sq:['#e9edcf','#6f9460']});}
// 9
{seed=17;let s=`<defs>${lg('s',[0,'#1b8fa6'],[.45,'#0f5f80'],[1,'#07304f'])}${lg('y',[0,'#bff6ff',.34],[1,'#bff6ff',0])}</defs>`+rect('url(#s)')+[[300,120,90],[620,90,200],[900,140,60],[1230,110,190]].map(([x,w,d])=>`<path d="M${x} 0h${w}l${d+w} 820h${-w*2.400}z" fill="url(#y)"/>`).join('');
for(let i=0;i<46;i++){const R=r(3,13);s+=`<circle cx="${f(r(230,1590))}" cy="${f(r(80,960))}" r="${f(R)}" fill="#c9f6ff" fill-opacity=".1" stroke="#c9f6ff" stroke-opacity=".4"/>`}
s+=hill(940,18,2,'#052540',2);const coral=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})" stroke="${c}" stroke-width="13" stroke-linecap="round" fill="none"><path d="M0 0V-90M0-25C-34-34-38-58-36-84M0-44C32-52 36-74 34-104M-35-60C-54-64-58-78-58-92"/></g>`;
s+=coral(1562,985,.8,'#e8735c')+coral(1500,1000,.5,'#c75572')+coral(290,980,.7,'#d9657a');
const b=`<defs>${lg('s',[0,'#0b4560'],[1,'#041d30'])}</defs>`+rect('url(#s)',0,0,216,900)+coral(160,900,1,'#a94a52')+coral(60,905,.7,'#83406a')+[...Array(12)].map(()=>`<circle cx="${f(r(20,200))}" cy="${f(r(560,800))}" r="${f(r(2,7))}" fill="none" stroke="#9fe6f5" stroke-opacity=".4"/>`).join('');
T.push({id:'sea',name:'Deep sea',bg:'#0f5876',page:`linear-gradient(rgba(3,30,48,.4), rgba(3,30,48,.25)), ${svg('sea',s)} 50% 100% / cover`,card:'#08334c',text:'#effbff',muted:'#b9dbe6',dim:'#94bfce',line:'#2d6a86',a:'#ff9a7d',ah:'#ffd3c6',al:'#f28565',as:'#9c4128',on:'#34110a',hero:'#115a74',side:'#0b4560',bar:'#0b4560',sb:`${svg('sea-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #0b4560`,bt:'#eafaff',bl:'#25637d',on2:'#062f45',sq:['#d8eef0','#4b93a6']});}
// 10
{seed=3;const px=['...##...','..####..','..####..','...##...','..####..','...##...','..####..','.######.'];const pix=(x,y,u,c,o=1)=>`<path d="${px.map((l,j)=>[...l].map((ch,i)=>ch==='#'?`M${x+i*u} ${y+j*u}h${u}v${u}h${-u}z`:'').join('')).join('')}" fill="${c}" fill-opacity="${o}"/>`;
let s=`<defs>${lg('s',[0,'#2b2a86'],[1,'#5a3aa8'])}</defs>`+rect('url(#s)');for(let i=0;i<90;i++){const u=rnd()>.8?8:4;s+=rect(['#fff','#7ff0e4','#ff8ac2'][i%3],Math.round(r(0,200))*8,Math.round(r(0,105))*8,u,u,`fill-opacity="${f(r(.3,.8))}"`)}
for(const [x,y,c] of [[1528,240,'#7ff0e4'],[1528,848,'#ff8ac2'],[256,848,'#ffd23f']])s+=pix(x,y,8,c,.75);
for(let i=0;i<20;i++)for(let j=0;j<2;j++)s+=rect((i+j)&1?'#3c2c94':'#2a1f70',i*80,920+j*80,80,80);s+=rect('#5a4cc0',0,912,W,8);
let b=rect('#1b1654',0,0,216,900);for(let i=0;i<26;i++)b+=rect(['#fff','#7ff0e4','#ff8ac2'][i%3],Math.round(r(0,54))*4,Math.round(r(110,180))*4,4,4,'fill-opacity=".7"');for(let i=0;i<6;i++)for(let j=0;j<2;j++)b+=rect((i+j)&1?'#3c2c94':'#120e3c',i*36,828+j*36,36,36);b+=pix(36,764,8,'#ffd23f')+pix(124,764,8,'#ff8ac2');
T.push({id:'arcade',name:'Arcade',bg:'#36309a',page:`linear-gradient(rgba(20,14,70,.28), rgba(20,14,70,.28)), ${svg('arcade',s)} 50% 100% / cover`,card:'#1e1862',text:'#f7f5ff',muted:'#cfc9f5',dim:'#aaa2e0',line:'#5a4fb8',a:'#ffd23f',ah:'#ffe48a',al:'#f0bf1f',as:'#9c7300',on:'#1c1440',hero:'#4a37a0',side:'#1b1654',bar:'#1b1654',sb:`${svg('arcade-bar',b,216,900)} 50% 100% / 216px auto no-repeat, #1b1654`,bt:'#f7f5ff',bl:'#7ff0e4',on2:'#3c2c94',sq:['#e6e0ff','#7a63d2'],extra:`:is(.card, .tile, .list, .op-card, .home-streak, .home-next, .btn, #nav a) { border-radius: 4px; } L :is(.card, .tile, .home-streak, .home-next) { box-shadow: inset 0 0 0 2px var(--line); }`});}

const mix=(a,p,b)=>`color-mix(in srgb, ${a} ${p}%, ${b})`;
let css=`/* Ten backgrounds and ten whole themes. html[data-look] picks one, on top of data-theme (dark or light); pictures are in img/looks/.
   bg-*: only the page changes, the bars stay black. th-*: page, bars, cards, accent and board together. */
html[data-look] body { background: var(--bg); }
html[data-look] body::before { content: ''; position: fixed; inset: 0; z-index: -2; pointer-events: none; background: var(--look); }
html[data-look] .tl-bg { display: none; }
html[data-look^="bg-"] :is(#deskbar, #sidebar, #topbar) { --bg-side: #0b0c0d; --text: #f3f2ef; --muted: #aeb0b2; --dim: #888b8e; --line: #333538; --nav-text: #cbcbc9; --nav-hover: #18191a; --nav-on: #2c2e30; }
html[data-look^="bg-"][data-theme="dark"] { --muted: #c9cbcb; --dim: #aeb0b0; --line: rgba(255,255,255,.17); }
html[data-look^="bg-"][data-theme="dark"] :is(.card, .tile, .list, .op-card, .home-streak, .home-next) { --muted: #aeb0b2; --dim: #888b8e; --line: #333538; }
html[data-look^="bg-"][data-theme="light"] { --text: #1d2226; --muted: #3b444a; --dim: #525b61; --card: #fff; --card-2: #eef1f2; --card-hi: #e2e7e9; --line: #cfd6d9; }
`;
// phone: the bar at the top is black too. Themes bring their own board, whatever is chosen under Board.
css+=`html[data-look^="bg-"] { --strip: #0b0c0d; }
html[data-look^="bg-"] #topbar { background: #0b0c0d; }
html[data-look^="th-"] body { --sq-light: inherit; --sq-dark: inherit; }
`;
const index={bg:[],th:[]};
for(const [id,name,light,bg,l] of B){css+=`html[data-look="bg-${id}"][data-look] { --bg: ${bg}; --look: ${l}; }\n`;index.bg.push({id:'bg-'+id,name,light})}
for(const t of T){const L=`html[data-look="th-${t.id}"][data-look][data-accent]`,C=t.card;
css+=`\n/* ${t.name} */\n${L} { --bg: ${t.bg}; --look: ${t.page}; --bg-side: ${t.side}; --strip: ${t.side};
  --card: ${C}; --card-2: ${mix(C,t.light?94:86,t.light?t.text:'#000')}; --card-hi: ${mix(C,t.light?89:88,t.text)}; --card-top: ${mix(C,t.light?84:80,t.text)}; --line: ${t.line}; --text: ${t.text}; --muted: ${t.muted}; --dim: ${t.dim};
  --btn2: ${mix(C,t.light?88:80,t.text)}; --btn2-hi: ${mix(C,t.light?82:72,t.text)}; --btn2-text: ${t.text};
  --accent: ${t.a}; --accent-hi: ${t.ah}; --accent-lo: ${t.al}; --accent-shadow: ${t.as}; --on-accent: ${t.on}; --hero: ${t.hero}; --sq-light: ${t.sq[0]}; --sq-dark: ${t.sq[1]}; }
${L} :is(#deskbar, #sidebar, #topbar) { --text: ${t.bt}; --muted: ${mix(t.bt,91,t.side)}; --dim: ${mix(t.bt,88,t.side)}; --nav-text: ${mix(t.bt,92,t.side)}; --nav-hover: ${mix(t.bt,11,t.side)}; --nav-on: ${t.on2}; --line: ${t.bl}; --accent: ${t.ba||t.a}; background: ${t.bar}; }
${L} #nav a.on { color: ${t.onT||t.ba||t.ah}; }
`;if(t.sb)css+=`${L} #sidebar { background: ${t.sb}; }\n`;if(t.extra)css+=`${L} ${t.extra.replaceAll(' L ',` ${L} `)}\n`.replaceAll('} html','}\nhtml');
index.th.push({id:'th-'+t.id,name:t.name,light:t.light||0})}
// phone: the branches move aside, off the rating at the top
css+=`@media (max-width: 900px) { html[data-look="th-blossom"][data-look][data-accent] { --look: url(../img/looks/blossom.svg) calc(100% + 210px) 50% / cover no-repeat; } }\n`;
fs.writeFileSync(R+'css/looks.css',css);
