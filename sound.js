// Worldheart sound. There is no air, so everything is a muffled thud you feel through your body.
// The base makes the music: each running machine adds a layer, and a blackout takes the layers away.
const Snd=(()=>{let ac,mus,sfx,next=0,beat=0;const on={music:true,sfx:true};
 const start=()=>{if(ac){if(ac.state=='suspended')ac.resume().catch(()=>{});return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch{return}
  const low=ac.createBiquadFilter();low.type='lowpass';low.frequency.value=900;low.connect(ac.destination);mus=ac.createGain();mus.gain.value=on.music?.5:0;mus.connect(low);sfx=ac.createGain();sfx.gain.value=on.sfx?.7:0;const l2=ac.createBiquadFilter();l2.type='lowpass';l2.frequency.value=1500;sfx.connect(l2);l2.connect(ac.destination);next=ac.currentTime+.1};
 const note=(out,f,t,len,vol,type='sine',slide)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+Math.min(.04,len*.2));g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(out);o.start(t);o.stop(t+len+.05)};
 const set=(k,v)=>{on[k]=v;const g=k=='music'?mus:sfx;if(g)g.gain.setTargetAtTime(v?(k=='music'?.5:.7):0,ac.currentTime,.1)};
 const P=[0,3,5,7,10],hz=n=>55*2**(n/12);
 // L = what is running right now: {day,solar,miners,forge,bench,haulers,bank,bay}
 const tick=L=>{if(!ac||ac.state!='running'||!on.music){next=0;return}if(next<ac.currentTime)next=ac.currentTime+.05;
  while(next<ac.currentTime+.35){const b=beat%16,bar=beat>>4,root=[0,-4,3,-2][bar&3],t=next;
   if(b==0)note(mus,hz(12+root),t,6.4,.07);
   if(L.solar&&b%8==0)[0,7,12].forEach((n,i)=>note(mus,hz(24+root+n),t+i*.05,3.4,.035,'triangle'));
   for(let i=0;i<Math.min(3,L.miners);i++)if((b+i*3)%4==0)note(mus,90-i*12,t,.22,.22,'sine',42);
   if(L.bench&&b%4==2)note(mus,hz(48+root),t,.09,.05,'square');
   if(L.forge&&b%8==4)note(mus,hz(36+root+7),t,1.4,.05,'triangle');
   if(L.haulers&&(b==3||b==6||b==11||L.haulers>1&&b==14))note(mus,hz(36+root+P[(beat*7+b)%5]),t,.3,.07,'triangle');
   if(L.bank&&b%16==8)note(mus,hz(root),t,3,.12);
   if(L.bay&&b%2==1)note(mus,hz(60+root),t,.05,.025,'square');
   next+=.21;beat++}};
 const FX={scoop:t=>note(sfx,130,t,.1,.25,'triangle',60),drop:t=>{note(sfx,90,t,.14,.3,'sine',50);note(sfx,70,t+.08,.14,.25,'sine',45)},made:t=>note(sfx,420,t,.06,.06,'square'),built:t=>[0,4,7].forEach((n,i)=>note(sfx,hz(36+n),t+i*.09,.35,.16,'triangle')),goal:t=>[0,7,12,16].forEach((n,i)=>note(sfx,hz(36+n),t+i*.12,.6,.16,'triangle')),dead:t=>note(sfx,220,t,.9,.25,'sawtooth',40),warn:t=>[0,.25].forEach(d=>note(sfx,330,t+d,.16,.16,'square')),night:t=>note(sfx,160,t,1.8,.2,'sine',55),day:t=>note(sfx,80,t,1.8,.2,'sine',220),sleep:t=>note(sfx,300,t,1.6,.25,'sine',30),wake:t=>note(sfx,60,t,1.2,.25,'sine',420),find:t=>[0,5,12].forEach((n,i)=>note(sfx,hz(48+n),t+i*.08,.3,.1)),tap:t=>note(sfx,260,t,.04,.08),launch:t=>{note(sfx,45,t,2.6,.4,'sawtooth',130);note(sfx,60,t+.2,2.2,.25,'sine',30)},land:t=>{note(sfx,110,t,1.1,.3,'sine',38);note(sfx,60,t+.9,.3,.4,'sine',35)},ping:t=>{note(sfx,880,t,1.1,.18,'sine',760);note(sfx,880,t+.55,.9,.07,'sine',760)}};
 FX.end=FX.switch=FX.year=t=>[0,7,12,16,19,24].forEach((n,i)=>note(sfx,hz(24+n),t+i*.2,1.8,.14,'triangle'));
 return{start,set,tick,on,play:k=>{if(ac&&ac.state=='running'&&on.sfx&&FX[k])FX[k](ac.currentTime+.01)},hush:()=>ac&&ac.suspend().catch(()=>{}),}})();
