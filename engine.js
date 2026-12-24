// Worldheart engine: all game rules, no drawing. Runs in the browser and in Node (dev/test.js).
// S is the whole saved game. Keys starting with _ are rebuilt on load and never saved.
(function(root){
const D=typeof require!='undefined'?require('./data.js'):{ITEMS,CATS,costAt,statAt,total,hasLevels};
const I=D.ITEMS,W=64,C=32,R=29,YEAR=200,SAVE_V=1;
const RES={s:'Stone',i:'Iron ore',c:'Copper ore',a:'Sand',k:'Coal',l:'Aluminum ore',q:'Quartz',w:'Ice',t:'Titanium ore'};
const PARTS=['Brick','Iron bar','Copper bar','Glass','Plate','Gear','Wire','Chip','Battery','Motor','Frame','Steel bar','Bearing','Aluminum bar','Pipe','Pump','Water tank','Wafer','Circuit board','Oxygen tank','Sensor','Titanium bar'];
const BUILD=['Workbench','Sun forge','Solar panel','Miner','Warehouse','Machine warehouse','Battery warehouse','Charging station','Robot bay','Workshop','Smelter','Ice cutter','Water maker','Lander','Launch pad','Fuel maker'];
const TOOLS=['Hand drill','Hand cart','Sonar'],BAY=['Hauler','Scout','Cart','Worker body','Moon body'],TOOLKEY={'Hand drill':'drill','Hand cart':'cart',Sonar:'sonar'};
const FUEL='Rocket fuel',STAGE=[...Object.values(RES),...PARTS,FUEL,...TOOLS,...BUILD,'Spaceship',...BAY];
const OWN={Miner:6,'Robot bay':6,'Charging station':6,Workshop:6,Smelter:6,'Ice cutter':6,'Water maker':12,'Fuel maker':12,Lander:20}; // each machine's own small battery
const HUB=['Solar panel','Battery warehouse'],POWERED=[...HUB,...Object.keys(OWN)];
const REPAIR=[['Motor',1],['Gear',2],['Wire',4]]; // what the first wreck needs to run again
const LOOT=[[['Chip',3]],[['Motor',2]],[['Battery',3]],[['Frame',2],['Plate',2]]];
// things you have to learn about first, no matter what materials you have found
const GATE={'Launch pad':S=>!!(S.had.tihome||S.found['Titanium bar']||S.had['Launch pad']),'Fuel maker':S=>!!S.had['Launch pad'],[FUEL]:S=>!!S.had['Fuel maker'],Spaceship:S=>!!S.had['Launch pad'],'Machine warehouse':S=>!!(S.had.Warehouse||S.had['Machine warehouse']),Workshop:S=>!!S.had.knowShop,Scout:S=>!!(S.had.heard||S.had.Hauler),Sonar:S=>!!(S.had.shop||S.had.Workshop),Cart:S=>!!(S.had.seam||S.had.Cart),Smelter:S=>!!(S.had.seam||S.had.Smelter||S.had.l3&&(S.had.shop||S.had.Workshop)),'Steel bar':S=>!!S.had.Smelter,Bearing:S=>!!S.had.Smelter,'Ice cutter':S=>!!S.far,'Moon body':S=>!!S.had.moon,Lander:S=>S.goal>=35||!!(S.had['Oxygen tank']||S.had.Lander)};
// Studying one kind of machine opens levels 4 to 6 for all of that kind. It takes a workshop with power.
const STUDY=[['Steel bar',4],['Chip',2]],STUDY2=[['Titanium bar',4],['Circuit board',2]],STUDYMIN=2,HOT=['Sun forge','Smelter'];
// ---- places. S always holds one place in full: the one you're looking at. The others wait in S.away and take turns being
// loaded so every place keeps running. S.p.on is where your body is. H is how high each tile is (0 pit to 4 peak, 2 is flat);
// your first planet has none, so it's all flat. U is what lies under a tile once the top is dug out.
const PLACES={home:{name:'Your planet',here:'your planet',R:29,day:10,night:5,fuel:20},moon:{name:'The moon',here:'the moon',R:19,day:12,night:8,fuel:10}};
const LOCAL=['mt','T','A','A0','H','U','see','wear','scan','deep','water','far','b','r','st','q','plans','pr','wasNight','warned','o0','_nets','_cab','_used','_f','_onHands','_onWorkbench','_onSun forge','_onSmelter','_wantSmelter'];
const place0=S=>PLACES[S.at||'home'],rad=S=>place0(S).R,here=S=>(S.p.on||'home')==(S.at||'home');
function visit(S,to){if(to==S.at||!S.away[to])return;const a={},b=S.away[to];for(const k of LOCAL){a[k]=S[k];S[k]=b[k]}delete S.away[to];S.away[S.at]=a;S.at=to}
const anyB=(S,f)=>S.b.find(f)||Object.values(S.away).map(a=>a.b.find(f)).find(Boolean);
const high=(S,x,y)=>S.H?S.H[(y|0)*W+(x|0)]??2:2;
const kind=o=>o.k||(o.s?'Scout':o.c?'Cart':'Hauler');
const memo={};
const stat=(n,l,k)=>{const id=n+l+k;return id in memo?memo[id]:memo[id]=(D.statAt(n,l).find(x=>x[0]==k)||[0,0])[1]};
// a miner or an ice cutter. Both dig, hold and get emptied the same way
const digs=b=>b.k=='Miner'||b.k=='Ice cutter',dst=(b,k)=>b.k!='Ice cutter'?stat('Miner',b.l,k):k=='Reach'?stat('Miner',b.l,k):stat(b.k,b.l,k=='Digs'?'Cuts':k);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=v=>Math.min(1,Math.max(0,v));
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

function newGame(seed){
 const r=rng(seed),T=Array(W*W).fill('.'),A=Array(W*W).fill(0);
 const blob=(ch,x,y,n,amt)=>{let put=0,guard=0;const f=[[x,y]];while(put<n&&f.length&&guard++<900){const[i,j]=f.splice(r()*Math.min(f.length,5)|0,1)[0],k=j*W+i;if(i<1||j<1||i>W-2||j>W-2||T[k]!='.'||Math.hypot(i-C,j-C)<2.5||Math.hypot(i-C,j-C)>R-1)continue;T[k]=ch;A[k]=Math.round(amt*(.8+r()*.4));put++;f.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}};
 blob('s',C-4,C-3,11,80);blob('i',C+6,C-3,14,100);blob('c',C-6,C+4,12,90);blob('a',C+3,C+6,11,80);blob('k',C+10,C+5,9,80);
 const kinds='iiiccssaakk';for(let n=0;n<34;n++){const a=r()*6.283,d=12+r()*16;blob(kinds[n%kinds.length],Math.round(C+Math.cos(a)*d),Math.round(C+Math.sin(a)*d),8+(r()*10|0),Math.round(100+d*3))}
 const S={v:SAVE_V,seed,t:0,T:T.join(''),A,A0:[...A],see:Array(W*W).fill(0),wear:{},scan:{},deep:null,know:{},study:null,gd:{},water:{},far:0,at:'home',away:{},fly:null,
  p:{x:C+.5,y:C+2.2,ch:60,body:'First body',bag:{},job:null,dark:false,drill:false,cart:false,sonar:false,dig:0,on:'home'},
  b:[{id:1,k:'Pile',x:C,y:C,l:1}],r:[],nid:2,st:{},q:[],plans:[],pr:{},found:{},had:{},reveal:{},goal:0,
  stat:{dug:0,made:0,power:0,outages:0,hauled:0,steps:0,seam:0,steel:0,ice:0,lake:0},year:{dug:0,power:0,found:0,outages:0},reports:[],done:false,wasNight:false,warned:-1,o0:0};
 look(S,S.p.x,S.p.y,9);sites(S);return S}

function look(S,x,y,rad){for(let j=Math.floor(y-rad);j<=y+rad;j++)for(let i=Math.floor(x-rad);i<=x+rad;i++)if(i>=0&&j>=0&&i<W&&j<W&&Math.hypot(i+.5-x,j+.5-y)<=rad)S.see[j*W+i]=1}
// news from a place you aren't looking at says where it's from, and leaves out the small stuff
const QUIET=['made','scoop','drop','hole','night','day','sleep'];
const ev=(S,k,m,x)=>{if(S._view&&S._view!=S.at){if(QUIET.includes(k)||!m)return;m=(S.at=='moon'?'On the moon: ':'Back home: ')+m}(S._ev=S._ev||[]).push({k,m,...x})};
// 1 in full sun, 0 at night. The shadow takes about half a minute to cross the planet.
const sun=(S,x=C,h=2)=>{const{day,night}=place0(S),len=day+night,up2=(h-2)*.5,t=S.t%len-(x/W-.5)*.6,up=S.t<1?1:clamp((t+.2+up2)/.4),dn=clamp((day+.2+up2-t)/.4),nx=clamp((t-len+.2+up2)/.4);return Math.max(Math.min(up,dn),nx)};
const sunOn=(S,o)=>sun(S,o.x,high(S,o.x,o.y)); // high ground sees the sun sooner and keeps it longer
const isDay=(S,at=S.at)=>{const{day,night}=PLACES[at||'home'];return S.t%(day+night)<day};
const untilFlip=S=>{const{day,night}=place0(S),t=S.t%(day+night);return t<day?day-t:day+night-t};

// ---- storage and crafting
const cap=S=>S.b.reduce((a,b)=>a+(b.k=='Pile'?100:b.k=='Warehouse'?Math.round(stat('Warehouse',b.l,'Holds')/2):0),0);
const has=(S,n)=>S.st[n]||0;
function find(S,n){if(!S.found[n]){S.found[n]=1;S.year.found++;if(I[n]&&I[n].cat=='Resources')ev(S,'find','You found '+n.toLowerCase()+'. Your book has new pages.')}}
const add=(S,n,q)=>{S.st[n]=has(S,n)+q;if(q>0)find(S,n)};
const rawOf={};const raws=n=>rawOf[n]=rawOf[n]||D.total([[n,1]]).raw.map(x=>x[0]);
const known=(S,n)=>GATE[n]&&!GATE[n](S)?false:!!(S.found[n]||I[n].rec.length&&raws(n).every(a=>S.found[a])&&(I[n].at=='Hands'||S.had[I[n].at]||I[n].at=='Workshop'&&S.had.shop));
const SONAR2=[['Steel bar',4],['Chip',3],['Battery',1]]; // a better sonar hears aluminum, quartz and ice
// a spaceship goes together on a launch pad, piece by piece. Fuel to lift off depends on the place (PLACES fuel).
const SHIP=[['Hull',[['Titanium bar',12],['Frame',6]],'Holds the cargo.'],['Engine',[['Titanium bar',8],['Pump',4],['Pipe',6]],'Gets you off the ground.'],['Cabin',[['Titanium bar',4],['Oxygen tank',4],['Glass',6]],'Protects you on the trip.'],['Brain',[['Circuit board',4],['Sensor',2]],'Finds the way.']];
const planCost=p=>p.sp!=null?SHIP[p.sp][1]:p.sn?SONAR2:p.st?(p.st>1?STUDY2:STUDY):p.fix?REPAIR:p.up?D.costAt(p.n,p.up):I[p.n].rec;
// what you will have once everything in line is made, minus what your plans will use
function virt(S){const v={...S.st};for(const o of here(S)?[S.p,...S.r]:S.r)for(const n in o.bag)v[n]=(v[n]||0)+o.bag[n];
 S.q.forEach(({n,c})=>{v[n]=(v[n]||0)+c*I[n].makes;I[n].rec.forEach(([a,q])=>v[a]=(v[a]||0)-q*c)});S.plans.forEach(p=>planCost(p).forEach(([a,q])=>v[a]=(v[a]||0)-q));return v}
const missing=S=>{const v=virt(S);return Object.values(RES).filter(n=>v[n]<0).map(n=>[n,-v[n]])};
function req(v,n,q,add){v[n]=v[n]||0;const short=q-v[n];v[n]-=q;if(short<=0||!I[n].rec.length)return;const c=Math.ceil(short/I[n].makes);v[n]+=c*I[n].makes;I[n].rec.forEach(([a,k])=>req(v,a,k*c,add));if(add)add(n,c)}
function order(S,list){const v=virt(S);list.forEach(([n,q])=>req(v,n,q,(n,c)=>{const e=S.q.find(e=>e.n==n);if(e)e.c+=c;else S.q.push({n,c})}))}
// how many more of a part you could make from what you already have, leaving your plans their share
function canMake(S,n,most=50){const v0=virt(S);let c=0;while(c<most){const v={...v0};req(v,n,c+1+Math.max(0,v0[n]||0));if(raws(n).some(a=>v[a]<0))break;c++}return c}
// what you would still have to dig to make these, counting parts made along the way and leaving your plans their share
function short(S,list){const v=virt(S),r=new Set();list.forEach(([n,q])=>{req(v,n,q);raws(n).concat(I[n].rec.length?[]:n).forEach(a=>r.add(a))});return[...r].filter(a=>v[a]<0).map(a=>[a,-v[a]])}
const canPay=(S,c)=>c.every(([a,q])=>has(S,a)>=q);
const pay=(S,c)=>c.forEach(([a,q])=>{S.st[a]-=q;if(a=='Battery'&&S.mt)S.mt=Math.max(0,S.mt-q)});
// ---- batteries. S.st.Battery counts them all; S.mt is how many of those are empty (each place has its own). Building uses
// empties first. A battery is never used up by powering something, it just comes back empty.
const CELL=10,FILLS=20,EMPTY='Empty battery',empties=S=>Math.min(S.mt||0,has(S,'Battery')),charged=S=>has(S,'Battery')-empties(S);
const held=(S,n)=>n==EMPTY?empties(S):n=='Battery'?charged(S):has(S,n); // what you could load, with the two kinds apart
function emptied(S,q){if(!(q>0))return;S.mt=(S.mt||0)+q;if(!S.had.empty){S.had.empty=1;ev(S,'find','An empty battery went back into storage. A battery warehouse can fill it again.')}}
// Pours charged batteries into a warehouse, and into whatever it's cabled to once it's full. Only whole ones.
const canPour=(S,b)=>{const n=netOf(S,b);return n?Math.min(charged(S),Math.floor((room(n)-stored(n))/CELL+1e-6)):0};
function pour(S,b,q){q=Math.min(q,canPour(S,b));if(q<=0)return charged(S)?'There’s no room for a whole battery’s charge':'You have no charged batteries here';let left=q*CELL;for(const x of[b,...netOf(S,b).b])if(HUB.includes(x.k)){const k=Math.max(0,Math.min(left,holds(x)-(x.ch||0)));x.ch=(x.ch||0)+k;left-=k}emptied(S,q);return null}
// Fills empties with spare power, but only from what's above the mark you set (b.fa, half unless you change it; over 1 is never).
const fillAt=b=>b.fa??.5;
function fillUp(S,n,dt){for(const b of n.b)if(b.k=='Battery warehouse'){b._fl=false;const kept=S.b.reduce((a,x)=>a+(x.load&&x.load[EMPTY]||0),0);if(!(S._fi<empties(S)-kept))continue;const k=Math.min(FILLS*dt,CELL-(b.fp||0),stored(n)-fillAt(b)*room(n));if(k<=0)continue;S._fi++;b._fl=true;b.fp=(b.fp||0)+drain(n,k);if(b.fp>=CELL-1e-6){b.fp=0;S.mt--;S._fi--}}}
// Puts exactly this many more in line, plus whatever goes into them that you don't already have coming.
function make(S,n,c=1){const v=virt(S),k=Math.ceil(c/I[n].makes),put=(n,c)=>{const e=S.q.find(e=>e.n==n);if(e)e.c+=c;else S.q.push({n,c})};for(const a in v)v[a]=Math.max(0,v[a]);I[n].rec.forEach(([a,q])=>req(v,a,q*k,put));put(n,k);const e=S.q.find(e=>e.n==n);e.m=Math.min(e.m||0,e.c-k)+k}
// (m on an order is how many you asked for by name, so cancelling something else never takes those.)
// Takes parts back out of the line, along with the in-between parts only they needed. What the workshop asked for stays.
function unline(S,n,k){const e=S.q.find(e=>e.n==n);if(!e||k<=0)return;e.c-=k;if(e.w>e.c)e.w=e.c;if(e.c<=0)S.q.splice(S.q.indexOf(e),1);I[n].rec.forEach(([a,q])=>spare(S,a,q*k))}
function spare(S,n,q){const e=S.q.find(e=>e.n==n);if(e)unline(S,n,Math.min(e.c-Math.min(e.c,(e.w||0)+(e.m||0)),Math.floor(Math.min(q,virt(S)[n]||0)/I[n].makes)))}
const unmake=(S,n,c=1)=>{const e=S.q.find(e=>e.n==n);if(!e)return;const k=Math.min(e.c,Math.ceil(c/I[n].makes));e.m=Math.max(0,Math.min(e.m||0,e.c)-k);unline(S,n,k)};
function plan(S,n,up,id){if(up&&S.plans.some(x=>x.id==id))return;const p={n,...(up?{up,id}:{})};order(S,planCost(p));S.plans.push(p)}
function planFix(S){if(S.plans.some(p=>p.fix))return;const p={n:'Workshop',fix:1};order(S,REPAIR);S.plans.push(p)}
function planSonar(S){if(S.plans.some(p=>p.sn))return;const p={n:'Sonar',sn:1};order(S,SONAR2);S.plans.push(p)}
function betterSonar(S){if(!S.p.sonar||S.p.sl>1)return'Nothing to improve';if(!canPay(S,SONAR2))return'Not enough parts yet';pay(S,SONAR2);S.plans=S.plans.filter(p=>!p.sn);S.p.sl=2;ev(S,'built','Your sonar hears farther now');return null}
function planPiece(S,b,i){if(S.plans.some(p=>p.id==b.id&&p.sp==i))return;order(S,SHIP[i][1]);S.plans.push({n:'Spaceship',sp:i,id:b.id})}
function fitPiece(S,b,i){if(b.k!='Launch pad'||(b.pc||{})[i])return'That piece is already on';const c=SHIP[i][1];if(!canPay(S,c))return'Not enough parts yet';pay(S,c);S.plans=S.plans.filter(p=>!(p.id==b.id&&p.sp==i));b.pc={...b.pc,[i]:1};if(SHIP.every((x,k)=>b.pc[k])){const first=!S.had.Spaceship;delete b.pc;Object.assign(b,{k:'Spaceship',l:1,load:{}});S.had.Spaceship=1;find(S,'Spaceship');ev(S,'built','Your spaceship is finished',{n:'Spaceship',first})}else ev(S,'built',SHIP[i][0]+' fitted');return null}
function planStudy(S,n){if(S.plans.some(p=>p.st))return;const p={n,st:(S.know[n]||0)+1};order(S,planCost(p));S.plans.push(p)}
const unplan=(S,i)=>{const p=S.plans[i];if(!p)return;S.plans.splice(i,1);planCost(p).forEach(([a,q])=>spare(S,a,q))};
const planReady=(S,p)=>canPay(S,planCost(p));
function craft(S,dt){for(const at of ['Hands','Workbench','Sun forge','Smelter']){let rate=0;
  if(at=='Hands')rate=S.p.dark||S.fly&&S.fly.crew||!here(S)?0:30;else S.b.forEach(b=>{if(b.k==at)rate+=at=='Smelter'?(b.dead||!(b.ch>0)?0:stat(at,b.l,'Melts')):at=='Sun forge'?(sunOn(S,b)>.5?stat(at,b.l,'Melts'):0):stat(at,b.l,'Makes')});
  // the smelter makes steel first, then helps with anything the sun forge would do, so nights aren't wasted
  const ready=w=>S.q.find(e=>I[e.n].at==w&&canPay(S,I[e.n].rec)),pick=()=>ready(at)||(at=='Smelter'?ready('Sun forge'):undefined);let e=pick();if(at=='Smelter')S._wantSmelter=!!e;S['_on'+at]=!!(e&&rate);if(!e||!rate){S.pr[at]=0;continue}
  S.pr[at]=(S.pr[at]||0)+rate*dt;while(S.pr[at]>=1&&e){S.pr[at]--;pay(S,I[e.n].rec);add(S,e.n,I[e.n].makes);S.stat.made+=I[e.n].makes;if(e.n=='Steel bar')S.stat.steel++;if(--e.c<=0)S.q.splice(S.q.indexOf(e),1);else if(e.w>e.c)e.w=e.c;ev(S,'made');e=pick()}}}

// ---- power
const reachOf=b=>4.5+1.5*b.l,slots=b=>b.k=='Battery warehouse'?4+2*b.l:99;
const holds=b=>HUB.includes(b.k)?stat(b.k,b.l,'Holds'):OWN[b.k]||0;
function nets(S){if(S._nets)return S._nets;const P=S.b.filter(b=>POWERED.includes(b.k)),par={},E=[],used={};P.forEach(b=>par[b.id]=b.id);const f=i=>par[i]==i?i:par[i]=f(par[i]);
 P.forEach((a,i)=>P.slice(i+1).forEach(b=>{const h=[a,b].filter(x=>HUB.includes(x.k));if(!h.length)return;const d=dist(a,b);if(d<=Math.max(...h.map(reachOf)))E.push([d,a,b])}));E.sort((x,y)=>x[0]-y[0]);
 const cab=[];E.forEach(([d,a,b])=>{if(f(a.id)==f(b.id)||(used[a.id]||0)>=slots(a)||(used[b.id]||0)>=slots(b))return;par[f(a.id)]=f(b.id);used[a.id]=(used[a.id]||0)+1;used[b.id]=(used[b.id]||0)+1;cab.push([a,b])});
 const g={};P.forEach(b=>(g[f(b.id)]=g[f(b.id)]||{b:[],in:0,out:0,new:1}).b.push(b));S._cab=cab;S._used=used;return S._nets=Object.values(g)}
const netOf=(S,b)=>nets(S).find(n=>n.b.includes(b));
const stored=n=>n.b.reduce((a,b)=>a+(HUB.includes(b.k)?b.ch||0:0),0);
const room=n=>n.b.reduce((a,b)=>a+(HUB.includes(b.k)?holds(b):0),0);
function drain(n,q){let got=0;for(const b of n.b)if(HUB.includes(b.k)&&got<q){const k=Math.min(b.ch||0,q-got);b.ch-=k;got+=k}return got}
function power(S,dt){S._fi=0;for(const n of nets(S)){let gen=0;n.b.forEach(b=>{if(b.k=='Solar panel')gen+=stat(b.k,b.l,'Makes')*sunOn(S,b)*dt});S.stat.power+=gen;S.year.power+=gen;
  let out=0,pool=gen;for(const b of n.b)if(OWN[b.k]){const w=Math.min(OWN[b.k]-(b.ch||0),40*dt);if(w<=0)continue;const a=Math.min(pool,w);pool-=a;const c=drain(n,w-a);b.ch=(b.ch||0)+a+c;out+=a+c}
  for(const b of n.b)if(HUB.includes(b.k)&&pool>0){const k=Math.min(pool,holds(b)-(b.ch||0));b.ch=(b.ch||0)+k;pool-=k}
  if(S.mt)fillUp(S,n,dt);
  const e=n.new?1:1-Math.exp(-dt*6);n.new=0;n.in+=(gen/dt-n.in)*e;n.out+=(out/dt-n.out)*e}}
const uses=b=>digs(b)?dst(b,'Uses'):b.k=='Robot bay'?(b.job?5:0):['Workshop','Smelter','Water maker','Fuel maker'].includes(b.k)?stat(b.k,b.l,'Uses'):0;
const baySpeed=l=>[1,1,1.3,1.6,2.2,2.8,3.5,5,6.5,8][l]; // a better robot bay builds faster
const burn=S=>S.b.reduce((a,b)=>a+(b.on?uses(b):0),0)+S.r.filter(r=>r.ch>0&&(r.from||r.tgt||r.act=='walk')).length;
function outlook(S){let left=0,makes=0;nets(S).forEach(n=>{left+=stored(n);n.b.forEach(b=>{if(OWN[b.k])left+=b.ch||0;if(b.k=="Solar panel")makes+=stat(b.k,b.l,'Makes')*sunOn(S,b)})});const u=burn(S);return{left,makes,uses:u,lasts:u>0?left/u:Infinity}}

// ---- buildings
const at=(S,i,j)=>S.b.find(b=>b.x==i&&b.y==j);
const HARD=4; // a miner has to be this good to break titanium
const oreNear=(S,b,res,any)=>{const q=dst(b,'Reach'),o=[];for(let j=Math.floor(b.y-q);j<=b.y+q;j++)for(let i=Math.floor(b.x-q);i<=b.x+q;i++){const k=j*W+i;if(i>=0&&j>=0&&i<W&&j<W&&S.A[k]>0&&S.T[k]!='.'&&(S.T[k]=='w')==(b.k=='Ice cutter')&&(any||S.T[k]!='t'||b.l>=HARD)&&Math.hypot(i-b.x,j-b.y)<=q+.01&&(!res||RES[S.T[k]]==res))o.push(k)}return o.sort((a,c)=>Math.hypot(a%W-b.x,(a/W|0)-b.y)-Math.hypot(c%W-b.x,(c/W|0)-b.y))};
const mostNear=(S,b)=>{const c={};oreNear(S,b).forEach(k=>c[RES[S.T[k]]]=(c[RES[S.T[k]]]||0)+S.A[k]);return Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0])};
const canPlace=(S,i,j,n,l=1,moving)=>{const k=j*W+i;if(i<0||j<0||i>=W||j>=W||Math.hypot(i-C,j-C)>rad(S))return S.at=='moon'?"That's off the edge of the moon":"That's off the edge of the planet";if(!S.see[k])return'Too dark to build there. Walk closer first';if(at(S,i,j))return'Something is already there';if(S.water[k])return'That’s a lake now';if(S.T[k]!='.'&&S.A[k]>0)return'Dig that spot out first, or build beside it';if(n=='Warehouse'&&Math.hypot(i-C,j-C)>14)return'Warehouses share with your base, so they have to stand near it';if(digs({k:n})&&!oreNear(S,{k:n,x:i,y:j,l},null,true).length)return n=='Miner'?'Nothing to dig within reach':'No ice within reach. Put it beside a frozen crater';if(n=='Lander'&&!moving&&S.at!='home')return'It has to be built on your first planet';return null};
function place(S,n,i,j){const e=canPlace(S,i,j,n);if(e)return e;if(n=='Lander'&&crafts(S).some(b=>b.k=='Lander'))return'You already have a lander';if(!canPay(S,I[n].rec))return'The parts are gone';pay(S,I[n].rec);const pi=S.plans.findIndex(p=>p.n==n&&!p.up&&!p.fix&&!p.st);if(pi>=0)S.plans.splice(pi,1);
 const b={id:S.nid++,k:n,x:i,y:j,l:1,ch:0};if(digs(b)){b.buf=0;b.res=mostNear(S,b)[0]||'Titanium ore'}if(n=='Lander')b.load={};if(S.at=='moon'&&n=='Solar panel')S.had.moonsun=1;if(n=='Workshop')b.keep={};const first=!S.had[n];S.b.push(b);S.had[n]=1;find(S,n);S._nets=null;look(S,i,j,5);ev(S,'built',n+' built',{n,first});return null}
// moving costs nothing and keeps the level, battery and routes. The building stays where it was until you set it down.
const canMove=(S,b,i,j)=>b.k=='Pile'?'Your base has to stay where it is':canPlace(S,i,j,b.k,b.l,true);
function move(S,b,i,j){const e=canMove(S,b,i,j);if(e)return e;b.x=i;b.y=j;if(digs(b)){b.empty=false;if(!oreNear(S,b,b.res).length){if(b.buf){add(S,b.res,b.buf);b.buf=0}b.res=mostNear(S,b)[0]||'Titanium ore'}}S._nets=null;look(S,i,j,5);ev(S,'built',b.k+' moved');return null}
// what upgrades ask for has to exist in the game already. Solar panels wait for circuit boards.
const canStudy=(n,S,t=S&&S.know[n]||0)=>t<2&&D.hasLevels(n)&&D.costAt(n,t*3+4).every(([a])=>STAGE.includes(a)&&(!S||known(S,a))),topL=(S,n)=>3+3*(S.know[n]||0),studyCost=(S,n)=>S.know[n]?STUDY2:STUDY;
// a plan is done with everywhere, not only on the world you're looking at
const dropPlans=(S,f)=>{S.plans=S.plans.filter(p=>!f(p));for(const n in S.away)S.away[n].plans=S.away[n].plans.filter(p=>!f(p))};
function startStudy(S,n){const c=studyCost(S,n);if(S.study)return'You’re already studying something';if(!canStudy(n,S))return'Nothing to learn there';if(!anyB(S,b=>b.k=='Workshop'))return'You need a workshop to study in';if(!canPay(S,c))return'Not enough parts yet';pay(S,c);dropPlans(S,p=>p.st);S.study={n,left:STUDYMIN};return null}
const studyShop=S=>anyB(S,b=>b.k=='Workshop'&&b.ch>0&&!b.dead);
function studying(S,dt){if(!S.study)return;const w=studyShop(S);if(!w)return;w.ch=Math.max(0,w.ch-3*dt);S.study.left-=dt;if(S.study.left<=0){const n=S.study.n;S.know[n]=(S.know[n]||0)+1;S.study=null;ev(S,'find','You understand it now. Every '+n.toLowerCase()+' can go to level '+topL(S,n)+'.')}}
function upgrade(S,o){const n=kind(o);if(o.l>=topL(S,n))return'That’s as far as it goes for now';const c=D.costAt(n,o.l+1);if(!canPay(S,c))return'Not enough parts yet';pay(S,c);dropPlans(S,p=>p.up&&p.id==o.id);o.l++;S.had.upgrade=1;if(o.l>2)S.had.l3=1;if(o.l>3)S.had.l4=1;if(o.l>6)S.had.l7=1;S._nets=null;ev(S,'built',n+' is now level '+o.l);return null}
function learnShop(S){S.had.knowShop=1;S.plans=S.plans.filter(p=>!p.fix);find(S,'Workshop')}
// ---- machine warehouses. b.in holds whole machines and robots with their level, charge and settings. They stay on their planet.
const SHED='Machine warehouse',fits=b=>Math.floor(stat(SHED,b.l,'Fits')+1e-6),inside=b=>b.in||[],sheds=S=>S.b.filter(b=>b.k==SHED);
const shedOf=(S,id)=>sheds(S).find(b=>inside(b).some(o=>o.id==id));
const overfull=(S,less,more=0)=>Object.keys(S.st).some(n=>has(S,n)>cap(S)-less+more),adds=b=>Math.round(stat('Warehouse',b.l,'Holds')/2);
function cantStow(S,o,swap){if(o.k&&!I[o.k]||['Pile','Lander','Launch pad','Spaceship',SHED].includes(o.k))return'That has to stay where it is';if(!o.k&&o.dead)return'It’s out of power. Bring it a battery first';if(o.job)return'It’s still building something';if(o.body)return'Your new body is waiting inside. Switch into it first';
 if(swap)return null;if(o.k=='Warehouse'&&overfull(S,adds(o)))return'It’s holding things your base has no other room for';if(!sheds(S).length)return'Build a machine warehouse first';if(!sheds(S).some(b=>inside(b).length<fits(b)))return'No room. Upgrade your machine warehouse or build another';return null}
// takes ore out and drops routes and upgrade plans, so what goes in is only the machine itself
function clear(S,o,to){if(o.buf){add(S,o.res,o.buf);o.buf=0}if(o.n){add(S,o.res,o.n);o.n=0}if(o.bag){for(const n in o.bag)add(S,n,o.bag[n]);o.bag={}}o.on=false;
 if(o.k)S.r.forEach(r=>{if(r.tgt==o.id)r.tgt=0;if(r.from==o.id){if(to)r.from=to;else{r.from=0;r.auto=true}}});else{o.tgt=0;o.home=false;o.from=0;if(!o.s&&!o.fol)o.auto=true}
 S.plans=S.plans.filter(p=>p.id!=o.id);if(S.p.job&&S.p.job.id==o.id&&here(S))S.p.job=null;S.b=S.b.filter(x=>x!=o);S.r=S.r.filter(x=>x!=o);S._nets=null}
function stow(S,o){if(!S.b.includes(o)&&!S.r.includes(o))return'It isn’t here any more';const e=cantStow(S,o);if(e)return e;const b=sheds(S).filter(b=>inside(b).length<fits(b)).sort((p,q)=>dist(p,o)-dist(q,o))[0];clear(S,o);(b.in=b.in||[]).push(o);S.had.stowed=1;return null}
// a miner that isn't beside its old ore any more digs whatever is there
const settle=(S,b)=>{if(digs(b)){b.empty=false;if(!oreNear(S,b,b.res).length)b.res=mostNear(S,b)[0]||'Titanium ore'}S._nets=null};
function putBack(S,id,i,j){const w=shedOf(S,id);if(!w)return'It isn’t in there any more';const o=w.in.find(o=>o.id==id);if(o.k){const e=canPlace(S,i,j,o.k,o.l);if(e)return e;o.x=i;o.y=j;S.b.push(o);settle(S,o);look(S,i,j,5)}else{o.x=w.x+.5;o.y=w.y+1.5;S.r.push(o)}w.in=w.in.filter(x=>x!=o);ev(S,'built',kind(o)+(o.k?' is back in place':' is awake again'));return null}
// the best stored machine of the same kind, if it beats this one. It takes over the spot, the ore, the routes and the settings.
const better=(S,b)=>b.k&&sheds(S).flatMap(inside).filter(o=>o.k==b.k&&o.l>b.l).sort((p,q)=>q.l-p.l)[0];
function swap(S,b){const o=better(S,b);if(!o)return'Nothing better stored';const e=cantStow(S,b,true);if(e)return e;const w=shedOf(S,o.id);if(digs(b))o.res=b.res;if(b.keep)o.keep={...b.keep};if(b.fa!=null)o.fa=b.fa;o.x=b.x;o.y=b.y;clear(S,b,o.id);w.in=w.in.filter(x=>x!=o);w.in.push(b);S.b.push(o);settle(S,o);ev(S,'built',`Level ${o.l} ${low(o.k)} in place. The old one is stored.`);return null}
// miners and ice cutters with nothing at all left in reach, not even something too hard for them
const spent=S=>S.b.filter(b=>digs(b)&&!oreNear(S,b,null,true).length);
function packUp(S){let n=0;for(const b of spent(S))if(!stow(S,b))n++;return n}
// what went into building it, before upgrades. A finished ship has its launch pad in it too.
const madeOf=b=>[...I[b.k].rec,...(b.k=='Spaceship'?I['Launch pad'].rec:SHIP.flatMap((x,i)=>b.pc&&b.pc[i]?x[1]:[]))];
// what you get for taking it down: half of everything that ever went in, upgrades too, and every battery
function backOf(b){const m={},put=l=>l.forEach(([a,q])=>m[a]=(m[a]||0)+q);put(madeOf(b));for(let l=2;l<=(b.l||1);l++)put(D.costAt(b.k,l));return Object.entries(m).map(([a,q])=>[a,a=='Battery'?q:Math.floor(q/2)]).filter(x=>x[1])}
// everything that can fly you somewhere, on any world or in the air
const crafts=S=>[S,...Object.values(S.away)].flatMap(p=>p.b.filter(b=>b.k=='Lander'||b.k=='Spaceship')).concat(S.fly?[S.fly.o]:[]);
function cantTake(S,b){if(inside(b).length)return'Empty it first. There are machines inside';if(b.job)return'It’s still building something. Wait for it to finish';if(b.body)return'Your new body is waiting inside. Switch into it first';if((b.k=='Lander'||b.k=='Spaceship')&&S.p.on!='home'&&crafts(S).length<2)return'It’s your only way home';return null}
function takeDown(S,b){const no=cantTake(S,b);if(no)return no;if(!S.b.includes(b))return'It isn’t here any more';if(!I[b.k]||b.k=='Pile'||b.k=='Lander'&&(S.at!='home'||S.p.on!='home'))return;if(b.fixed&&!S.had.knowShop)learnShop(S);backOf(b).forEach(([a,q])=>{add(S,a,q);if(a=='Battery')emptied(S,q)});if(b.buf)add(S,b.res,Math.floor(b.buf));if(HUB.includes(b.k)&&b.ch>0)for(const x of(netOf(S,b)||{b:[]}).b)if(x!=b&&HUB.includes(x.k)){const k=Math.min(b.ch,Math.max(0,holds(x)-(x.ch||0)));x.ch=(x.ch||0)+k;b.ch-=k}S.b=S.b.filter(x=>x!=b);S.r.forEach(r=>{if(r.from==b.id){r.from=0;r.auto=true}});S.plans=S.plans.filter(p=>p.id!=b.id);if(S.p.job&&S.p.job.id==b.id)S.p.job=null;S._nets=null}
function tool(S,n){const c=I[n].rec;if(!canPay(S,c))return'Not enough parts yet';pay(S,c);S.plans=S.plans.filter(p=>p.n!=n);S.p[TOOLKEY[n]]=true;if(n=='Sonar')seams(S);S.had[n]=1;find(S,n);ev(S,'built',n+' made');return null}
// a body is on offer when it beats the one you're in and there isn't one made or being made already
const BODIES=['First body','Worker body','Moon body'],rank=n=>BODIES.indexOf(n);
const canBody=(S,n)=>known(S,n)&&rank(n)>rank(S.p.body)&&!anyB(S,b=>b.k=='Robot bay'&&(b.body&&rank(b.body)>=rank(n)||b.job&&b.job.n==n));
function startBay(S,b,n){if(b.job)return'The bay is already building something';if(b.body)return'A new body is waiting in there. Switch into it first';if(rank(n)>0&&!canBody(S,n))return'You don’t need another one';if(!canPay(S,I[n].rec))return'Not enough parts yet';pay(S,I[n].rec);const i=S.plans.findIndex(p=>p.n==n&&!p.up&&!p.st);if(i>=0)S.plans.splice(i,1);b.job={n,left:n=='Moon body'?2:n=='Worker body'?1.5:.5};return null}

function dig(S,k,q){const g=Math.min(q,S.A[k]);S.A[k]-=g;const n=RES[S.T[k]];if(n=='Ice')S.stat.ice+=g;S.stat.dug+=g;S.year.dug+=g;if(S.deep&&S.deep.some(d=>d.on&&d.on.includes(k)))S.stat.seam+=g;S.reveal[n]=(S.reveal[n]||0)+g;find(S,n);if(S.A[k]<=0){ev(S,'hole');if(S.H)sink(S,k)}return g}
// digging a tile out lowers the ground, and may uncover something harder underneath
function sink(S,k){S.H[k]=Math.max(0,S.H[k]-1);if(S.U&&S.U[k]&&S.U[k]!='.'){const T=S.T.split('');T[k]=S.U[k];S.T=T.join('');const u=S.U.split('');u[k]='.';S.U=u.join('');S.A[k]=S.A0[k]=180;delete S.scan[k];if(!S.had.under){S.had.under=1;ev(S,'find','There’s something harder under the '+'aluminum. It’s a deeper layer.')}}}
// What a workshop should make next to keep its shelves full. It never takes what your own orders and plans need,
// makes the in-between parts itself, and asks the sun forge for bars and glass. b._why says what it waits for.
function shopWork(S,b){const v=virt(S);let why=null;const say=m=>{why=why||m};
 const live=S.b.some(x=>x.k=='Smelter'&&!x.dead),forge=(n,k)=>{const at=I[n].at.toLowerCase();if(!S.b.some(x=>x.k==I[n].at||x.k=='Smelter')){say('Needs a '+at+' for '+n.toLowerCase()+'s');return}if(!S.q.some(e=>e.n==n)){const l=short(S,[[n,k+Math.max(0,v[n]||0)]]);if(l.length){say('Waiting for '+l.map(x=>x[0].toLowerCase()).join(' and '));return}order(S,[[n,k+Math.max(0,v[n]||0)]]);const q=S.q.find(e=>e.n==n);if(q)q.w=q.c}say(at=='smelter'?live?'Waiting for the smelter':'The smelter has no power':live&&!isDay(S)?'Waiting for the smelter':S.b.some(x=>x.k=='Sun forge'&&sunOn(S,x)>.5)?'Waiting for the sun forge':'Waiting for sunrise. The sun forge has stopped')};
 const next=n=>{let ok=true;for(const[a,q]of I[n].rec){const free=(v[a]||0)>=q;if(free&&has(S,a)>=q)continue;ok=false;if(!I[a].rec.length||free)say('Waiting for '+a.toLowerCase());else if(HOT.includes(I[a].at))forge(a,Math.max(4,q-(v[a]||0)));else{const r=next(a);if(r)return r}}return ok?n:null};
 b._q=null;const ord=S.q.filter(e=>I[e.n].at=='Workshop'),now=ord.find(e=>canPay(S,I[e.n].rec));if(now){b._why=null;b._q=now;return now.n}if(ord.length)say('Waiting for '+I[ord[0].n].rec.filter(([a,q])=>has(S,a)<q).map(x=>x[0].toLowerCase()).join(' and '));
 const top=cap(S),l=Object.entries(b.keep||{}).filter(([n,t])=>t>0&&has(S,n)<Math.min(t,top)).sort((x,y)=>has(S,x[0])/x[1]-has(S,y[0])/y[1]);
 for(const[n,t]of l){if(HOT.includes(I[n].at)){forge(n,Math.min(10,Math.min(t,top)-has(S,n)));continue}const r=next(n);if(r){b._why=null;return r}}
 b._why=ord.length||Object.values(b.keep||{}).some(t=>t>0)?why||'Everything is stocked':'Nothing picked yet';return null}
// Water only goes where the ground is completely dug out and nothing stands on it, nearest to the machine first.
const ICE=3,SPARE=20,spareIce=b=>b.rs??SPARE,lake=(S,b)=>{let best=null,bd=1e9;for(const k in S.water){const d=Math.hypot(k%W-b.x,(k/W|0)-b.y);if(d<bd){bd=d;best=+k}}return best};
const hole=(S,b)=>{let best=null,bd=1e9;for(let k=0;k<W*W;k++)if(S.T[k]!='.'&&S.A[k]<=0&&!S.water[k]&&S.see[k]&&!at(S,k%W,k/W|0)){const d=Math.hypot(k%W-b.x,(k/W|0)-b.y);if(d<bd){bd=d;best=k}}return best};
const FUELS=20; // how much fuel a fuel maker keeps ready until you change it
function machines(S,dt){for(const b of S.b){if(b.load)trim(S,b);
  if(digs(b)){let ore=oreNear(S,b,b.res);
    // out of one ore: once it has been emptied, it moves on to whatever else it can reach
    if(!ore.length&&!(b.buf>=1)){const next=mostNear(S,b)[0];if(next){if(b.ran)ev(S,'info',`A miner ran out of ${b.res.toLowerCase()} and moved on to ${next.toLowerCase()}.`);b.res=next;b.buf=0;b.empty=false;ore=oreNear(S,b,next)}}b.full=b.buf>=dst(b,'Holds');if(!ore.length&&!b.empty&&b.ran&&!mostNear(S,b).length)ev(S,'info',(b.k=='Miner'?'A miner has dug':'An ice cutter has dug')+' out all the '+b.res.toLowerCase()+' it can reach.');b.empty=!ore.length;const want=!b.full&&!b.empty,was=b.dead;if(b.ch<=0)b.dead=true;else if(b.ch>.6)b.dead=false;
    if(b.dead&&!was&&b.ran&&want){S.stat.outages++;S.year.outages++;ev(S,'dead',(b.k=='Miner'?'A miner':'An ice cutter')+' ran out of power',{id:b.id})}
    b.on=want&&!b.dead;if(b.on){b.ran=1;b.ch=Math.max(0,b.ch-uses(b)*dt);b.acc=(b.acc||0)+dst(b,'Digs')*dt;while(b.acc>=1){b.acc--;const k=oreNear(S,b,b.res)[0];if(k==null)break;dig(S,k,1);b.buf++}}}
  else if(b.k=='Robot bay'){b.on=!!b.job&&b.ch>0;if(b.on){b.ch=Math.max(0,b.ch-5*dt);b.job.left-=dt*baySpeed(b.l);if(b.job.left<=0){const n=b.job.n;b.job=null;S.had[n]=1;find(S,n);
     if(n=='Hauler'){S.r.push({id:S.nid++,x:b.x+.5,y:b.y+1.5,l:1,ch:stat('Hauler',1,'Runs'),n:0,res:null,from:0,auto:true,mode:'loop',left:0,full:true,pw:0});ev(S,'built','Your hauler woke up. It empties your miners by itself.')}
     else if(n=='Cart'){S.r.push({id:S.nid++,c:1,x:b.x+.5,y:b.y+1.5,l:1,ch:stat('Cart',1,'Runs'),n:0,res:null,bag:{},fol:true,from:0,auto:false,mode:'loop',left:0,full:true,pw:0});ev(S,'built','Your cart rolls out and lines up behind you.')}
     else if(n=='Scout'){S.r.push({id:S.nid++,s:1,x:b.x+.5,y:b.y+1.5,l:1,ch:stat('Scout',1,'Runs')});ev(S,'built','Your scout woke up and headed for the dark.')}
     else{b.body=n;ev(S,'built','Your new body is ready. Tap the robot bay to switch into it.')}}}}
  else if(b.k=='Workshop'){b._t=(b._t||0)-dt;if(b._t<=0){b._t=.02;b._job=shopWork(S,b)}const want=!!b._job,was=b.dead;if(b.ch<=0)b.dead=true;else if(b.ch>.6)b.dead=false;
    if(b.dead&&!was&&b.ran&&want){S.stat.outages++;S.year.outages++;ev(S,'dead','A workshop ran out of power',{id:b.id})}
    b.on=want&&!b.dead;if(b.on){b.ran=1;b.ch=Math.max(0,b.ch-uses(b)*dt);b.acc=(b.acc||0)+stat(b.k,b.l,'Makes')*dt;while(b.acc>=1&&b._job){b.acc--;const n=b._job;if(canPay(S,I[n].rec)){pay(S,I[n].rec);add(S,n,I[n].makes);S.stat.made+=I[n].makes;S.had.shopMade=1;S.had[n]=1;ev(S,'made');if(b._q&&S.q.includes(b._q)&&--b._q.c<=0)S.q.splice(S.q.indexOf(b._q),1)}b._job=shopWork(S,b)}}}
  else if(b.k=='Smelter'){const want=!!S._wantSmelter,was=b.dead;if(b.ch<=0)b.dead=true;else if(b.ch>.6)b.dead=false;
    if(b.dead&&!was&&b.ran&&want){S.stat.outages++;S.year.outages++;ev(S,'dead','A smelter ran out of power',{id:b.id})}b.on=want&&!b.dead;if(b.on){b.ran=1;b.ch=Math.max(0,b.ch-uses(b)*dt)}}
  else if(b.k=='Lander'){b.ch=Math.min(OWN.Lander,(b.ch||0)+4*sunOn(S,b)*dt);b.dead=false;b.on=b.ch>=OWN.Lander-.01}
  else if(b.k=='Water maker'){b._t=(b._t||0)-dt;if(b._t<=0){b._t=.05;b._to=b.fz?lake(S,b):hole(S,b)}const can=()=>b._to!=null&&(b.fz?S.water[b._to]:!S.water[b._to]&&S.A[b._to]<=0&&!at(S,b._to%W,b._to/W|0))&&(b.fz?cap(S)-has(S,'Ice')>=ICE:has(S,'Ice')>=ICE+spareIce(b)),want=can(),was=b.dead;if(b.ch<=0)b.dead=true;else if(b.ch>.6)b.dead=false;
    if(b.dead&&!was&&b.ran&&want){S.stat.outages++;S.year.outages++;ev(S,'dead','A water maker ran out of power',{id:b.id})}b.on=want&&!b.dead;if(b.on){b.ran=1;b.ch=Math.max(0,b.ch-uses(b)*dt);b.acc=(b.acc||0)+stat(b.k,b.l,'Fills')*dt;while(b.acc>=1&&can()){b.acc--;if(b.fz){delete S.water[b._to];add(S,'Ice',ICE);b._to=lake(S,b);continue}S.st.Ice-=ICE;S.water[b._to]=1;delete S.wear[b._to];S.stat.lake++;if(S.stat.lake==1)ev(S,'find','Water. The first this planet has had in a very long time.');b._to=hole(S,b)}}}
  else if(b.k=='Fuel maker'){const can=()=>has(S,'Ice')>=2+spareIce(b)&&has(S,FUEL)<Math.min(b.want??FUELS,cap(S)),want=can(),was=b.dead;if(b.ch<=0)b.dead=true;else if(b.ch>.6)b.dead=false;
    if(b.dead&&!was&&b.ran&&want){S.stat.outages++;S.year.outages++;ev(S,'dead','A fuel maker ran out of power',{id:b.id})}b.on=want&&!b.dead;if(b.on){b.ran=1;b.ch=Math.max(0,b.ch-uses(b)*dt);b.acc=(b.acc||0)+stat(b.k,b.l,'Makes')*dt;while(b.acc>=1&&can()){b.acc--;S.st.Ice-=2;add(S,FUEL,1)}}}
  else b.on=b.k=='Charging station'?b.ch>0:true}}

// ---- movement
const wearAt=(S,x,y)=>S.wear[(y|0)*W+(x|0)]||0;
function go(S,o,tx,ty,speed,dt,pass){const d=Math.hypot(tx-o.x,ty-o.y);let s=speed*dt*60;if(S.H&&d>.02){const a=high(S,o.x,o.y),b=high(S,o.x+(tx-o.x)/d*.6,o.y+(ty-o.y)/d*.6);if(b>a)s/=1+(b-a)*.7}if(d<=s||d<.02){o.x=tx;o.y=ty;return true}const k=(o.y|0)*W+(o.x|0);o.x+=(tx-o.x)/d*s;o.y+=(ty-o.y)/d*s;o.f=Math.atan2(ty-o.y,tx-o.x);const k2=(o.y|0)*W+(o.x|0);if(k2!=k&&pass)S.wear[k2]=Math.min(100,(S.wear[k2]||0)+pass);return false}
const carry=S=>stat(S.p.body,1,'Carries')+(S.p.cart?15:0),maxCh=S=>({'First body':60,'Moon body':240})[S.p.body]||120;
const sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
const stores=S=>S.b.filter(b=>b.k=='Pile'||b.k=='Warehouse');
const near=(o,l)=>l.reduce((m,b)=>!m||Math.hypot(b.x+.5-o.x,b.y+.5-o.y)<Math.hypot(m.x+.5-o.x,m.y+.5-o.y)?b:m,null);
// The bag always empties, even a little past the limit, so nothing gets stuck in it. Digging is what stops at the limit.
function drop(S){for(const n in S.p.bag)add(S,n,S.p.bag[n]);S.p.bag={};ev(S,'drop')}
const roomFor=(S,n)=>Math.max(0,cap(S)-has(S,n)-(here(S)?[S.p,...S.r]:S.r).reduce((a,o)=>a+(o.bag&&o.bag[n]||0),0));
// A cart that follows you takes what's in your bag, so you can keep digging far from home.
const myCart=S=>S.r.filter(r=>r.c&&r.fol&&!r.dead&&!r.chg).sort((a,b)=>sum(a.bag)-sum(b.bag)||dist(a,S.p)-dist(b,S.p))[0];
function load(S,r){const p=S.p;let room=Math.round(stat('Cart',r.l,'Carries'))-sum(r.bag);for(const n in p.bag){const q=Math.min(room,p.bag[n]);if(q<=0)continue;r.bag[n]=(r.bag[n]||0)+q;p.bag[n]-=q;room-=q;if(!p.bag[n])delete p.bag[n];S.had.loaded=1;ev(S,'drop')}}
const fullMsg=(n,S)=>`Your base is full of ${n.toLowerCase()}, so you stopped. ${known(S,'Warehouse')?'Use some up or build a warehouse.':'Use some up. Try digging something else for now.'}`;
function player(S,dt){const p=S.p;p.ch=Math.min(maxCh(S),p.ch+8*sunOn(S,p)*dt);if(p.dark){if(p.ch>=12){p.dark=false;ev(S,'wake','Sunlight. You wake up.')}return}
 const j=p.job;p.act=null;if((!j||j.k=='walk')&&sum(p.bag)&&cap(S)){const b=near(p,stores(S));if(Math.hypot(b.x+.5-p.x,b.y+.5-p.y)<1.4)drop(S)}if(!j)return;p.ch-=4*dt;if(p.ch<=0){p.ch=0;p.dark=true;p.job=null;ev(S,'sleep',"You're out of charge. You'll wake when the sun reaches you.");return}
 const walk=(x,y,r=1)=>{if(Math.hypot(x-p.x,y-p.y)<=r)return true;p.act='walk';const d=go(S,p,x,y,p.body=='Moon body'?4.2:3,dt,1);S.stat.steps+=3*dt*60;look(S,p.x,p.y,5.5);return d};
 if(j.k=='walk'){if(walk(j.x,j.y,.05))p.job=null}
 else if(j.k=='dig'){const c=j.c=j.c||S.T[j.i],res=RES[c];if(res=='Ice'||res=='Titanium ore'&&p.body!='Moon body'){p.job=sum(p.bag)?{k:'store'}:null;ev(S,'info',res=='Ice'?'Too hard for your hands. An ice cutter can do it.':'Titanium is too hard for this body. A level 4 miner can break it.');return}if(!j.back&&!roomFor(S,res)){ev(S,'info',fullMsg(res,S));if(!sum(p.bag)){p.job=null;return}j.back=j.last=true}if(sum(p.bag)>=carry(S))j.back=true;
  if((S.A[j.i]<=0||S.T[j.i]!=c)&&!j.back){const n=c;let best=null,bd=3.2;S.A.forEach((a,k)=>{if(a>0&&S.T[k]==n&&S.see[k]){const d=Math.hypot(k%W-j.i%W,(k/W|0)-(j.i/W|0));if(d<bd){bd=d;best=k}}});if(best==null){if(sum(p.bag))j.back=j.last=true;else{p.job=null;ev(S,'info','That spot is dug out.');return}}else j.i=best}
  if(j.back&&sum(p.bag)){const c=myCart(S),b=near(p,stores(S));if(c&&dist({x:b.x+.5,y:b.y+.5},p)>6){if(!c.home&&dist(c,p)<2.2)load(S,c);if(sum(p.bag)>=(j.last?1:carry(S))){p.act='wait';p.ch+=4*dt;return}j.back=false;if(j.last)p.job=null;return}}
  if(j.back){const b=near(p,stores(S));if(walk(b.x+.5,b.y+.5)){drop(S);j.back=false;if(j.last)p.job=null}}
  else if(walk(j.i%W+.5,(j.i/W|0)+.5,.95)){p.act='dig';p.dig+=dt*60/1.5;p.f=Math.atan2((j.i/W|0)+.5-p.y,j.i%W+.5-p.x);if(p.dig>=1){p.dig=0;const g=dig(S,j.i,Math.min(p.drill?3:1,carry(S)-sum(p.bag),roomFor(S,res))),n=res;p.bag[n]=(p.bag[n]||0)+g;ev(S,'scoop',null,{n,g,x:j.i%W,y:j.i/W|0})}}}
 else if(j.k=='build'){if(walk(j.x+.5,j.y+.5,1.4)){p.act='build';j.w=(j.w||0)+dt*60;if(j.w>1.6){const e=place(S,j.n,j.x,j.y);p.job=null;if(e)ev(S,'info',e)}}}
 else if(j.k=='store'){const b=near(p,stores(S));if(walk(b.x+.5,b.y+.5)){drop(S);p.job=null}}
 else if(j.k=='move'){const b=S.b.find(b=>b.id==j.id);if(!b){p.job=null;return}if(!j.got){if(walk(b.x+.5,b.y+.5,1.4)){p.act='build';j.w=(j.w||0)+dt*60;if(j.w>1){j.got=true;j.w=0}}}else if(walk(j.x+.5,j.y+.5,1.4)){p.act='build';j.w+=dt*60;if(j.w>1){const e=move(S,b,j.x,j.y);p.job=null;if(e)ev(S,'info',e)}}}
 else if(j.k=='back'){if(walk(j.x+.5,j.y+.5,1.4)){p.act='build';j.w=(j.w||0)+dt*60;if(j.w>1){const e=putBack(S,j.id,j.x,j.y);p.job=null;if(e)ev(S,'info',e)}}}
 else if(j.k=='use'){const o=S.b.find(b=>b.id==j.id)||S.r.find(r=>r.id==j.id);if(!o){p.job=null;return}if(walk(o.k?o.x+.5:o.x,o.k?o.y+.5:o.y,1.2)){p.job=null;act(S,j.a,o)}}}
function act(S,a,o){const p=S.p;if(a=='fly'){const e=launch(S,o,true);if(e)ev(S,'info',e);return}
 if(a=='repair'){if(o.k!='Wreck')return;if(!canPay(S,REPAIR)){ev(S,'info','You don’t have the parts to repair it yet.');return}pay(S,REPAIR);S.plans=S.plans.filter(p=>!p.fix);Object.assign(o,{k:'Workshop',l:1,ch:0,fixed:1,keep:{}});S.had.shop=1;S._nets=null;ev(S,'built','It shudders, and then it runs',{n:'Workshop',first:true});return}
 if(a=='learn'){if(o.k!='Wreck')return;S.b=S.b.filter(b=>b!=o);learnShop(S);I.Workshop.rec.forEach(([n,q])=>add(S,n,Math.floor(q/2)));ev(S,'find','You know how to build a workshop now. Half its parts are in storage.');return}
 if(a=='scrap'){if(o.k!='Scrap')return;S.b=S.b.filter(b=>b!=o);o.loot.forEach(([n,q])=>p.bag[n]=(p.bag[n]||0)+q);S.had.scrap=1;p.job={k:'store'};ev(S,'drop','You picked up '+o.loot.map(([n,q])=>q+' '+n.toLowerCase()).join(', ')+'.');return}
 if(a=='take'){if(!roomFor(S,o.res)){ev(S,'info',fullMsg(o.res,S).replace(', so you stopped',''));return}const g=Math.min(Math.floor(o.buf),carry(S)-sum(p.bag),roomFor(S,o.res));if(g>0){o.buf-=g;p.bag[o.res]=(p.bag[o.res]||0)+g;p.job={k:'store'};ev(S,'drop')}else ev(S,'info','Nothing to take, or your bag is full.')}
 else if(a=='battery'){if(charged(S)<1){ev(S,'info',empties(S)?'Your batteries are all empty. A battery warehouse can fill them.':'You need a battery in your base first.');return}if(o.k){const k=Math.min(CELL,(OWN[o.k]||0)-(o.ch||0)),n=netOf(S,o);let q=CELL-k;o.ch=(o.ch||0)+k;if(n)for(const b of n.b)if(HUB.includes(b.k)){const w=Math.max(0,Math.min(q,holds(b)-(b.ch||0)));b.ch=(b.ch||0)+w;q-=w}}else o.ch=stat(kind(o),o.l,'Runs');o.dead=false;ev(S,'built','Back on.');emptied(S,1)}
 else if(a=='jump'){let q=p.ch;p.ch=0;p.dark=true;p.job=null;if(o.k){const n=netOf(S,o);const k=Math.min(q,(OWN[o.k]||0)-(o.ch||0));o.ch=(o.ch||0)+k;q-=k;o.dead=false;if(n)n.b.forEach(b=>{const k=Math.min(q,holds(b)-(b.ch||0));if(k>0){b.ch=(b.ch||0)+k;q-=k;b.dead=false}})}else{o.ch=Math.min(stat(kind(o),o.l,'Runs'),o.ch+q);o.dead=false}S.had.jump=1;ev(S,'sleep','It wakes up. You go dark.')}}
// ---- the lander. It carries cargo either way, with you or without you. Its own panels refill it, so you can't get stranded.
const FLIGHT=.14,KIT=['Solar panel','Solar panel','Solar panel','Miner','Workbench','Battery warehouse','Charging station'];
const kit=()=>{const o={};KIT.forEach(n=>I[n].rec.forEach(([a,q])=>o[a]=(o[a]||0)+q));o.Battery+=2;return Object.entries(o)};
const holdL=o=>Math.round(stat(o.k,o.l,'Carries')),fuelFor=(S,at=S.at)=>PLACES[at].fuel,isShip=o=>o.k=='Spaceship';
// ---- packing a ship. o.pk is the list of what you mean to build when you land. Its finished parts get loaded, never raw ore,
// with the fuel to leave again on top. Anything you load by hand stays loaded.
const STARTER={'Solar panel':4,'Battery warehouse':1,Workbench:1,'Sun forge':1,Miner:2,'Robot bay':1,Hauler:1,'Charging station':1,Workshop:1,Smelter:1,'Ice cutter':1,'Fuel maker':1},PACK=[...BUILD.filter(n=>n!='Lander'),'Hauler','Cart','Scout'],SPARES=['Frame','Motor','Plate','Wire','Chip','Battery'];
const other=S=>S.at=='home'?'moon':'home',aboard=(o,a)=>(o.load[a]||0)+(a=='Battery'?o.load[EMPTY]||0:0);
const packList=S=>PACK.filter(n=>known(S,n));
function packNeeds(S,o){const m={};for(const n in o.pk||{})I[n].rec.forEach(([a,q])=>m[a]=(m[a]||0)+q*o.pk[n]);if(!Object.keys(m).length)return m;const to=other(S),there=((S.away[to]||{st:{}}).st[FUEL]||0),f=fuelFor(S,to)-there;if(f>0)m[FUEL]=f;return m}
// o.by is how much of the load is there for the list. The rest you put in by hand, and the list never touches it.
const byList=(o,a)=>Math.min((o.by||{})[a]||0,aboard(o,a)),packShort=(S,o)=>Object.entries(packNeeds(S,o)).map(([a,q])=>[a,q-byList(o,a)]).filter(x=>x[1]>0);
const packSize=(S,o)=>sum(o.load||{})+packShort(S,o).reduce((t,x)=>t+x[1],0);
const spareOf=(S,a)=>Math.max(0,has(S,a)-(a==FUEL?fuelFor(S):0));
function topUp(S,o){const l=o.load=o.load||{},by=o.by=o.by||{};let room=holdL(o)-sum(l);for(const[a,q]of packShort(S,o).sort((x,y)=>(y[0]==FUEL)-(x[0]==FUEL))){const k=Math.min(q,room,spareOf(S,a)-aboard(o,a));if(k<=0)continue;by[a]=byList(o,a)+k;room-=k;if(a=='Battery'){const c=Math.min(k,Math.max(0,charged(S)-(l.Battery||0)));if(c)l.Battery=(l.Battery||0)+c;if(k>c)l[EMPTY]=(l[EMPTY]||0)+k-c}else l[a]=(l[a]||0)+k}}
function setPack(S,o,pk){const l=o.load=o.load||{},by=o.by=o.by||{},old=o.pk||{};for(const a in by)by[a]=byList(o,a);o.pk=pk;const now=packNeeds(S,o),size=sum(l)-sum(by)+sum(now);if(size>holdL(o)&&sum(pk)>sum(old)){o.pk=old;return'That won’t fit. It would need '+size+' of '+holdL(o)+' spaces'}
 for(const a in by){let cut=by[a]-(now[a]||0);if(cut<=0)continue;by[a]-=cut;for(const k of a=='Battery'?[EMPTY,a]:[a]){const q=Math.min(cut,l[k]||0);if(!q)continue;l[k]-=q;cut-=q;if(!l[k])delete l[k]}}topUp(S,o);return null}
function packOne(S,o,n,d){const pk={...o.pk},v=Math.max(0,(pk[n]||0)+d);if(v)pk[n]=v;else delete pk[n];return setPack(S,o,pk)}
const packStarter=(S,o)=>setPack(S,o,Object.fromEntries(Object.entries(STARTER).filter(([n])=>known(S,n))));
// what's missing goes in line to be made, and fuel makers here are told to make enough for both trips
function packOrder(S,o){const m=packNeeds(S,o);order(S,Object.entries(m).filter(([a])=>a!=FUEL));const f=fuelFor(S)+(m[FUEL]||0);S.b.forEach(b=>{if(b.k=='Fuel maker')b.want=Math.max(b.want??FUELS,f)})}
// leftover room goes to an even mix of the parts almost everything is made from
function fillSpares(S,o){const l=o.load=o.load||{};let left=holdL(o)-packSize(S,o),n=0,go=true;while(left>0&&go){go=false;for(const a of SPARES){if(left<=0)break;const k=a=='Battery'?(l.Battery||0)<charged(S):has(S,a)>(l[a]||0);if(k){l[a]=(l[a]||0)+1;left--;n++;go=true}}}return n}
// fills whatever room is left with ore, an even share of each kind you have
function fillOre(S,o){const l=o.load=o.load||{};let left=holdL(o)-packSize(S,o),n=0,go=true;while(left>0&&go){go=false;for(const a of Object.values(RES))if(left>0&&has(S,a)>(l[a]||0)){l[a]=(l[a]||0)+1;left--;n++;go=true}}return n}
function trim(S,o){const l=o.load,x=l&&l.Battery?(l.Battery||0)+(l[EMPTY]||0)-has(S,'Battery'):0;for(const a in l){const m=a=='Battery'?Math.max(0,has(S,a)-(l[EMPTY]?Math.min(l[EMPTY],empties(S)):0)):a==EMPTY?empties(S):has(S,a);if(l[a]>m){l[a]=m;if(!m)delete l[a]}}}
// would flying there leave you with no way back? Only when nothing else can fetch you and there's no fuel, no fuel maker and no parts for one
function noReturn(S,o){if(!isShip(o)||S.at!='home'||crafts(S).length>1)return false;const A=S.away.moon,l=o.load||{},f=((A&&A.st[FUEL])||0)+Math.min(l[FUEL]||0,Math.max(0,has(S,FUEL)-fuelFor(S)));return f<fuelFor(S,'moon')&&!(A&&A.b.some(b=>b.k=='Fuel maker'))&&!I['Fuel maker'].rec.every(([a,q])=>aboard(o,a)+((A&&A.st[a])||0)>=q)}
function launch(S,o,crew){trim(S,o);if(S.fly)return S.fly.o==o?'It’s already on its way':'Something else is in the air. Wait for it to land.';if(isShip(o)){const n=fuelFor(S);if(has(S,FUEL)<n)return`It takes ${n} rocket fuel to lift off from here. You have ${has(S,FUEL)}.`}else if(!(o.ch>=OWN.Lander-.01))return'It’s still charging. It needs a full charge to lift off.';const to=S.at=='home'?'moon':'home';if(!crew&&!S.had.moon)return'Someone has to land it there the first time. That’s you.';if(crew&&!here(S))return'You’re not there';if(crew&&noReturn(S,o))return`You’d have no way back. Load ${fuelFor(S,'moon')} rocket fuel, or the parts for a fuel maker.`;if(isShip(o)){o.miss=o.pk?packShort(S,o):[];S.st[FUEL]-=fuelFor(S);S.had.shipfly=1;o.got=o.pk;delete o.pk;delete o.by}
 let room=holdL(o),mt=0;const load={},B=o.load.Battery||0,E=o.load[EMPTY]||0;
 if(B+E){const q=Math.min(B+E,has(S,'Battery'),room),ch=charged(S);mt=Math.min(q,empties(S),Math.max(E,q-ch));if(q>0){load.Battery=q;S.st.Battery-=q;S.mt=(S.mt||0)-mt;room-=q}}
 for(const n in o.load){if(n=='Battery'||n==EMPTY)continue;const q=Math.min(o.load[n],has(S,n),room);if(q>0){load[n]=q;S.st[n]-=q;room-=q}}o.load={};o.ch=0;S.b=S.b.filter(b=>b!=o);S._nets=null;if(to=='moon'){o.hx=o.x;o.hy=o.y}S.fly={o,load,mt,to,left:FLIGHT,crew:!!crew};if(crew){S.p.job=null;S.p.act=null}ev(S,'launch',crew?'Lift off.':`The ${low(o.k)} is on its way.`);return null}
function land(S,dt){const f=S.fly;if(!f||(f.left-=dt)>0)return;S.fly=null;const first=f.to=='moon'&&!S.had.moon,from=S.at;if(first)S.away.moon=newMoon(S);visit(S,f.to);const o=f.o,pad=S.b.find(b=>b.k=='Pile');let x=f.to=='moon'?C+3:o.hx??C+4,y=f.to=='moon'?C-1:o.hy??C+2;if(at(S,x,y)||S.water[y*W+x]){let bd=1e9,bx=x,by=y;for(let k=0;k<W*W;k++){const i=k%W,j=k/W|0,d=Math.hypot(i-x,j-y);if(d<bd&&Math.hypot(i-C,j-C)<rad(S)-1&&!at(S,i,j)&&!S.water[k]&&(S.T[k]=='.'||S.A[k]<=0)){bd=d;bx=i;by=j}}x=bx;y=by}
 o.x=x;o.y=y;S.b.push(o);S._nets=null;look(S,x,y,6);let n=0;for(const k in f.load){add(S,k,f.load[k]);n+=f.load[k]}if(f.mt)S.mt=(S.mt||0)+f.mt;if(f.to=='home'&&(f.load['Titanium ore']||f.load['Titanium bar']))S.had.tihome=1;
 if(f.crew){S.p.on=f.to;S.p.x=x-.6;S.p.y=y+1.4;S._view=f.to}ev(S,'land',first?'You’re on the moon. It’s so quiet. Your cargo is on the ground beside you.':`The ${low(o.k)} touched down`+(n?' with '+n+' things aboard.':'.'),{to:f.to,crew:f.crew});if(first)S.had.moon=1;if(!f.crew&&from!=f.to)visit(S,from)}
// The moon: craters inside craters, ridges, no copper, sand or coal. Titanium sits at the bottom of the deepest pits and under some aluminum.
function newMoon(S){const r=rng(S.seed+4242),N=W*W,R=PLACES.moon.R,H=Array(N).fill(2),T=Array(N).fill('.'),U=Array(N).fill('.'),A=Array(N).fill(0),ds=(x,y,k)=>Math.hypot(k%W-x,(k/W|0)-y);
 for(let n=0;n<7;n++){const a=n*.9+r()*.5,d=8+r()*9,x=C+Math.cos(a)*d,y=C+Math.sin(a)*d*1,q=2.2+r()*1.6;for(let k=0;k<N;k++){const e=ds(x,y,k)+Math.sin(k%W*1.7+(k/W|0)*2.3)*.35;if(e<q)H[k]=Math.min(4,H[k]+1);if(e<q*.5)H[k]=Math.min(4,H[k]+1)}}
 const pits=[];for(let n=0;n<6;n++){let x,y,g=0;do{const a=n*1.047+.4+r()*.5,d=9.5+r()*5;x=Math.round(C+Math.cos(a)*d);y=Math.round(C+Math.sin(a)*d)}while(g++<30&&pits.some(p=>Math.hypot(p.x-x,p.y-y)<6.5));const q=3+r()*1.1,deep=n%2==0;pits.push({x,y,q,deep});for(let k=0;k<N;k++){const e=ds(x,y,k)+Math.sin(k%W*2.1+(k/W|0)*1.3)*.25;if(e<q+1.1&&e>=q&&H[k]<3)H[k]=3;if(e<q)H[k]=1;if(deep&&e<q*.62)H[k]=0}}
 for(let k=0;k<N;k++)if(ds(C,C,k)<5)H[k]=2;
 const lay=(k,t,q)=>{if(ds(C,C,k)<=R-1&&ds(C,C,k)>3.2&&T[k]=='.'){T[k]=t;A[k]=Math.round(q*(.8+r()*.4));return true}};
 for(const p of pits)for(let k=0;k<N;k++){const e=ds(p.x,p.y,k);if(p.deep?e<1.6:0)lay(k,'t',220);else if(!p.deep&&e<1.8){if(lay(k,'l',170))U[k]='t'}else if(p.deep&&e<p.q&&e>1.9&&r()<.3)lay(k,'w',160)}
 for(const[t,n,d0]of[['s',10,5],['l',12,7],['i',12,8],['s',9,13],['i',10,14],['l',9,14],['w',7,16]]){let g=0,put=0;while(g++<60&&!put){const a=r()*6.283,x=Math.round(C+Math.cos(a)*(d0+r()*2)),y=Math.round(C+Math.sin(a)*(d0+r()*2));const l=[];for(let k=0;k<N;k++)if(ds(x,y,k)<2.1&&T[k]=='.'&&H[k]>=1&&ds(C,C,k)<R-1&&ds(C,C,k)>3.2)l.push(k);if(l.length<n*.7)continue;l.sort((p,q)=>ds(x,y,p)-ds(x,y,q)).slice(0,n).forEach(k=>{if(lay(k,t,150))put++})}}
 const M={T:T.join(''),U:U.join(''),A,A0:[...A],H,see:Array(N).fill(0),wear:{},scan:{},deep:null,water:{},far:1,b:[{id:S.nid++,k:'Pile',x:C,y:C,l:1}],r:[],st:{},q:[],plans:[],pr:{},wasNight:false,warned:-1,o0:0};look(M,C,C,10);return M}
function switchBody(S,b){if(!b.body||!here(S))return;if(rank(b.body)<=rank(S.p.body)){I[b.body].rec.forEach(([a,q])=>add(S,a,q));b.body=null;ev(S,'info','You’re already in a better body, so this one was taken apart. All its parts are in storage.');return}S.p.body=b.body;b.body=null;S.p.ch=maxCh(S);S.p.dark=false;S.had.switched=1;ev(S,'switch','You open new eyes.')}

// A scout heads for the nearest place nobody has seen, and turns back while it still has the charge to get home.
const unseen=(S,o)=>{let best=null,bd=1e9;for(let k=0;k<W*W;k++)if(!S.see[k]){const x=k%W,y=k/W|0;if(Math.hypot(x-C,y-C)>rad(S))continue;const d=Math.hypot(x+.5-o.x,y+.5-o.y);if(d<bd){bd=d;best=k}}return best};
const seenPart=S=>{let a=0,b=0;for(let k=0;k<W*W;k++)if(Math.hypot(k%W-C,(k/W|0)-C)<=rad(S)){a++;if(S.see[k])b++}return b/a};
function scout(S,r,dt,chargers,full){const sp=1.4,live=chargers.filter(b=>b.ch>.3),home=near(r,live.length?live:stores(S)),d=Math.hypot(home.x+.5-r.x,home.y+.5-r.y);
 const to=(x,y,near=.3)=>{if(Math.hypot(x-r.x,y-r.y)<=near)return true;r.act='walk';r.ch=Math.max(0,r.ch-dt);go(S,r,x,y,sp,dt,0);look(S,r.x,r.y,4.5);return false};
 if(r.ch<d/(sp*60)+1.2)r.chg=true;if(r.chg){if(to(home.x+.5,home.y+.5,1.05)){if(!live.length){r.act='wait';if(r.ch>=3)r.chg=false;return}const rate=home.k=='Charging station'?stat('Charging station',home.l,'Charges'):8,k=Math.min(rate*dt,full-r.ch,home.ch);home.ch-=k;r.ch+=k;r.act='charge';if(r.ch>=full-.05)r.chg=false}return}
 if(!r.stay){const w=r.sig&&S.b.find(b=>b.k=='Wreck'&&!b.seen);if(r.sig&&!w)r.sig=false;if(w){to(w.x+.5,w.y+.5);return}if(r.to==null||S.see[r.to])r.to=unseen(S,r);if(r.to!=null){to(r.to%W+.5,(r.to/W|0)+.5);return}if(!r.all){r.all=true;ev(S,'info',S.at=='moon'?'Your scout has seen the whole moon.':'Your scout has seen the whole planet.')}}
 if(to(home.x+.5,home.y+.5,1.05)&&r.ch<full-.5&&live.length)r.chg=true}
// The first wreck and a few piles of scrap, out where you haven't looked. Added to old saves too.
function sites(S){const r=rng(S.seed+77),taken=[];const free=(k,far,seen)=>{const x=k%W,y=k/W|0,d=Math.hypot(x-C,y-C);return d>=far&&d<=R-3&&(seen||!S.see[k])&&(S.T[k]=='.'||S.A[k]<=0)&&!S.b.some(b=>Math.hypot(b.x-x,b.y-y)<2)&&!taken.some(q=>Math.hypot(q[0]-x,q[1]-y)<8)};
 const put=(far,seen,o)=>{const l=[];for(let k=0;k<W*W;k++)if(free(k,far,seen))l.push(k);if(!l.length)return false;const k=l[r()*l.length|0];taken.push([k%W,k/W|0]);S.b.push({id:S.nid++,x:k%W,y:k/W|0,l:1,...o});return true};
 put(17,false,{k:'Wreck'})||put(10,false,{k:'Wreck'})||put(12,true,{k:'Wreck'});LOOT.forEach(loot=>put(11,false,{k:'Scrap',loot}))}
// Rich ore buried far out. Only a sonar can find it. S.deep: {x,y,t: what it is, on: its tiles once found}
const DEEP='ikcia',SEAM=800;
const spots=(S,x,y)=>{const o=[];for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){const k=j*W+i;if(Math.hypot(i-C,j-C)<=R-1&&(S.T[k]=='.'||S.A[k]<=0)&&!S.water[k]&&!at(S,i,j))o.push(k)}return o};
function seams(S){if(S.deep||S.at!='home')return;const r=rng(S.seed+311);S.deep=[];for(const t of DEEP)for(const[min,far,gap]of[[9,16,11],[7,14,8],[5,10,6]]){const l=[];for(let k=0;k<W*W;k++){const x=k%W,y=k/W|0,d=Math.hypot(x-C,y-C);if(d<far||d>R-3||S.deep.some(q=>Math.hypot(q.x-x,q.y-y)<gap)||spots(S,x,y).length<min)continue;l.push(k)}if(!l.length)continue;const k=l[r()*l.length|0];S.deep.push({x:k%W,y:k/W|0,t});break}}
// Aluminum, quartz and ice, far out. They were there all along; it takes a better sonar to know them from plain ground.
function farOre(S){if(S.far)return;S.far=1;const r=rng(S.seed+911),used=[],free=(x,y,q)=>{const o=[];for(let j=Math.floor(y-q);j<=y+q;j++)for(let i=Math.floor(x-q);i<=x+q;i++){const k=j*W+i;if(Math.hypot(i-x,j-y)<=q+.1&&Math.hypot(i-C,j-C)<=R-.5&&(S.T[k]=='.'||S.A[k]<=0)&&!S.water[k]&&!at(S,i,j)&&!(S.deep||[]).some(d=>!d.on&&Math.hypot(d.x-i,d.y-j)<2.3))o.push(k)}return o};const T=S.T.split('');
 for(const[t,far,amt]of[['w',20,170],['l',15,150],['q',17,130],['w',20,170],['l',15,150],['q',17,130],['w',19,170],['l',15,150],['w',19,170]])for(const[min,gap,near]of[[11,9,0],[8,7,1],[5,5,3],[3,3,6]]){const l=[];for(let k=0;k<W*W;k++){const x=k%W,y=k/W|0,d=Math.hypot(x-C,y-C);if(d<far-near||d>R-2||used.some(q=>Math.hypot(q[0]-x,q[1]-y)<gap)||free(x,y,2).length<min)continue;l.push(k)}if(!l.length)continue;const c=l[r()*l.length|0],x=c%W,y=c/W|0;used.push([x,y]);for(const k of free(x,y,2))if(r()<.92){T[k]=t;S.A[k]=S.A0[k]=Math.round(amt*(.8+r()*.4));delete S.wear[k];delete S.scan[k]}S.T=T.join('');break}}
const way=(a,b)=>['east','southeast','south','southwest','west','northwest','north','northeast'][Math.round(Math.atan2(b.y-a.y,b.x-a.x)/(Math.PI/4))+8&7];
const PING=4,sees=S=>Math.round(stat('Sonar',S.p.sl||1,'Sees'));
function ping(S){const p=S.p;if(!p.sonar||p.dark||!here(S))return'';if(p.ch<PING+3)return'Not enough charge to ping. Stand in the sun for a moment.';p.ch-=PING;const q=sees(S);S.had.ping=1;ev(S,'ping',null,{x:p.x,y:p.y,r:q});
 for(let j=Math.floor(p.y-q);j<=p.y+q;j++)for(let i=Math.floor(p.x-q);i<=p.x+q;i++){const k=j*W+i;if(i>=0&&j>=0&&i<W&&j<W&&Math.hypot(i+.5-p.x,j+.5-p.y)<=q&&S.T[k]!='.'&&S.A[k]>0)S.scan[k]=1}
 const left=(S.deep||[]).filter(d=>!d.on),far=d=>Math.hypot(d.x+.5-p.x,d.y+.5-p.y),hit=left.filter(d=>far(d)<=q);
 for(const d of hit){let wet=0,on=[];for(let j=d.y-1;j<=d.y+1;j++)for(let i=d.x-1;i<=d.x+1;i++){const k=j*W+i,b=at(S,i,j);if(S.water[k])wet++;if(b)on.push(b)}
  // never uncovered under something, or that part of the ore would be gone for good
  if(wet||on.length){ev(S,'info',`Something’s buried right here, but ${wet?'a lake is on top of it. Turn it back into ice, then ping again.':(on.length==1?'your '+low(on[0].k)+' is':'your buildings are')+' on top of it. Move '+(on.length==1?'it':'them')+' and ping again.'}`);continue}d.on=spots(S,d.x,d.y);const T=S.T.split('');d.on.forEach(k=>{T[k]=d.t;S.A[k]=S.A0[k]=SEAM;S.scan[k]=1;delete S.wear[k]});S.T=T.join('');look(S,d.x+.5,d.y+.5,3);S.had.seam=1;find(S,RES[d.t]);ev(S,'find',`Buried ${RES[d.t].toLowerCase()}, ${(d.on.length*SEAM).toLocaleString('en-US')} of it, packed into one small spot.`)}
 if(!hit.length){const d=left.sort((a,b)=>far(a)-far(b))[0];ev(S,'info',!d?S.at=='moon'?'No echoes. Nothing is buried here.':'Nothing else is buried on this planet.':`${far(d)<q*2?'A strong':far(d)<q*3.5?'An':'A faint'} echo to the ${way(p,{x:d.x+.5,y:d.y+.5})}. Something is buried ${far(d)<q*2?'close by':far(d)<q*3.5?'out there':'a long way off'}.`)}return null}
// A hauler with no miner of its own (r.auto) works for all of them: it goes where a full load will be ready by the time
// it arrives, fullest first, and never to one another hauler already has covered.
const wireless=(S,m)=>{const n=netOf(S,m);return!n||!n.b.some(b=>HUB.includes(b.k))};
const bank=S=>nets(S).find(n=>stored(n)>12&&n.b.some(b=>b.k=='Battery warehouse'));
// room left for an ore, counting what's already on its way. A trip is worth it from LEAST up, even if it isn't a whole load
const LEAST=10,space=(S,n,r)=>cap(S)-has(S,n)-S.r.reduce((a,o)=>a+(o!=r&&o.res==n?o.n||0:0),0);
function pickMiner(S,r,cp){let best=null,bs=-1e9;const s=near(r,stores(S)),home=Math.hypot(s.x+.5-r.x,s.y+.5-r.y)<1.6;const most=cp;for(const m of S.b){if(!digs(m))continue;const cp=Math.min(most,dst(m,'Holds'));if(!(space(S,m.res,r)>=Math.min(LEAST,cp,m.empty?Math.max(1,Math.floor(m.buf||0)):cp)))continue;
  const others=S.r.filter(o=>o!=r&&!o.s&&!o.dead&&!o.n&&(o.from||o.tgt)==m.id),av=Math.floor(m.buf||0)-others.reduce((a,o)=>a+Math.round(stat(kind(o),o.l,'Carries')),0),d=Math.hypot(m.x+.5-r.x,m.y+.5-r.y)/66;
  const ready=av+(m.on?dst(m,'Digs')*d:0)>=cp||m.empty&&av>0,feed=!others.length&&!m.empty&&m.ch<2&&wireless(S,m)&&(r.pw||home&&bank(S));if(!ready&&!feed)continue;
  const v=(m.buf||0)/dst(m,'Holds')*2+(feed?1:0)+d*(r.c?2:-2);if(v>bs){bs=v;best=m}}
 if(best&&home&&!r.pw&&wireless(S,best)){const n=bank(S);if(n)r.pw=drain(n,10)}return best}
// about how many haulers it takes to keep every miner emptied, from how fast they dig and how far they are
function hauling(S){const l=S.r.filter(r=>!r.s&&(r.auto||r.from)),ms=S.b.filter(b=>digs(b)&&!b.empty),cp=l.length?l.reduce((a,r)=>a+Math.round(stat(kind(r),r.l,'Carries')),0)/l.length:10;
 const need=ms.reduce((a,m)=>{const s=near({x:m.x+.5,y:m.y+.5},stores(S));return a+dst(m,'Digs')*2*Math.hypot(s.x-m.x,s.y-m.y)/66/cp},0);
 return{miners:ms.length,have:l.length,need:ms.length?Math.max(1,Math.ceil(need)):0,resting:l.filter(r=>r.act=='rest').length,full:ms.filter(m=>m.full&&cap(S)-has(S,m.res)>=LEAST).length,noroom:[...new Set(ms.filter(m=>cap(S)-has(S,m.res)<LEAST).map(m=>m.res))]}}
function haulers(S,dt){const chargers=S.b.filter(b=>b.k=='Charging station'||b.k=='Robot bay');
 for(const r of S.r){const full=stat(kind(r),r.l,'Runs');r.act=null;if(r.ch<=0){if(!r.dead){r.dead=true;S.stat.outages++;S.year.outages++;ev(S,'dead',`A ${kind(r).toLowerCase()} ran out of power`,{id:r.id})}continue}r.dead=false;if(r.s){scout(S,r,dt,chargers,full);continue}
  let m=S.b.find(b=>b.id==r.from);const sp=r.c&&r.fol?3:1.1*(1+wearAt(S,r.x,r.y)/100);
  const mv=b=>{if(Math.hypot(b.x+.5-r.x,b.y+.5-r.y)<=1.05)return true;r.act='walk';r.ch=Math.max(0,r.ch-dt);go(S,r,b.x+.5,b.y+.5,sp,dt,2.5);return false};
  // charge when low, if anything can charge it
  const live=chargers.filter(b=>b.ch>.3);if(r.ch<Math.min(3,full*.4)&&live.length)r.chg=true;
  if(r.chg){const c=near(r,live);if(!c)r.chg=false;else{if(mv(c)){const rate=c.k=='Charging station'?stat('Charging station',c.l,'Charges'):8,k=Math.min(rate*dt,full-r.ch,c.ch);c.ch-=k;r.ch+=k;r.act='charge';if(r.ch>=full-.05)r.chg=false}continue}}
  if(r.c&&(r.fol||sum(r.bag))){const p=S.p,cp=Math.round(stat('Cart',r.l,'Carries')),q=sum(r.bag);if(r.fol&&r.n){r.bag[r.res]=(r.bag[r.res]||0)+r.n;r.n=0}
   const me=here(S);if(q&&(q>=cp||!me||!r.fol||p.dark||!p.job||p.job.k!='dig'))r.home=true;if(!q)r.home=false;
   if(r.home){if(mv(near(r,stores(S)))){for(const n in r.bag)add(S,n,r.bag[n]);S.stat.hauled+=q;S.had.cartHome=1;r.bag={};r.home=false}}else if(mv(me?{x:p.x-.5,y:p.y-.5}:near(r,stores(S))))r.act=q?'load':'rest';continue}
  const cp=Math.round(stat(kind(r),r.l,'Carries')),pool=!m&&r.auto;
  if(pool&&!r.n){m=S.b.find(b=>b.id==r.tgt&&digs(b));if(!m){m=pickMiner(S,r,cp);r.tgt=m?m.id:0}if(!m){if(r.ch<full*.75&&live.length)r.chg=true;else if(mv(near(r,stores(S))))r.act='rest';continue}}
  if(!m&&!r.n)continue;
  if(!r.n){if(r.mode=='n'&&r.left<=0){r.from=0;r.auto=true;ev(S,'info','A hauler finished its job and went back to helping everywhere.');continue}
   if(mv(m)){if(r.pw){const k=Math.min(r.pw,OWN.Miner-(m.ch||0));m.ch=(m.ch||0)+k;r.pw-=k}const most=Math.min(cp,dst(m,'Holds')),want=!pool&&r.mode=='n'?Math.min(most,r.left):most,av=Math.floor(m.buf||0);r.act='wait';if(av>=want||av>0&&(!pool&&!r.full||m.empty)){const g=Math.min(want,av,pool?Math.max(0,space(S,m.res,r)):want);if(!g){r.tgt=0;continue}m.buf-=g;r.n=g;r.res=m.res;r.tgt=0}else if(pool&&av+(m.on?dst(m,'Digs')*.4:0)<want)r.tgt=0}}
  else if(mv(near(r,stores(S)))){const g=!m||m.res!=r.res?r.n:Math.min(r.n,Math.max(0,cap(S)-has(S,r.res)));if(g){add(S,r.res,g);r.n-=g;S.stat.hauled+=g;if(m&&r.mode=='n')r.left-=g}
   if(r.n)r.act='wait';else if(m){ // carry charge out to a miner that has no cable
    const net=netOf(S,m);if(net&&!r.pw&&wireless(S,m)){const n=bank(S);if(n)r.pw=drain(n,10)}}}}}

// ---- goals. These only ever suggest. Nothing in the game waits for one. Three are always showing.
// id, what to do, how, done, when it makes sense to bring up, what Build should open to
const cnt=(S,k)=>S.b.filter(b=>b.k==k).length;
const shopUp=S=>!!anyB(S,b=>b.k=='Workshop'),low=n=>n.toLowerCase(),many=n=>low(n)=='battery'?'batteries':low(n)+'s';
const GOALS=[
 ['stone','Dig some stone','Tap the grey rocks. You dig, carry it back and keep going by yourself.',S=>S.reveal.Stone>=12,S=>1],
 ['bench','Build a workbench','Open Build and tap Workbench. It’s made of bricks, pressed by hand.',S=>S.had.Workbench,S=>1,'Workbench'],
 ['forge','Build a sun forge','Nothing burns without air, but polished copper can bend sunlight. Dig some copper ore first.',S=>S.had['Sun forge'],S=>1,'Sun forge'],
 ['ores','Find iron, sand and coal','Rusty hills, pale flats and black seams. Tap somewhere dark to walk there and look.',S=>S.found['Iron ore']&&S.found.Sand&&S.found.Coal,S=>1],
 ['drill','Make a hand drill','Open Build, then Tools. It takes much bigger scoops.',S=>S.had['Hand drill'],S=>S.had.Workbench&&S.had['Sun forge'],'Hand drill'],
 ['solar','Make your first power','Build a solar panel. The glass comes from sand.',S=>S.had['Solar panel'],S=>S.had.Workbench&&S.had['Sun forge'],'Solar panel'],
 ['miner','Let a machine do the digging','Build a miner beside some ore, within cable reach of a solar panel.',S=>S.had.Miner,S=>S.had['Solar panel'],'Miner'],
 ['store','Save power for the night','Solar stops in the dark. A battery warehouse holds what you don’t use.',S=>S.had['Battery warehouse'],S=>S.had['Solar panel'],'Battery warehouse'],
 ['house','Make room for more','Build a warehouse. Everything you store gets more space.',S=>S.had.Warehouse,S=>S.had.Miner&&(S.t>15||Object.values(RES).some(n=>has(S,n)>=cap(S)*.9)),'Warehouse'],
 ['bay','Build a robot bay','It builds helpers, and new bodies for you. Keep it within cable reach.',S=>S.had['Robot bay'],S=>S.had['Solar panel'],'Robot bay'],
 ['hauler','Get help with the carrying','Tap the robot bay and build a hauler. It empties your miners for you.',S=>S.had.Hauler,S=>S.had['Robot bay']&&S.had.Miner],
 ['better','Improve something you built','Tap a building or a robot, then Upgrade.',S=>S.had.upgrade,S=>S.had.Miner||S.had['Robot bay']],
 ['station','Build a charging station','Robots fill up much faster here than at the robot bay.',S=>S.had['Charging station'],S=>S.had.Hauler,'Charging station'],
 ['night','Get through a night with nothing dying','More panels, or a battery warehouse, get you to morning.',S=>S.had.cleanNight,S=>S.had.Miner&&S.had.Hauler],
 ['body','Build yourself a better body','Tap the robot bay. When it’s ready, tap it again to switch.',S=>S.had.switched,S=>S.had['Robot bay']],
 ['signal','Follow the signal','Something is answering from the dark. Follow the yellow arrow, or tap Walk toward the signal.',S=>S.had.wreck,S=>S.had.heard],
 ['wreck','Decide what to do with the wreck','Tap it. Repair it and use it now, or tear it down and learn how to build your own.',S=>S.had.shop||S.had.knowShop,S=>S.had.wreck],
 ['shop','Get a workshop making parts','It needs a cable for power. Tap it and pick a part to keep in stock. If you tore the wreck down, build a new one first.',S=>S.had.shopMade,S=>S.had.shop||S.had.knowShop,'Workshop'],
 ['scout','Let something else do the exploring','Tap the robot bay and build a scout. It uncovers the map by itself.',S=>S.had.Scout,S=>S.had.Hauler&&S.t>12&&known(S,'Scout')&&seenPart(S)<.8],
 ['scrap','Bring home some scrap','There’s some lying out there, with good parts still in it. Tap it to go get it.',S=>S.had.scrap,S=>S.b.some(b=>b.k=='Scrap'&&b.seen)],
 ['sonar','Listen to the ground','Make a sonar. Open Build, then Tools. It hears what you can’t see.',S=>S.had.Sonar||S.p.sonar,S=>known(S,'Sonar'),'Sonar'],
 ['seam','Find something buried','Tap Ping. It tells you which way the echo came from. Walk that way and ping again.',S=>S.had.seam,S=>S.p.sonar],
 ['cart','Make long trips worth it','Tap the robot bay and build a cart. It follows you and carries ore home while you keep digging.',S=>S.had.Cart,S=>S.had['Robot bay']&&known(S,'Cart')],
 ['smelter','Build a smelter','It gets hotter than sunlight can, and it works at night. Keep it within cable reach.',S=>S.had.Smelter,S=>known(S,'Smelter'),'Smelter'],
 ['steel','Make steel','Tap the smelter, or open Make. It’s iron bars and coal.',S=>S.found['Steel bar'],S=>S.had.Smelter],
 ['bearing','Make bearings','Your workshop makes them from steel. Open Make, then Machine parts.',S=>S.found.Bearing,S=>S.found['Steel bar']&&shopUp(S)&&S.b.concat(S.r).some(o=>o.l>=3&&['Miner','Hauler','Cart','Scout'].includes(kind(o)))],
 ['sonar2','Improve your sonar','Open Build, then Tools. There’s ground out there that it can’t make sense of yet.',S=>S.far||S.p.sl>1,S=>S.p.sonar&&S.found['Steel bar'],'Sonar'],
 ['quartz','Find quartz','It’s purple, and a long way out. You can dig it by hand.',S=>S.found.Quartz,S=>S.far],
 ['alu','Find aluminum','Pale ground, far from home. You can dig it by hand.',S=>S.found['Aluminum ore'],S=>S.far],
 ['ice','Cut some ice','It’s too hard for your hands. Put an ice cutter beside a frozen crater. A cable or a hauler can bring it power.',S=>S.stat.ice>0,S=>S.far,'Ice cutter'],
 ['board','Make a circuit board','Your workshop makes it. Open Make, then Electrical.',S=>S.found['Circuit board'],S=>known(S,'Circuit board')&&shopUp(S)],
 ['sky','Look at the sky','Tap Sky, in the corner of the map. You could reach some of that one day.',S=>S.had.sky,S=>S.had.heard&&S.found['Steel bar']],
 ['lake','Turn an empty mine into water','Build a water maker. It only fills ground you’ve completely dug out, and it always leaves you some ice.',S=>S.stat.lake>0,S=>S.found.Ice&&known(S,'Water maker'),'Water maker'],
 ['oxygen','Make an oxygen tank','Your workshop makes it, from ice and pipe. Open Make, then Machine parts.',S=>S.found['Oxygen tank'],S=>S.found.Ice&&known(S,'Oxygen tank')&&shopUp(S)],
 ['lander','Build a lander','Open Build, then Travel. It charges itself in the sun, or faster with a cable.',S=>S.had.Lander,S=>known(S,'Lander'),'Lander'],
 ['moon','Fly to the moon','Tap the lander and pack a starter kit. There’s no copper, sand or coal up there.',S=>S.had.moon,S=>S.had.Lander],
 ['moonsun','Get power on the moon','Put down a solar panel. High ground gets light longer than the pits do.',S=>S.had.moonsun,S=>S.had.moon,'Solar panel'],
 ['ti','Dig up titanium',S=>{const m={};[1,2,3,4].forEach(l=>D.costAt('Miner',l).forEach(([a,q])=>m[a]=(m[a]||0)+q));return`It’s at the bottom of the deepest pits, and only a level 4 miner can break it. ${topL(S,'Miner')<4?'Study miners at home first. ':''}Building one and taking it to level 4 takes ${Object.entries(m).map(([a,q])=>q+' '+(q==1?low(a):many(a))).join(', ')}, so bring them all.`},S=>S.found['Titanium ore'],S=>S.had.moon],
 ['tihome','Bring titanium home','Tap the lander, load it up and ride home, or send it alone. If you stay, look at your planet from the Sky, tap the lander there and send it to pick you up.',S=>S.had.tihome,S=>S.had.moon&&S.found['Titanium ore']],
 ['tibar','Make a titanium bar','The smelter can melt it. Steel won’t take you much further than this will.',S=>S.found['Titanium bar'],S=>S.found['Titanium ore']&&S.had.Smelter],
 ['moonbody','Switch into a moon body','A robot bay builds it. It’s fast, and it can dig titanium by hand.',S=>S.p.body=='Moon body',S=>S.had.moon&&known(S,'Moon body')],
 ['pad','Put down a launch pad','Open Build, then Travel. It works on either world, but a ship needs only half the fuel to leave the moon.',S=>S.had['Launch pad'],S=>S.had.tihome&&known(S,'Launch pad'),'Launch pad'],
 ['ship','Build a spaceship','Tap the launch pad. The ship goes together one piece at a time, and it’s mostly titanium.',S=>S.had.Spaceship,S=>S.had['Launch pad']],
 ['fuel','Make rocket fuel','Build a fuel maker. It splits ice into fuel, and it’s hungry for power.',S=>S.found[FUEL],S=>S.had['Launch pad'],'Fuel maker'],
 ['shipfly','Take your ship up','Fly it between your two worlds. It carries far more than the lander.',S=>S.had.shipfly,S=>S.had.Spaceship],
 // these change with what you're doing and are never finished
 ['study',S=>`Study your ${many(studyNext(S))}`,S=>`You’ve taken one as far as you understand it. Tap it, then Study it. Your workshop needs power while you learn.`,null,S=>!!studyNext(S)],
 // only when there's nothing better to say
 ['map','See more of this planet','Tap somewhere dark to walk there. Scouts do it by themselves.',null,S=>seenPart(S)<.97,'',1],
 ['deep','Find what else is buried','There are still echoes out there. Ping, and follow them.',null,S=>S.p.sonar&&S.had.seam&&(S.deep||[]).some(d=>!d.on),'',1],
 ['lakes','Fill another empty mine','Your water maker keeps going as long as it has ice and power.',null,S=>S.stat.lake>0,'',1],
 ['dug',S=>`Dig ${step10(S.stat.dug)} ore in all`,S=>`You’re at ${S.stat.dug.toLocaleString('en-US')}. Everything your miners dig counts too.`,null,S=>1,'',1],
 ['made',S=>`Make ${step10(S.stat.made)} parts in all`,S=>`You’re at ${S.stat.made.toLocaleString('en-US')}. Bars and bricks count.`,null,S=>1,'',1],
 ['power',S=>`Make ${step10(S.stat.power)} charge in all`,S=>`You’re at ${Math.floor(S.stat.power).toLocaleString('en-US')}. More panels, better panels, or both.`,null,S=>1,'',1]];
const step10=v=>{let p=100;for(;;p*=10)for(const m of[1,2.5,5])if(v<p*m)return(p*m).toLocaleString('en-US')};
const SIGNAL={stone:'Good. Make power.',bench:'A table. Now you can make more than bricks.',forge:'The sun is enough for now.',ores:'You can see farther than you think.',drill:'Your hands were slow. The drill is not.',solar:'Power received. Thank you.',miner:'It digs while you do something else.',store:'Store more than you need.',house:'Room for what comes next.',bay:'Now make help.',hauler:'It is awake.',better:'Better. Again.',station:'Keep them running.',night:'You lasted the night.',body:'You are not finished.',signal:'There. Someone was here before you.',wreck:'Your choice. It was theirs once.',shop:'It remembers how to work.',scout:'See further.',scrap:'Nothing is wasted. Keep looking.',sonar:'Now listen to the ground.',seam:'It was waiting under there.',cart:'You can go farther now.',smelter:'Now the night works for you.',steel:'Harder than anything you started with.',bearing:'Smoother. It will last.',sonar2:'Now you hear all of it.',quartz:'New glass.',alu:'New metal.',ice:'Keep it. You will need it out there.',board:'Now you can think bigger.',sky:'You see them now. They have been waiting.',lake:'It remembers being wet.',oxygen:'You don’t breathe. Take it anyway.',lander:'It has been a long time since anything left.',moon:'You made it. I can hardly hear you.',moonsun:'Two lights in the dark now.',ti:'That is what I was hoping for.',tihome:'Carry it back.',tibar:'Look what you have become.',moonbody:'You could go farther than I ever saw.',pad:'Somewhere to leave from.',ship:'I had forgotten what they look like.',fuel:'Enough to leave. Keep enough to come back.',shipfly:'It flies. Now look further out.'};
const GO=Object.fromEntries(GOALS.map((g,i)=>[g[0],{id:g[0],t:g[1],h:g[2],done:g[3],when:g[4],b:g[5],f:g[6]||0,i}]));
const owned=S=>{const m={};for(const o of[...S.b,...S.r,...Object.values(S.away).flatMap(a=>[...a.b,...a.r])]){const n=kind(o);if(D.ITEMS[n]&&D.hasLevels(n))m[n]=Math.max(m[n]||0,o.l)}return m};
// What stands between this machine and its next level: the goal that gets you past it. Null when nothing does, or nothing can yet.
function wall(S,n,l){if(l<3||l>=9)return null;const c=D.costAt(n,l+1).map(x=>x[0]);if(c.some(a=>!STAGE.includes(a)))return null;const top=l>=topL(S,n);
 if(top&&!shopUp(S))return S.had.shop||S.had.knowShop?'shop':S.had.wreck?'wreck':S.had.heard?'signal':null;
 if(!S.had.Smelter)return'smelter';if(!S.found['Steel bar'])return'steel';
 const far=S.far||S.had.moon,look=r=>S.found[r]?null:far?{Quartz:'quartz','Aluminum ore':'alu',Ice:'ice'}[r]:S.p.sonar?'sonar2':'sonar';
 const toTi=()=>S.had.moon?'ti':S.had.Lander?'moon':known(S,'Lander')?'lander':raws('Oxygen tank').map(look).find(Boolean)||(known(S,'Oxygen tank')?'oxygen':null);
 // before studying you only have to know how its parts are made; to upgrade you need to have made them
 for(const p of c)if(!known(S,p))return p=='Titanium bar'?toTi():raws(p).map(look).find(Boolean)||null;
 for(const p of top?studyCost(S,n).map(x=>x[0]):c)if(!S.found[p]){const id={Bearing:'bearing','Circuit board':'board','Titanium bar':'tibar','Steel bar':'steel'}[p];if(!known(S,p))return p=='Titanium bar'?toTi():raws(p).map(look).find(Boolean)||null;if(id)return id}
 return top?'study':null}
const walls=S=>Object.entries(owned(S)).map(([n,l])=>[n,wall(S,n,l)]).filter(x=>x[1]);
const studyNext=S=>{const w=S.study?null:walls(S).find(x=>x[1]=='study');return w&&w[0]};
// Marks what's done and picks three. What you're stuck on comes first, then the next thing worth knowing about.
// One you've ignored for a while makes room for another, and comes back later.
const PATIENCE=12;
function refresh(S){S._gn=null;S.gl=S.gl||[];S.gp=S.gp||{};const ws=walls(S).map(x=>x[1]),fits=g=>!(g.done&&(S.gd[g.id]||g.done(S)))&&!!g.when(S);
 for(const id in GO){const g=GO[id];if(g.done&&!S.gd[id]&&g.done(S)){S.gd[id]=1;if(S.gl.some(x=>x[0]==id))ev(S,'goal',SIGNAL[id],{t:g.t})}}
 let l=S.gl.filter(([id])=>GO[id]&&fits(GO[id]));const inl=id=>l.some(x=>x[0]==id),stuck=id=>ws.includes(id);
 const real=Object.values(GO).filter(g=>!g.f&&fits(g)),wait=()=>real.filter(g=>!inl(g.id)).sort((a,b)=>stuck(b.id)-stuck(a.id)||(S.gp[a.id]||0)-(S.gp[b.id]||0)||a.i-b.i);
 const out=x=>{l=l.filter(y=>y!=x)};
 for(let n=0;n<3;n++){const w=wait()[0];if(!w||l.length<3)break;const urgent=stuck(w.id)&&l.filter(x=>stuck(x[0])).length<2;
  const x=l.find(x=>GO[x[0]].f)||l.filter(x=>!stuck(x[0])&&(urgent||S.t-x[1]>PATIENCE)).sort((a,b)=>a[1]-b[1])[0];if(!x)break;if(!GO[x[0]].f)S.gp[x[0]]=S.t;out(x);l.push([w.id,S.t])}
 while(l.length<3){const g=wait()[0]||Object.values(GO).find(g=>g.f&&!inl(g.id)&&fits(g));if(!g)break;l.push([g.id,S.t])}
 S.gl=l}
// Saves from before version 21 counted goals in one fixed order. S.goal is how far they got; it never changes now.
const OLD='stone bench forge drill solar miner bay hauler hauler night station store better bay body signal wreck shop scout scrap sonar seam cart cart smelter steel steel steel sky smelter ice quartz board board lake oxygen lander moon moonsun ti tihome tibar moonbody'.split(' ');
const oldGoals=S=>{for(let i=0;i<OLD.length;i++)if(i<S.goal||S.gd[i])S.gd[OLD[i]]=1;if(S.goal>31)S.gd.alu=1;for(const k in S.gd)if(!GO[k])delete S.gd[k]};
const say=(f,S)=>typeof f=='function'?f(S):f;
const goalsNow=S=>{if(S._gn)return S._gn;if(!S.gl||S._gt==null||S.gl.some(([id])=>!GO[id]||!GO[id].when(S)))refresh(S);S._gt=S._gt||0;const ws=walls(S);return S._gn=S.gl.map(([id])=>{const g=GO[id],w=id!='study'&&ws.find(x=>x[1]==id);return{id,b:g.b,t:say(g.t,S),h:say(g.h,S)+(w?` Your ${many(w[0])} can’t get any better without it.`:'')}})};
function step(S,dt){S.t+=dt;S._view=S.at;land(S,dt);const v=S._view,all=[S.at,...Object.keys(S.away)].sort((a,b)=>(a=='home')-(b=='home'));S._shop=0;for(const n of all){visit(S,n);world(S,dt);if(n=='home')story(S,dt)}visit(S,v);S._view=null}
// one place, one slice of time
function world(S,dt){if(here(S)&&!(S.fly&&S.fly.crew))player(S,dt);craft(S,dt);power(S,dt);machines(S,dt);if(!S._shop&&S.b.some(b=>b.k=='Workshop'&&b.ch>0&&!b.dead)){S._shop=1;studying(S,dt)}haulers(S,dt);
 const night=!isDay(S),{day,night:nl}=place0(S);if(night&&!S.wasNight){S.o0=S.stat.outages;ev(S,'night','The sun is down. Solar stops until morning.')}
 if(!night&&S.wasNight){ev(S,'day','Sunrise.');if(S.r.length&&S.b.some(b=>digs(b))&&S.stat.outages==S.o0&&!S.r.some(r=>r.dead)&&!S.b.some(b=>b.dead&&b.ran))S.had.cleanNight=1}S.wasNight=night;
 const d=Math.floor(S.t/(day+nl));if(!night&&untilFlip(S)<1.5&&S.warned!=d&&S.b.some(b=>digs(b))){S.warned=d;const o=outlook(S);ev(S,'warn',o.uses?`Sunset soon. ${S.at=='moon'?'Your moon base':'Your base'} has about ${o.lasts>99?'99+':Math.floor(o.lasts)} minutes of power. The night lasts ${nl}.`:'Sunset soon. Solar stops until morning.')}
 S._f=(S._f||0)+dt;if(S._f>1){S._f=0;for(const b of S.b)if((b.k=='Wreck'||b.k=='Scrap')&&!b.seen&&S.see[b.y*W+b.x]){b.seen=1;if(b.k=='Wreck')S.had.wreck=1;ev(S,'find',b.k=='Wreck'?'A machine, half buried. Someone else built this. Tap it.':'Scrap spotted. Tap it on the map to bring it home.')}for(const k in S.wear)if((S.wear[k]-=.35)<=0)delete S.wear[k]}}
// goals, and the story moments that find you. Always runs with your first planet loaded, and its news isn't tied to a place.
// The signal comes when you need what's out there: something is as good as you can make it, or your base runs itself, or it's been a while.
const ENDS=43; // what S.done says after the moon chapter. Raise it with the next one.
function story(S,dt){const v=S._view;S._view=null;S._gt=(S._gt==null?1:S._gt)+dt;
 if(S._gt>.02){S._gt=0;if(!S.had.l3&&Object.values(owned(S)).some(l=>l>=3))S.had.l3=1;
  if(!S.had.heard&&(S.had.wreck||S.had.l3||S.goal>=15||S.had.switched&&S.had.cleanNight&&S.had['Battery warehouse']||S.t>=40)){S.had.heard=1;if(!S.had.wreck){if(!S.b.some(b=>b.k=='Wreck'))sites(S);ev(S,'goal','The signal again, but closer. It’s coming from this planet.')}}
  if((S.p.sl>1||S.goal>=29)&&!S.far){farOre(S);ev(S,'goal','You can hear it now. The pale crust, the purple ridges, the frozen craters. None of it was just ground.')}
  refresh(S);if(S.done!==ENDS&&S.had.tihome&&S.gd.moonbody){S.done=ENDS;ev(S,'end')}}
 if(Math.floor(S.t/YEAR)>S.reports.length){S.reports.push({y:S.reports.length+1,...S.year});S.year={dug:0,power:0,found:0,outages:0};ev(S,'year')}S._view=v}
// advance real minutes in small slices so fast-forward and slow phones behave the same
function run(S,dt){while(dt>1e-9){const d=Math.min(dt,1/600);step(S,d);dt-=d}}

// ---- saving. Never change what an old save means: raise SAVE_V and convert here.
const pack=S=>JSON.stringify(S,(k,v)=>k[0]=='_'?undefined:v);
function unpack(txt){const S=typeof txt=='string'?JSON.parse(txt):JSON.parse(JSON.stringify(txt));if(!S||!S.T||!S.p||!Array.isArray(S.b))throw Error('not a save');const base=newGame(S.seed||1);for(const k in base)if(!(k in S)&&k[0]!='_')S[k]=base[k];for(const k of ['p','stat','year'])for(const q in base[k])if(!(q in S[k]))S[k][q]=base[k][q];for(const r of S.r)if(!r.s&&r.auto==null){r.auto=true;if(r.mode!='n')r.from=0}for(const n in S.away)for(const r of S.away[n].r)if(!r.s&&r.auto==null)r.auto=true;for(const p of[S,...Object.values(S.away)])for(const d of p.deep||[])if(d.on&&!d.on.length)delete d.on;oldGoals(S);S.v=Math.max(S.v||1,SAVE_V);return S}
const G={crafts,cantTake,canBody,noReturn,trim,fillOre,STARTER,packList,packNeeds,packSize,packShort,setPack,topUp,packOne,packStarter,packOrder,fillSpares,spareOf,aboard,FUEL,FUELS,SHIP,planPiece,fitPiece,madeOf,backOf,spareIce,lake,fuelFor,isShip,SHED,fits,inside,shedOf,cantStow,stow,putBack,better,swap,spent,packUp,CELL,FILLS,EMPTY,empties,charged,held,canPour,pour,fillAt,W,C,R,YEAR,topL,canStudy,startStudy,planStudy,studyShop,STUDY,STUDYMIN,studyCost,PLACES,rad,here,visit,anyB,high,sunOn,launch,kit,holdL,newMoon,HARD,RES,PARTS,BUILD,TOOLS,BAY,STAGE,OWN,HUB,GOALS,GO,ENDS,SIGNAL,goalsNow,wall,SONAR2,planSonar,betterSonar,sees,I,D,newGame,run,step,sun,isDay,untilFlip,cap,has,known,virt,missing,order,canMake,short,make,unmake,plan,unplan,planReady,planCost,canPay,nets,netOf,stored,room,reachOf,slots,holds,uses,baySpeed,burn,outlook,at,canPlace,canMove,move,kind,hauling,planFix,REPAIR,seenPart,roomFor,digs,dst,hole,ICE,farOre,ping,seams,TOOLKEY,oreNear,mostNear,place,upgrade,takeDown,tool,startBay,switchBody,carry,maxCh,sum,wearAt,stat,dist,stores,near,pack,unpack,cnt,look};
if(typeof module!='undefined')module.exports=G;else root.G=G;
})(this);
