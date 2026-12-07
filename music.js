/* Po uchu II: pressure / contacts / compound wings / speech and breakage. */
(function(root){
  "use strict";
  const SR=44100,DURATION=480,TAU=2*Math.PI;
  const {sin,cos,exp,tanh,abs,pow}=Math;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  function random(seed){
    return ()=>{
      seed=(seed+0x6d2b79f5)>>>0;
      let n=Math.imul(seed^seed>>>15,seed|1);
      n^=n+Math.imul(n^n>>>7,n|61);
      return ((n^n>>>14)>>>0)/4294967296;
    };
  }
  function band(hz,q=1){
    const w=TAU*hz/SR,a=sin(w)/(2*q),b=a/(1+a),a1=2*cos(w)/(1+a),a2=(a-1)/(1+a);
    let z1=0,z2=0,x1=0,x2=0;
    return x=>{const y=b*(x-x2)+a1*z1+a2*z2;x2=x1;x1=x;z2=z1;z1=y;return y};
  }
  // Mono PCM WAV carried with the score. Linear upsampling gives the same
  // attack and clip length at every device's hardware sample rate.
  function readVoice(bytes){
    const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const id=p=>String.fromCharCode(...bytes.subarray(p,p+4));
    let rate=0;
    for(let p=12;p+8<=v.byteLength;){
      const size=v.getUint32(p+4,true),at=p+8;
      if(id(p)==="fmt "){
        if(v.getUint16(at,true)!==1 || v.getUint16(at+2,true)!==1 || v.getUint16(at+14,true)!==16)throw Error("voice PCM format");
        rate=v.getUint32(at+4,true);
      }
      if(id(p)==="data" && rate){
        if(at+size>v.byteLength || size<rate)throw Error("incomplete voice");
        const count=size>>1,out=new Float32Array(Math.round(count*SR/rate));
        for(let i=0;i<out.length;i++){
          const pos=i*rate/SR,j=Math.min(count-1,Math.floor(pos)),f=pos-j;
          const x=v.getInt16(at+j*2,true),y=v.getInt16(at+2*Math.min(j+1,count-1),true);
          out[i]=(x+(y-x)*f)/32768;
        }
        return out;
      }
      p=at+size+(size%2);
    }
    throw Error("missing mantra");
  }
  function bank(voiceBytes){
    const waves={mantra:readVoice(voiceBytes)},r=random(178123);
    const noise=()=>2*r()-1;
    function make(name,seconds,gen){
      const out=new Float32Array(Math.ceil(seconds*SR));
      let peak=.0001;
      for(let i=0;i<out.length;i++){
        const t=i/SR;
        out[i]=gen(t,i)*Math.min(1,t/.00013,(seconds-t)/Math.min(.014,seconds*.1));
        peak=Math.max(peak,abs(out[i]));
      }
      for(let i=0;i<out.length;i++)out[i]/=peak;
      waves[name]=out;
    }

    // Friction below the ensemble, with broad noise bands and beating envelopes.
    const low1=band(44,.78),low2=band(51,.83),low3=band(73,.78),low4=band(60,.72);
    make("pressure",15,t=>{
      const x=noise(),y=low2(low1(x))+.52*low4(low3(x));
      return y*(.52+.22*sin(t*1.41+.7*sin(.73*t))+.17*cos(2.12*t));
    });
    make("pedal",13,t=>{
      const ph=TAU*55*t;
      return (sin(ph)+(.13+.09*sin(t*.71))*sin(2*ph+.08*sin(t*2))+.04*cos(3*ph))*(.65+.17*sin(t*.93));
    });

    // Contacts: bipolar charge discharge, unstable sample-and-hold, tearing film.
    const brush1=band(2650,.85),brush2=band(6500,.95);
    let previous=0,held=0;
    make("spark",.032,(t,i)=>{
      const x=noise(),dx=x-previous;previous=x;
      return dx*(exp(-t*1350)+.58*exp(-abs(t-.0023)*1900))+.20*brush2(x)*exp(-t*260);
    });
    make("relay",.105,(t,i)=>{
      if(i%13===0)held=noise();
      const f=brush1(held);
      return f*(exp(-t*150)+.48*exp(-abs(t-.013)*420)+.29*exp(-abs(t-.032)*620));
    });
    make("foil",.48,t=>{
      const x=noise(),g=.25+.75*pow(sin(72*t+16*t*t),8);
      return (.55*brush1(x)+brush2(x))*(1-exp(-100*t))*exp(-9*t)*g;
    });
    const dustFilter=band(3900,.7);
    let dust=0;
    make("oxide",.75,t=>{
      const x=noise();dust*=.84;if(r()<.002+.016*t)dust=noise();
      return dustFilter(dust+.055*x)*(.25+.75*sin(Math.PI*t/.75)**2);
    });

    // The buzz and the scanner share one excitation. A pair of asymmetric
    // impulses models the strokes; a short chirp is triggered by each cycle.
    for(let morph=0;morph<5;morph++){
      let phase=0,age=0,chirp=0,jitter=0,air=0;
      const shell=band(1500+morph*190,1.08),edge=band(2900,1.4);
      make("wing"+morph,3.8,(t)=>{
        const m=morph/4,pass=t/3.8;
        jitter+=.00095*(noise()-jitter);
        const speed=(162+20*morph+18*sin(2.35*t)+8*sin(10.4*t)+110*jitter)*(1.12-.25*pass);
        phase+=speed*(1-.960*m*m)/SR;
        if(phase>=1){phase-=1;age=0;chirp=0}
        age+=1/SR;
        const w=TAU*phase;
        const flap=exp(-19*(1-cos(w)))-.74*exp(-31*(1-cos(w-2.32)));
        const ring=(shell(flap)+.48*edge(flap))*(.72+.28*sin(25*t+sin(7*t)));
        const hz=370+3100*exp(-age/(.001+.019*m))+250*sin(2*t);
        chirp+=TAU*hz/SR;
        air+=.11*(noise()-air);
        const scan=sin(chirp+1.6*sin(chirp*.53)*exp(-age*48))*exp(-age/(.004+.028*m));
        return ((1-m)*(.52*flap+1.8*ring+.095*air)+m*.82*scan)*
          (.15+.85*exp(-((pass-.49)**2)/.075))*(1+.07*sin(33*t));
      });
    }
    make("beam",.62,t=>{
      const ph=TAU*(390*t+255*(1-exp(-14*t)));
      return tanh(1.7*sin(ph+2.7*sin(ph*.31)*exp(-13*t)))*exp(-10*t);
    });
    // The struck membrane splits into a distorted kick and an unstable noise snare.
    const shell=band(390,.83),skin=band(1800,.75),metal=band(5900,1.2);
    let last=0;
    make("piston",.52,t=>{
      const p=TAU*(48*t+5.9*(1-exp(-35*t))+1.33*(1-exp(-120*t)));
      return (tanh((3.1+2*exp(-12*t))*(sin(p)+.42*sin(2.014*p)*exp(-9*t)))+
        .21*metal(noise())*exp(-140*t))*exp(-8.8*t);
    });
    make("fracture",.34,t=>{
      const x=noise(),dy=x-last;last=x;
      return tanh(2*(shell(x)*1.6+skin(x)+.19*dy))*(exp(-20*t)+.64*exp(-abs(t-.027)*77));
    });
    make("shear",.30,t=>{
      const x=metal(noise());
      return tanh(2.1*x)*exp(-22*t)*(.32+.68*(sin(245*t+450*t*t)>-.3));
    });
    return waves;
  }

  function score(seed,rootHz=0){
    const r=random(seed),range=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)];
    const events=[];
    function hit(t,voice,amp,rate=1,pan=0,dur=20,opts={}){
      if(t<0 || t>=480 || dur<=0)return;
      events.push({t,voice,amp,rate,pan,dur,offset:0,reverse:false,attack:.0004,release:.012,...opts});
    }
    // I. Long central pressure swells. Only the optional pedal follows a pitch.
    for(let t=14;t<117;){
      const len=Math.min(range(8,15),119.6-t);
      hit(t,"pressure",rootHz?.29:.56,range(.86,1.09),0,len,{attack:range(1.5,2.8),release:2.4});
      if(rootHz)hit(t,"pedal",.32,clamp(rootHz,25,100)/55,0,len,{attack:1.75,release:2.2});
      t+=len+range(.45,3.5);
    }

    // II. Three clocks inside one packet. The outer empty space belongs to Jan.
    // Accent spacing is inherited across packets; only one gap rotates at a time.
    let gaps=[3,2,5,3], unit=range(.056,.073);
    for(let t=120.35,p=0;t<237;p++){
      if(p%3===2)gaps.push(gaps.shift());
      const length=pick([3,4,5,6]), side=p%2?1:-1;
      let step=0;
      for(let j=0;j<length;j++){
        const at=t+step*unit, gap=gaps[j%4]*unit;
        hit(at,j%3?"spark":"relay",j===0?.52:range(.20,.42),range(.81,1.27),side*(.26+.1*j));
        if((j+p)%3===1){
          const n=pick([3,5,7]);
          for(let k=1;k<n;k++)hit(at+gap*k/n,"spark",.23*(1-k/(n+1)),1.15+.12*k,-side*.65,.009);
        }
        if((j+p)%4===2)hit(at+.011,"foil",.27,range(.66,1.34),-side*.72,gap*.88,{reverse:p%3===1,attack:.006});
        step+=gaps[j%4];
      }
      if(p%3===0)hit(t+step*unit+.09,"oxide",.34,range(.78,1.38),-.5*side,.6,{panEnd:.5*side});
      if(p%4===3)unit=range(.048,.084);
      t+=step*unit+range(.9,3.9)+(p%5===3?2.45:0);
    }

    // III. Multiple fly-bys approach at different speeds, then lock into the scanner.
    for(let t=240.65,p=0;t<356;p++){
      const progress=(t-240)/120,morph=Math.min(4,Math.floor(progress*5));
      const size=progress<.22?pick([1,1,2]):pick([2,3,4]);
      const dir=p%2?-1:1;
      for(let j=0;j<size;j++){
        const at=t+j*range(.19,.62), speed=range(.76,1.29);
        hit(at,"wing"+morph,.48/Math.sqrt(size),speed,dir*range(-.94,-.48),
          Math.min(359.4-at,3.8/speed),{panEnd:dir*range(.4,.96),reverse:j===2&&morph>1,attack:.14,release:.22});
      }
      if(morph>=2){
        const at=t+range(.28,1.7), d=range(.055,.105);
        for(let j=0;j<2+morph;j++)hit(at+j*d,"wing"+morph,.28*pow(.76,j),.78+.18*j,
          dir*(j%2?.65:-.65),d*.81,{offset:.86,reverse:j%2===1,attack:.003,release:.007});
      }
      if(morph>=3)hit(t+.26,"beam",.34,range(.64,1.23),-.7*dir,.53,{panEnd:.88*dir,reverse:p%3===0});
      t+=range(2.8,5.6)+(p%4===2?1.85:0);
    }

    // IV. 192 BPM backbone. Modules use unequal subdivisions against the backbeat.
    // The phrase remains a dry, uncut foreground object in every seed.
    const step=60/192/4;
    function drums(start,end,chapter){
      let bar=0,t=start;
      while(t<end){
        const span=bar%8===7?pick([12,14,18]):16;
        const patterns=[[0,6,10,13],[0,3,8,11],[0,7,10,14],[0,5,8,15]];
        const kicks=patterns[(bar+chapter)%patterns.length];
        for(let i=0;i<span;i++){
          const at=t+i*step;
          if(at>=end || (bar%6===5 && i>=11) || (bar%9===6 && i<6))continue;
          const cap=(n)=>Math.min(n,end-at);
          const isKick=chapter===2?(i===0||i===10):kicks.includes(i);
          if(isKick){
            hit(at,"piston",i===0?.96:.74,range(.83,1.17),0,cap(step*pick([2.4,3.8,5])));
            if(chapter===3&&i!==0)hit(at+.012,"beam",.23,1.35,-.65,step*.82,{reverse:true});
          }
          if(i===4 || i===12 || (chapter===3 && i===9)){
            hit(at,"fracture",i===9?.42:.72,range(.82,1.21),range(-.16,.16),cap(.27));
            hit(at+.007,"relay",.32,1.3,bar%2?.6:-.6,.052);
          }
          if((i*5+bar)%13<4 || (chapter===3 && i%4===3)){
            const side=(i+bar)%2?1:-1;
            hit(at+(i%2?.009:0),"shear",range(.21,.41),range(.65,1.6),side*.72,cap(step*1.08));
          }
          if((i===14 && bar%3===1)||(chapter===3 && i===6 && bar%3===0)){
            const n=pick([3,5,7,9]),w=step*1.7;
            for(let k=0;k<n;k++){
              const u=k/n;
              hit(at+u*w,"fracture",.22+.26*u,.6+1.4*u,1.46*u-.73,w/n*.82,{offset:.016});
            }
          }
        }
        if(bar%4===2 && chapter!==2){
          const n=chapter===3?13:7, spacing=step*(chapter===3?.6:.89);
          for(let j=0;j<n;j++)
            hit(t+j*spacing,"wing4",.24+.09*j/n,.89+1.2*j/n,-.8+1.6*j/n,
              spacing*.9,{offset:.44,reverse:j%2===0,attack:.0015});
        }
        if(bar%4===1 && chapter===2)
          hit(t+step*6,"oxide",.55,.61,-.87,.79,{panEnd:.87,reverse:true,attack:.08});
        bar++;t+=step*span;
      }
    }
    drums(362.75,404.98,1);
    drums(407,427.5,2);
    drums(427.5,474.7,3);
    const slots=[...Array.from({length:9},(_,i)=>360.18+i*5),
      ...Array.from({length:15},(_,i)=>407.05+i*4.94)];
    slots.forEach((base,i)=>{
      const t=base+(i===0||i===23?0:pick([0,.078125,.15625,.3125]));
      hit(t,"mantra",.97,i===0||i===23?1:range(.945,1.055),0,10,{attack:.0004,release:.008});
    });
    return events.sort((a,b)=>a.t-b.t);
  }

  function mix(waves,events,from,seconds){
    const start=Math.round(from*SR), frames=Math.round(seconds*SR);
    const left=new Float32Array(frames),right=new Float32Array(frames);
    const speech=new Float32Array(frames),duck=new Float32Array(frames);
    for(const e of events){
      const onset=Math.round(e.t*SR);
      if(onset>=start+frames+SR*.036)break;
      const src=waves[e.voice],skip=Math.floor(e.offset*SR);
      const life=Math.min(Math.floor((src.length-skip-1)/e.rate),Math.round(e.dur*SR));
      const pos=onset-start,voice=e.voice==="mantra";
      if(voice){
        const pre=Math.round(.036*SR),post=Math.round(.12*SR);
        for(let k=Math.max(0,pos-pre);k<Math.min(frames,pos+life+post);k++){
          const n=k-pos;
          duck[k]=Math.max(duck[k],Math.min(1,(n+pre)/pre,(life+post-n)/post));
        }
      }
      const first=Math.max(0,-pos),last=Math.min(life,frames-pos);
      if(first>=last)continue;
      const a=(e.pan+1)*Math.PI/4,b=((e.panEnd??e.pan)+1)*Math.PI/4;
      const l0=cos(a),r0=sin(a),dl=(cos(b)-l0)/life,dr=(sin(b)-r0)/life;
      const att=Math.max(1,e.attack*SR),rel=Math.max(1,Math.min(life*.45,e.release*SR));
      for(let n=first;n<last;n++){
        const index=skip+(e.reverse?life-1-n:n)*e.rate,j=Math.floor(index);
        const sample=(src[j]+(src[j+1]-src[j])*(index-j))*e.amp*Math.min(1,n/att,(life-n)/rel);
        const k=pos+n;
        if(voice)speech[k]+=sample;
        else {left[k]+=sample*(l0+n*dl);right[k]+=sample*(r0+n*dr)}
      }
    }
    for(let k=0;k<frames;k++){
      const t=(start+k)/SR;
      const pause=t>=404.976&&t<407?clamp((405-t)/.024,0,1):1;
      const entry=t>=407&&t<407.016?(t-407)/.016:1;
      const gain=pause*entry*(1-.64*duck[k]),v=speech[k]*.78;
      left[k]=.89*tanh(1.56*(gain*left[k]+v));
      right[k]=.89*tanh(1.56*(gain*right[k]+v));
    }
    return [left,right];
  }
  const api={SR,DURATION,bank,score,mix};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PoUchu=api;
})(typeof self!=="undefined"?self:this);
