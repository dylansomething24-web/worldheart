// Worldheart art: every sprite is drawn here with plain shapes. s = size of one tile in pixels.
(function(root){
const ORE={s:['#8d8983','#b5b0a8','#5e5a56'],i:['#9c4a2e','#d27a4c','#5f2a1c'],c:['#b5673a','#4fae9a','#6b3823'],a:['#cda56c','#ecd09b','#8f6f45'],k:['#2b2a31','#5b5968','#141318']};
const hash=(x,y,n=0)=>{let h=(x*374761393+y*668265263+n*974711)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const box=(g,x,y,w,h,r,c)=>{g.fillStyle=c;rr(g,x,y,w,h,r);g.fill()};
const dot=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
const line=(g,c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
const poly=(g,c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
const shade=(g,s,w=.42,y=.36)=>{g.fillStyle='rgba(20,8,6,.35)';g.beginPath();g.ellipse(0,s*y,s*w,s*w*.36,0,0,7);g.fill()};

// a patch of ore. frac: 1 = untouched, 0 = hollowed out down to its ribs
function ore(g,t,frac,x,y,s,i,j){const[c,hi,lo]=ORE[t],m=s*.5,cx=x+m,cy=y+m;
 if(frac>0){box(g,x-s*.04,y-s*.04,s*1.08,s*1.08,s*.24,lo);box(g,x+s*.02,y+s*.02,s*.96,s*.94,s*.22,c)}
 const d=1-frac;if(d>0){for(let n=0;n<4;n++){if(d>n*.25){const k=(.86-n*.2)*Math.min(1,.45+(d-n*.25)*2.2);if(k>0)box(g,cx-s*k/2,cy-s*k/2+s*.02*n,s*k,s*k*.92,s*.16,['#3f1c15','#2c130f','#1c0b0a','#0d0505'][n])}}}
 const cnt=Math.ceil(frac*6);for(let n=0;n<cnt;n++){const a=hash(i,j,n)*6.28,r=(.12+hash(i,j,n+9)*.24)*s,q=s*(.09+hash(i,j,n+20)*.08),px=cx+Math.cos(a)*r,py=cy+Math.sin(a)*r*.85;poly(g,lo,[px-q,py+q*.7],[px+q,py+q*.8],[px+q*.6,py-q*.5],[px-q*.4,py-q*.8]);poly(g,hi,[px-q*.75,py+q*.3],[px+q*.5,py+q*.25],[px+q*.35,py-q*.55],[px-q*.35,py-q*.8])}
 if(frac<=0){g.save();g.beginPath();g.rect(x,y,s,s);g.clip();for(let n=0;n<3;n++){const o=hash(i,j,n+40)*.3-.15;line(g,n==1?'#8a452c':'#5c2a1c',s*.07,[x-s*.05,y+s*(.2+n*.3+o)],[x+s*.5,y+s*(.3+n*.26-o)],[x+s*1.05,y+s*(.18+n*.3+o)])}g.restore()}}
function ground(g,x,y,s,i,j){const h=hash(i,j);if(h>.72){const px=x+s*hash(i,j,1),py=y+s*hash(i,j,2),r=s*(.05+hash(i,j,3)*.1);dot(g,px,py+r*.3,r,'#5e2c20');dot(g,px,py,r*.85,'#8c4a35')}else if(h<.05){const r=s*(.22+hash(i,j,4)*.16);g.fillStyle='#5a2a1f';g.beginPath();g.ellipse(x+s/2,y+s/2,r,r*.7,0,0,7);g.fill();g.fillStyle='#7d3f2d';g.beginPath();g.ellipse(x+s/2,y+s*.54,r*.8,r*.5,0,0,7);g.fill()}}

// building bodies go from rusty (level 1) to cleaner metal
const METAL=[['#7d5444','#a87358','#4e3128'],['#7f7269','#b0a196','#4d4540'],['#7d8b8f','#bccbce','#465256']];
const rust=(g,s,l,n)=>{if(l>2)return;for(let i=0;i<(l==1?5:2);i++)dot(g,(hash(n,i)-.5)*s*.6,(hash(n,i+7)-.5)*s*.4,s*(.03+hash(n,i+3)*.05),'rgba(178,82,42,.75)')};
const B={
 Pile(g,s,b,t){shade(g,s,.5);box(g,-s*.42,-s*.1,s*.4,s*.36,s*.05,'#8a6a4c');box(g,-s*.42,-s*.1,s*.4,s*.09,s*.03,'#b08a62');box(g,.02*s,-s*.22,s*.42,s*.46,s*.05,'#6f7f7d');box(g,.02*s,-s*.22,s*.42,s*.1,s*.03,'#9fb3af');box(g,-s*.2,-s*.42,s*.36,s*.32,s*.05,'#a05a3c');box(g,-s*.2,-s*.42,s*.36,s*.08,s*.03,'#d08057');line(g,'#dfeae6',s*.03,[s*.4,-s*.2],[s*.4,-s*.62]);dot(g,s*.4,-s*.64,s*.05,Math.sin(t*3)>0?'#7fe0d2':'#2d5f5c')},
 Workbench(g,s,b,t,on){const m=METAL[b.l-1];shade(g,s,.48);box(g,-s*.4,-s*.02,s*.12,s*.36,s*.03,'#5e5a56');box(g,s*.28,-s*.02,s*.12,s*.36,s*.03,'#5e5a56');box(g,-s*.48,-s*.2,s*.96,s*.26,s*.05,'#77726c');box(g,-s*.48,-s*.24,s*.96,s*.16,s*.05,b.l>1?m[1]:'#a39d95');const k=on?Math.sin(t*14)*.12:0;g.save();g.translate(s*.18,-s*.2);g.rotate(-.7+k*3);box(g,-s*.03,-s*.24,s*.06,s*.24,s*.02,'#6b4631');box(g,-s*.1,-s*.32,s*.2,s*.1,s*.02,'#4d4f55');g.restore();box(g,-s*.34,-s*.32,s*.2,s*.1,s*.02,'#d27a4c');if(on)dot(g,s*.02,-s*.24,s*.04,'#ffe0a0')},
 'Sun forge'(g,s,b,t,on){shade(g,s,.46);box(g,-s*.28,-s*.02,s*.56,s*.36,s*.08,'#716c66');box(g,-s*.28,-s*.02,s*.56,s*.1,s*.05,'#98928a');for(let i=0;i<7;i++){const a=Math.PI+(i+.5)*Math.PI/7,x=Math.cos(a),y=Math.sin(a);g.save();g.translate(x*s*.34,y*s*.36-s*.04);g.rotate(a+Math.PI/2);box(g,-s*.075,-s*.12,s*.15,s*.24,s*.03,b.l>1?'#e2a271':'#c77b4a');box(g,-s*.045,-s*.1,s*.05,s*.18,s*.02,'#ffd9ad');g.restore()}dot(g,0,-s*.04,s*.15,'#3a2019');dot(g,0,-s*.04,s*(on?.12+Math.sin(t*9)*.012:.08),on?'#ffca6e':'#6d3524');if(on)dot(g,0,-s*.04,s*.06,'#fff3cf')},
 'Solar panel'(g,s,b,t,on){const m=METAL[b.l-1];shade(g,s,.44);line(g,m[2],s*.06,[0,s*.3],[0,0]);poly(g,m[0],[-s*.46,s*.18],[s*.38,s*.18],[s*.48,-s*.36],[-s*.36,-s*.36]);poly(g,'#1f4a63',[-s*.4,s*.13],[s*.34,s*.13],[s*.42,-s*.31],[-s*.32,-s*.31]);for(let i=1;i<4;i++)line(g,'#6fb1c4',s*.018,[-s*.4+i*s*.185,s*.13],[-s*.32+i*s*.185,-s*.31]);line(g,'#6fb1c4',s*.018,[-s*.36,-s*.09],[s*.38,-s*.09]);if(on)poly(g,'rgba(200,240,250,.35)',[-s*.2,s*.13],[-s*.05,s*.13],[s*.05,-s*.31],[-s*.1,-s*.31])},
 Miner(g,s,b,t,on){const m=METAL[b.l-1];shade(g,s,.46);line(g,m[2],s*.08,[-s*.34,s*.32],[-s*.1,-s*.32]);line(g,m[2],s*.08,[s*.34,s*.32],[s*.1,-s*.32]);const y=on?Math.sin(t*10)*s*.04:0;box(g,-s*.05,-s*.2+y,s*.1,s*.38,s*.02,'#c9cfcd');for(let i=0;i<3;i++)line(g,'#6d7675',s*.03,[-s*.05,-s*.08+i*s*.1+y],[s*.05,-s*.13+i*s*.1+y]);poly(g,'#e7eceb',[-s*.09,s*.18+y],[s*.09,s*.18+y],[0,s*.36+y]);box(g,-s*.24,-s*.46,s*.48,s*.28,s*.06,m[0]);box(g,-s*.24,-s*.46,s*.48,s*.09,s*.04,m[1]);g.save();g.translate(0,-s*.32);rust(g,s*.6,b.l,3);g.restore();dot(g,s*.15,-s*.28,s*.045,b.dead?'#ff5a3c':on?'#8ff0c0':'#e0b050')},
 Warehouse(g,s,b){const m=METAL[b.l-1];shade(g,s,.56);box(g,-s*.5,-s*.2,s,s*.54,s*.04,m[0]);poly(g,m[1],[-s*.56,-s*.18],[0,-s*.56],[s*.56,-s*.18]);poly(g,m[2],[-s*.3,-s*.18],[0,-s*.38],[s*.3,-s*.18]);box(g,-s*.2,s*.0,s*.4,s*.34,s*.02,'#2c1a16');for(let i=0;i<3;i++)line(g,m[2],s*.02,[-s*.2,s*.08+i*s*.08],[s*.2,s*.08+i*s*.08]);rust(g,s,b.l,5)},
 'Battery warehouse'(g,s,b,t){const m=METAL[b.l-1],f=Math.min(1,(b.ch||0)/b._h||0);shade(g,s,.56);box(g,-s*.5,-s*.42,s,s*.76,s*.08,m[0]);box(g,-s*.5,-s*.42,s,s*.12,s*.06,m[1]);for(let i=0;i<4;i++){const x=-s*.4+i*s*.21;box(g,x,-s*.22,s*.16,s*.46,s*.03,'#122423');const h=s*.42*f;box(g,x+s*.02,-s*.2+s*.42-h,s*.12,h,s*.02,f>.25?'#69dfc0':'#ff8a4a')}rust(g,s,b.l,8)},
 'Charging station'(g,s,b,t,on){const m=METAL[b.l-1];shade(g,s,.48);g.fillStyle=m[2];g.beginPath();g.ellipse(0,s*.2,s*.44,s*.2,0,0,7);g.fill();g.fillStyle=on?'#4fd6bd':'#57453f';g.beginPath();g.ellipse(0,s*.18,s*.32,s*.13,0,0,7);g.fill();box(g,-s*.1,-s*.46,s*.2,s*.62,s*.05,m[0]);box(g,-s*.1,-s*.46,s*.2,s*.1,s*.04,m[1]);poly(g,on?'#ffe27a':'#7a6a55',[s*.03,-s*.32],[-s*.07,-s*.12],[-s*.005,-s*.12],[-s*.03,s*.04],[s*.07,-s*.16],[s*.005,-s*.16])},
 'Robot bay'(g,s,b,t,on){const m=METAL[b.l-1];shade(g,s,.62);box(g,-s*.58,-s*.5,s*1.16,s*.86,s*.1,m[0]);box(g,-s*.58,-s*.5,s*1.16,s*.16,s*.08,m[1]);box(g,-s*.38,-s*.24,s*.76,s*.6,s*.04,'#1c1210');if(b.job||b.body){box(g,-s*.1,-s*.1,s*.2,s*.24,s*.04,'#a87358');dot(g,0,-s*.14,s*.08,'#c99474')}if(on){const k=Math.sin(t*7);line(g,'#d5dedb',s*.04,[-s*.36,-s*.2],[-s*.2+k*s*.05,-s*.04],[-s*.08,0]);line(g,'#d5dedb',s*.04,[s*.36,-s*.2],[s*.2+k*s*.05,-s*.04],[s*.08,0]);dot(g,k*s*.08,s*.02,s*.04,'#fff0b0')}for(let i=0;i<4;i++)poly(g,i%2?'#2c2320':'#e2a94c',[-s*.38+i*s*.19,s*.36],[-s*.19+i*s*.19,s*.36],[-s*.19+i*s*.19,s*.3],[-s*.38+i*s*.19,s*.3]);dot(g,s*.46,-s*.42,s*.045,b.body?'#8ff0c0':on?'#ffd36b':'#5b3a30');rust(g,s,b.l,11)},
 'Hand drill'(g,s){line(g,'#6b4631',s*.12,[-s*.3,-s*.3],[-s*.05,-s*.05]);box(g,-s*.16,-s*.16,s*.3,s*.3,s*.06,'#a87358');poly(g,'#dfe6e4',[s*.02,s*.14],[s*.14,s*.02],[s*.4,s*.4])},
 'Hand cart'(g,s){shade(g,s,.4);box(g,-s*.36,-s*.16,s*.6,s*.3,s*.04,'#a87358');line(g,'#6b4631',s*.06,[s*.2,-s*.1],[s*.46,-s*.3]);dot(g,-s*.2,s*.2,s*.12,'#3a2a26');dot(g,s*.1,s*.2,s*.12,'#3a2a26')},
 Hauler(g,s,b,t){hauler(g,s*1.3,{l:1,act:null,ch:1,id:1},t)},
 'Worker body'(g,s,b,t){robot(g,s*.95,{body:'Worker body'},t)}};
function hauler(g,s,r,t){const m=METAL[(r.l||1)-1],w=r.act=='walk'?Math.sin(t*16+r.id)*s*.05:0;shade(g,s,.3,.22);for(const k of[-1,1]){box(g,k*s*.16-s*.04,s*.04+w*k,s*.08,s*.2,s*.03,m[2]);box(g,k*s*.24-s*.03,s*.02-w*k,s*.06,s*.18,s*.03,m[2])}box(g,-s*.28,-s*.18,s*.56,s*.28,s*.07,m[0]);box(g,-s*.28,-s*.18,s*.56,s*.08,s*.05,m[1]);if(r.n&&r._c){const c=ORE[r._c];for(let i=0;i<5;i++)dot(g,-s*.18+i*s*.09,-s*.2-(i%2)*s*.06,s*.07,i%2?c[1]:c[0])}const o=r.dead?'#4a2a22':r.act=='charge'?'#ffe27a':'#8ff0e0';dot(g,-s*.1,-s*.02,s*.05,'#1a1110');dot(g,s*.1,-s*.02,s*.05,'#1a1110');dot(g,-s*.1,-s*.02,s*.03,o);dot(g,s*.1,-s*.02,s*.03,o)}
// you. The first body is thin and rusty, the worker body broad and cleaner
function robot(g,s,p,t){const W=p.body=='Worker body',a=W?['#c98a3c','#f0b765','#5e6d70','#aebfc0']:['#8d5641','#b97a5c','#5b3a30','#93796b'],wk=p.act=='walk'?Math.sin(t*13):0,dg=p.act=='dig'||p.act=='build'?Math.sin(t*11):0,w=W?1.35:1,L=p.f!=null&&Math.cos(p.f)<0?-1:1;
 shade(g,s,.3,.4);if(p.dark)g.rotate(.12);g.save();g.scale(L,1);
 for(const k of[-1,1])box(g,k*s*.09*w-s*.05*w,s*.1+(k*wk>0?-s*.05:0),s*.1*w,s*.28,s*.03,a[2]);
 g.save();g.translate(-s*.2*w,-s*.1);g.rotate(wk*.5);box(g,-s*.04*w,0,s*.08*w,s*.27,s*.03,a[2]);g.restore();
 box(g,-s*.18*w,-s*.18,s*.36*w,s*.34,s*.07,a[0]);box(g,-s*.18*w,-s*.18,s*.36*w,s*.09,s*.05,a[1]);if(!W){dot(g,-s*.08,s*.06,s*.045,'#5b2c1f');dot(g,s*.1,-s*.02,s*.03,'#5b2c1f')}
 const c=p._c==null?1:p._c;box(g,-s*.08,-s*.03,s*.16,s*.07,s*.02,'#1a1110');box(g,-s*.07,-s*.02,s*.14*c,s*.05,s*.015,c>.25?'#69dfc0':'#ff7a4a');
 g.save();g.translate(s*.2*w,-s*.1);g.rotate(-wk*.5-(p.act=='dig'||p.act=='build'?1.1+dg*.35:0));box(g,-s*.04*w,0,s*.08*w,s*.27,s*.03,a[3]);if(p.drill)poly(g,'#dfe6e4',[-s*.05,s*.25],[s*.05,s*.25],[0,s*.42]);g.restore();
 const hy=-s*.42+(p.act?0:Math.sin(t*2)*s*.008);line(g,a[2],s*.05,[0,-s*.18],[0,hy+s*.12]);box(g,-s*.14,hy-s*.1,s*.28,s*.24,s*.07,a[3]);box(g,-s*.1,hy-s*.03,s*.22,s*.09,s*.04,'#1a1110');if(!p.dark){dot(g,s*.0,hy+s*.015,s*.028,'#9ff5e6');dot(g,s*.075,hy+s*.015,s*.028,'#9ff5e6')}line(g,a[2],s*.025,[-s*.08,hy-s*.1],[-s*.1,hy-s*.22]);dot(g,-s*.1,hy-s*.23,s*.025,p.dark?'#5b3a30':'#ff9a5a');g.restore()}
// little icons for parts and ore in the menus
const PI={Brick:['#a09a92','#77726c'],'Iron bar':['#c08a72','#7d5444'],'Copper bar':['#e0905c','#8a4a2a'],Glass:['#bfe6ea','#6fb1c4'],Plate:['#b0a196','#6b5f57']};
function icon(g,n,s,t=0){const r=Object.entries({s:'Stone',i:'Iron ore',c:'Copper ore',a:'Sand',k:'Coal'}).find(x=>x[1]==n);g.save();
 if(r)ore(g,r[0],1,-s*.4,-s*.4,s*.8,3,5);
 else if(B[n])B[n](g,s*.8,{l:1,ch:60,_h:100,k:n},t,true);
 else if(PI[n]){const[a,b]=PI[n];if(n=='Glass'||n=='Plate')box(g,-s*.3,-s*.3,s*.6,s*.6,s*.06,b),box(g,-s*.26,-s*.3,s*.52,s*.52,s*.05,a);else for(const[x,y]of[[-.3,.02],[.02,.02],[-.14,-.24]])box(g,s*x,s*y,s*.28,s*.2,s*.03,b),box(g,s*x,s*y,s*.28,s*.1,s*.03,a)}
 else if(n=='Gear'){for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);box(g,-s*.06,-s*.36,s*.12,s*.16,s*.02,'#a39488');g.restore()}dot(g,0,0,s*.26,'#a39488');dot(g,0,0,s*.1,'#14292a')}
 else if(n=='Wire'){for(let i=0;i<3;i++){g.strokeStyle='#e0905c';g.lineWidth=s*.07;g.beginPath();g.ellipse(0,s*(.16-i*.14),s*.28,s*.13,0,0,7);g.stroke()}}
 else if(n=='Chip'){for(let i=0;i<4;i++)line(g,'#e0b050',s*.04,[-s*.34,s*(-.18+i*.12)],[s*.34,s*(-.18+i*.12)]);box(g,-s*.24,-s*.26,s*.48,s*.52,s*.04,'#2f5f5a');box(g,-s*.1,-s*.12,s*.2,s*.24,s*.02,'#8ff0c0')}
 else if(n=='Battery'){box(g,-s*.08,-s*.38,s*.16,s*.1,s*.02,'#c9cfcd');box(g,-s*.2,-s*.3,s*.4,s*.64,s*.06,'#3b4a4c');box(g,-s*.14,-s*.02,s*.28,s*.3,s*.03,'#69dfc0')}
 else if(n=='Motor'){box(g,-s*.3,-s*.2,s*.46,s*.4,s*.08,'#8d5641');for(let i=0;i<3;i++)line(g,'#d27a4c',s*.04,[-s*.2+i*s*.13,-s*.18],[-s*.2+i*s*.13,s*.18]);box(g,s*.16,-s*.05,s*.2,s*.1,s*.02,'#c9cfcd')}
 else if(n=='Frame'){for(const[a,b,c,d]of[[-.3,-.3,.3,-.3],[.3,-.3,.3,.3],[.3,.3,-.3,.3],[-.3,.3,-.3,-.3],[-.3,-.3,.3,.3]])line(g,'#b0a196',s*.08,[a*s,b*s],[c*s,d*s])}
 g.restore()}
root.Art={ORE,hash,ore,ground,B,hauler,robot,icon,dot,line,box};
if(typeof module!='undefined')module.exports=root.Art;
})(typeof window!='undefined'?window:globalThis);
