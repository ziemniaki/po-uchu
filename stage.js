"use strict";
const $=id=>document.getElementById(id);
const {SR,DURATION,bank,score,mix}=PoUchu;
const leaders=["Sebastian Dembski","Jan Skorupa","Robert Gogol","Wojtech Malina"];
let ac,waves,session=null,starting=false,lock=null,confirmStop=false;
let lastSeed=null,lastTime=0,runNumber=0,offlineOK=false;
const drawSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
$("seed").value=drawSeed();
try {
  const saved=localStorage.getItem("po-uchu-fixed-seed");
  if(saved!==null && /^\d{1,10}$/.test(saved) && Number(saved)<=4294967295){
    $("seed").value=saved;$("repeat").checked=true;
  }
}catch{}
function remember(){
  try{
    if($("repeat").checked)localStorage.setItem("po-uchu-fixed-seed",$("seed").value.trim());
    else localStorage.removeItem("po-uchu-fixed-seed");
  }catch{}
}
$("repeat").onchange=remember;$("seed").onchange=remember;
const fmt=t=>String(Math.floor(t/60)).padStart(2,"0")+":"+String(Math.floor(t%60)).padStart(2,"0");
const say=s=>{$("status").textContent=s};
const materials=["Ciśnienie basu","Styki i wyładowania","Rój i skanowanie","Mantra i perkusja"];
async function bankReady(){
  if(waves)return;
  const response=await fetch("./mantra.wav?v=4");
  if(!response.ok)throw Error("voice download");
  waves=bank(new Uint8Array(await response.arrayBuffer()));
}
try{
  const hz=Number(localStorage.getItem("po-uchu-bass-hz-d"));
  if(hz>=25 && hz<=100)$("bassHz").value=hz;
  const m=localStorage.getItem("po-uchu-bass-mode-d");
  if(m==="pedal" || m==="noise")$("bassMode").value=m;
}catch{}
function tune(){
  $("bassHz").disabled=$("bassMode").value!=="pedal" || !!session || starting;
  try{
    localStorage.setItem("po-uchu-bass-mode-d",$("bassMode").value);
    if($("bassHz").validity.valid)localStorage.setItem("po-uchu-bass-hz-d",$("bassHz").value);
  }catch{}
}
$("bassMode").onchange=tune;$("bassHz").onchange=tune;tune();
function clock(t){
  t=Math.min(480,Math.max(0,t)); lastTime=t;
  $("material").textContent=materials[Math.min(3,Math.floor(t/120))];
  $("clock").textContent=fmt(t);
  $("leader").textContent=t===480?"Koniec":leaders[Math.min(3,Math.floor(t/120))];
  [...$("timeline").children].forEach((el,i)=>el.style.setProperty("--done",Math.max(0,Math.min(100,(t-i*120)/1.2))+"%"));
}
function controls(){
  const busy=!!session || starting, paused=!!session && ac.state!=="running";
  for(const id of ["test","prepare","finale","contacts","swarm","seed","repeat","bassMode"]) $(id).disabled=busy;
  $("bassHz").disabled=busy || $("bassMode").value!=="pedal";
  $("play").disabled=busy && !paused;
  $("playtext").textContent=paused?"Wznów dźwięk":session?(session.test?"Trwa próba stereo":"Trwa wykonanie"):starting?"Przygotowanie…":"Graj 8:00";
  $("playsym").textContent=busy && !paused?"●":"▶";
  $("stop").hidden=!session;
  $("stop").textContent=confirmStop?"Potwierdź zatrzymanie":"Zatrzymaj";
  $("cancel").hidden=!confirmStop;
  document.body.classList.toggle("active",busy);
}
async function wake(s){
  if(!navigator.wakeLock || document.hidden || !s || s!==session || lock) return;
  try {
    const l=await navigator.wakeLock.request("screen");
    if(s!==session){await l.release();return}
    lock=l; l.addEventListener("release",()=>{if(lock===l)lock=null});
  }catch{}
}
function end(natural=false){
  const s=session;
  if(!s)return;
  session=null; confirmStop=false;clearInterval(s.timer);
  const now=ac.currentTime;
  s.gain.gain.cancelScheduledValues(now);
  s.gain.gain.setValueAtTime(s.gain.gain.value,now);
  s.gain.gain.setTargetAtTime(0,now,.006);
  for(const node of s.nodes){try{node.stop(now+.035)}catch{}}
  setTimeout(()=>s.gain.disconnect(),70);
  if(lock){lock.release().catch(()=>{});lock=null}
  $("who").textContent="Prowadzi";$("mode").textContent="Czas wykonania";
  clock(natural&&!s.test?480:0);
  say(natural?(s.test?"Próba stereo zakończona.":"Koniec wykonania · 08:00."):"Zatrzymano. Można rozpocząć ponownie.");
  controls();figure(lastTime,0);
}
function enqueue(s,channels,when,skip=0){
  const buf=ac.createBuffer(2,channels[0].length,SR);
  channels.forEach((v,i)=>buf.copyToChannel(v,i));
  const n=ac.createBufferSource(); n.buffer=buf;n.connect(s.gain);
  s.nodes.add(n);n.onended=()=>{s.nodes.delete(n);n.disconnect()};
  n.start(when,skip);
}
function tick(s){
  if(session!==s || ac.state!=="running")return;
  const elapsed=s.from+ac.currentTime-s.origin;
  const limit=s.test?4.5:480;
  if(elapsed>=limit){end(true);return}
  while(!s.test && s.next<limit && s.next<elapsed+14){
    const from=s.next, span=Math.min(4,limit-from);
    s.next+=span;
    if(from+span<=elapsed)continue;
    const ch=mix(waves,s.events,from,span);
    const when=s.origin+from-s.from, skip=Math.max(0,ac.currentTime-when);
    if(skip<span)enqueue(s,ch,Math.max(ac.currentTime,when),skip);
  }
  if(s.test) {
    const side=elapsed<1.35?"Lewy":elapsed<2.8?"Prawy":"Środek";
    $("leader").textContent=side;
    $("clock").textContent=fmt(Math.max(0,elapsed));
  } else {
    clock(elapsed);
    if(elapsed>=14 && !s.firstSound){
      s.firstSound=true;say("Wykonanie · wariant "+s.seed+".");
    }
  }
  figure(Math.max(0,elapsed),s.test?1:s.seed);
}
async function begin(from=0,test=false){
  if(session || starting)return;
  const field=$("seed"),value=field.value.trim();
  if(!test && (!/^\d{1,10}$/.test(value) || Number(value)>4294967295)){
    $("rehearsal").open=true;say("Wpisz numer wariantu od 0 do 4294967295.");field.focus();return;
  }
  const hz=$("bassMode").value==="pedal"?Number($("bassHz").value):0;
  if(!test && $("bassMode").value==="pedal" && !(hz>=25 && hz<=100)){
    $("rehearsal").open=true;say("Podaj częstotliwość basu od 25 do 100 Hz.");$("bassHz").focus();return;
  }
  starting=true;controls();
  try{
    if(!ac){
      ac=new (window.AudioContext||window.webkitAudioContext)();
      ac.onstatechange=()=>{
        controls();
        if(session && ac.state!=="running")say("Dźwięk wstrzymany przez telefon. Dotknij „Wznów dźwięk”.");
      };
    }
    await ac.resume();if(!test)await bankReady();
    let seed=Number(value)>>>0;
    if(!test && runNumber && !$("repeat").checked && seed===lastSeed)seed=drawSeed();
    if(!test){field.value=seed;lastSeed=seed;runNumber++;remember()}
    const s={from,firstSound:from>0,next:from,test,seed,events:test?[]:score(seed,hz,waves.mantra.length/SR),nodes:new Set(),gain:ac.createGain()};
    s.gain.connect(ac.destination);s.origin=ac.currentTime+.12;session=s;
    if(test){
      const dur=4.5, channels=[new Float32Array(SR*dur),new Float32Array(SR*dur)];
      for(let j=0;j<3;j++){
        for(let i=0;i<SR*.68;i++){
          const t=i/SR;
          const val=.20*Math.sin(2*Math.PI*330*t)*Math.min(1,t/.028,(.68-t)/.10);
          const k=Math.round(SR*(.15+j*1.45))+i;
          if(j!==1)channels[0][k]=val*(j===2?.707:1);
          if(j!==0)channels[1][k]=val*(j===2?.707:1);
        }
      }
      enqueue(s,channels,s.origin);
      $("who").textContent="Kanał";$("mode").textContent="Próba stereo";say("Kolejność sygnałów · lewy, prawy, środek.");
    } else {
      $("mode").textContent=from?"Odsłuch części":"Czas wykonania";
      $("rehearsal").open=false;clock(from);
      say(from?materials[from/120]+" · od "+fmt(from)+".":"Wykonanie rozpoczęte. Pierwsze 14 sekund należy do Sebastiana.");
    }
    tick(s);s.timer=setInterval(()=>tick(s),160);wake(s);
  }catch(err){
    if(session)end();
    say("Nie udało się wczytać dźwięku. Przy dostępie do sieci otwórz stronę w Safari lub Chrome i wybierz „Przygotuj offline”.");
    console.error(err);
  }finally{starting=false;controls()}
}
$("play").onclick=async()=>{
  if(session){try{await ac.resume();wake(session);say("Wznowiono dźwięk.");controls()}catch{say("Wciąż brak dostępu do dźwięku.")}}
  else begin();
};
$("test").onclick=()=>begin(0,true);
$("contacts").onclick=()=>begin(120);$("swarm").onclick=()=>begin(240);$("finale").onclick=()=>begin(360);
$("stop").onclick=()=>{if(confirmStop || session?.test)end();else{confirmStop=true;controls()}};
$("cancel").onclick=()=>{confirmStop=false;controls()};
document.addEventListener("visibilitychange",()=>{if(!document.hidden){wake(session);if(session)tick(session)}});

// A line engraving of the two attacks opening into a resonant body.
const canvas=$("scope"), pen=canvas.getContext("2d");
function figure(time,seed){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const d=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  pen.setTransform(d,0,0,d,0,0);pen.clearRect(0,0,w,h);
  pen.lineWidth=.55;pen.strokeStyle="#2e443b";pen.beginPath();
  for(let x=14;x<w;x+=24){pen.moveTo(x,0);pen.lineTo(x,h)}
  for(let y=10;y<h;y+=24){pen.moveTo(0,y);pen.lineTo(w,y)}pen.stroke();
  const phase=time*.42+(seed%83)*.04;
  const section=Math.min(3,Math.floor(time/120));
  for(let j=0;j<23;j++){
    const v=j/22-.5;pen.beginPath();
    for(let i=0;i<=220;i++){
      const x=i/220;
      let excursion;
      if(section===0)excursion=.22*Math.sin(7*x+v*5+phase*.06)+.12*Math.sin(17*x+v*2);
      else if(section===1)excursion=.36*Math.pow(Math.max(0,Math.cos(30*x+v*.45)),19)*Math.sin(150*x+v*9);
      else if(section===2)excursion=.36*Math.sin(29*x+v*5+phase*.22)*Math.cos(6*x+v*4)+.04*Math.sin(145*x+phase);
      else{
        const double=Math.exp(-((x-.13)**2)/.00012)+.77*Math.exp(-((x-.215)**2)/.00022);
        const body=Math.exp(-((x-.62)**2)/.041);
        const wave=.62*Math.sin(29*x+v*5+phase*.18)+.30*Math.sin(62*x-v*6+phase*.4)+.09*Math.sin(133*x+v*9);
        excursion=.38*wave*body+.39*double*Math.sin(v*4+10*x);
      }
      const y=h*(.52+.22*v+excursion);
      if(!i)pen.moveTo(0,y);else pen.lineTo(x*w,y);
    }
    pen.strokeStyle=j%7===0?"rgba(243,193,142,.76)":"rgba(167,226,190,.50)";
    pen.lineWidth=j%7===0?1.05:.65;pen.stroke();
  }
}
window.addEventListener("resize",()=>figure(lastTime,session?.seed||0));
figure(0,0);

const cacheName="po-uchu-stage-v4", files=["koncert.html","stage.css?v=4","music.js?v=4","stage.js?v=4","mantra.wav?v=4"];
async function checkOffline(){
  if(!("caches" in window) || !navigator.serviceWorker?.controller)return false;
  const worker=navigator.serviceWorker.controller, channel=new MessageChannel();
  const version=await new Promise(resolve=>{
    const timeout=setTimeout(()=>{channel.port1.close();resolve(null)},700);
    channel.port1.onmessage=e=>{clearTimeout(timeout);channel.port1.close();resolve(e.data)};
    worker.postMessage("edition",[channel.port2]);
  });
  if(version!==cacheName)return false;
  const cache=await caches.open(cacheName);
  return (await Promise.all(files.map(f=>cache.match(new URL(f,document.baseURI))))).every(Boolean);
}
function offlineState(ok){
  offlineOK=ok;$("badge").textContent=ok?"● Gotowe offline · III (D)":"Edycja III (D)";
  $("badge").classList.toggle("ready",ok);
}
$("prepare").onclick=async()=>{
  $("prepare").disabled=true;
  try{
    if(!navigator.serviceWorker)throw Error("unsupported");
    say("Zapisuję instrument i polski głos na tym urządzeniu…");
    if(!await checkOffline()){
      const reg=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
      if(!reg.installing)await reg.update();
      const until=Date.now()+22000;
      while(!await checkOffline()){
        if(Date.now()>until)throw Error("incomplete concert cache");
        await new Promise(resolve=>setTimeout(resolve,150));
      }
    }
    offlineState(true);say("Gotowe offline · III (D). W trybie samolotowym otwórz stronę ponownie i sprawdź odsłuch mantry.");
  }catch{
    offlineState(false);say("Nie udało się potwierdzić zapisu. Otwórz link w Safari lub Chrome przy dostępie do sieci i ponów.");
  }finally{$("prepare").disabled=!!session||starting}
};
checkOffline().then(ok=>{offlineState(ok);if(ok&&!session)say("Instrument i głos zapisane na tym urządzeniu.")}).catch(()=>{});
