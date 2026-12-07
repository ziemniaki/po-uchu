/* Po uchu III: pressure / contacts / compound wings / speech and breakage. */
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
  function highpass(hz,q=.707){
    const w=TAU*hz/SR,c=cos(w),a=sin(w)/(2*q),inv=1/(1+a);
    const b0=(1+c)*.5*inv,b1=-(1+c)*inv,b2=b0,a1=2*c*inv,a2=(a-1)*inv;
    let z1=0,z2=0,x1=0,x2=0;
    return x=>{const y=b0*x+b1*x1+b2*x2+a1*z1+a2*z2;x2=x1;x1=x;z2=z1;z1=y;return y};
  }
  // Sparse, filtered feed-forward reflections, baked into each selected sample.
  function addRoom(buf,decay,wet,r){
    const dry=buf.slice(),filter=band(1200+r()*1800,.72),tail=new Float32Array(buf.length);
    for(let tap=0;tap<10;tap++){
      const delay=Math.round((.011+tap*.008+r()*.006)*SR);
      const gain=(tap%2?-1:1)*wet*exp(-tap/decay)*.48;
      for(let i=delay;i<buf.length;i++)tail[i]+=dry[i-delay]*gain;
    }
    for(let i=0;i<buf.length;i++)buf[i]+=filter(tail[i]);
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
    const pressureRandom=random(178123);
    make("pressure",17,t=>{
      const x=2*pressureRandom()-1,y=low2(low1(x))+.52*low4(low3(x));
      return y*(.52+.22*sin(t*1.41+.7*sin(.73*t))+.17*cos(2.12*t));
    });
    for(let i=0;i<15*SR;i++)r(); // Preserve the contact palette RNG stream.
    make("pedal",28,t=>{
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

    function insect(name,seconds,voices,kind){
      const insects=Array.from({length:voices},(_,j)=>({
        phase:r(),jitter:0,chirp:0,age:0,
        hp:highpass(kind==="dart"?500:kind==="wasp"?420:kind==="laser"?520:460),
        hp2:highpass(520),air:highpass(2800),
        forms:(kind==="dart"?[1350,3100,5900]:kind==="wasp"?[920,2250,4700]:[950,2450,5200])
          .map((hz,k)=>band(hz,[3.2,4.2,3.2][k]))
      }));
      make(name,seconds,t=>{
        let sum=0;
        insects.forEach((v,j)=>{
          v.jitter+=.18*(noise()-v.jitter);
          const base=kind==="dart"?275:kind==="wasp"?207:230+j*41;
          const f=base+(kind==="dart"?24:12)*sin(31*t+j)+10*v.jitter+5*sin(83*t+j*2);
          v.phase+=f/SR;
          if(v.phase>=1){v.phase-=1;v.age=0}
          v.age+=1/SR;
          const w=TAU*v.phase;
          const pulse=exp(-43*(1-cos(w)))-.65*exp(-64*(1-cos(w-2.4)));
          const thin=v.hp(pulse);
          const form=v.forms.reduce((z,filter,k)=>z+filter(thin)*[1.1,.85,.55][k],0);
          const air=v.air(noise())*(.009+.013*abs(pulse));
          let signal=v.hp2(form+thin*.055+air);
          if(kind==="laser"){
            const m=clamp((t-.35)/.8,0,1);
            const hz=1100+6100*exp(-v.age*750)*(1-.18*sin(t*9));
            v.chirp+=TAU*hz/SR;
            const beam=sin(v.chirp+2.7*sin(v.chirp*.38))*exp(-v.age*220);
            signal=v.hp2((1-m)*signal+m*.25*beam);
          }
          let env=.8+.2*sin(t*(7+j*.39)+j);
          if(kind==="dart")env*=.10+.9*exp(-(((t-.73)/.26)**2));
          if(kind==="wasp"){
            for(const pos of [.43,.91,1.43])env*=1-.91*exp(-(((t-pos)/.029)**8));
          }
          sum+=signal*env;
        });
        return sum/Math.sqrt(voices);
      });
    }
    insect("swarmA",12,6,"swarm");
    insect("swarmB",13,6,"swarm");
    insect("flyDart",1.5,1,"dart");
    insect("waspHover",2,1,"wasp");
    insect("flyLaser",1.6,1,"laser");
    const beamHP=highpass(620);
    make("beam",.48,t=>{
      const phase=TAU*(1250*t+170*(1-exp(-31*t)));
      return beamHP(sin(phase+2.4*sin(phase*.437))*exp(-13*t));
    });
    const glitchHP=highpass(520);
    make("insectGlitch",.8,(t,i)=>{
      const source=waves.flyLaser[Math.min(waves.flyLaser.length-1,Math.floor(i/5)*5)];
      return glitchHP(source*sin(TAU*1730*t)*(sin(t*310)>-.2?1:.04));
    });
    const drumNoise=band(2300,.85),hatHP=highpass(6500);
    make("kickDry",.36,t=>(sin(TAU*(47*t+3.1*(1-exp(-53*t))))+
      .16*noise()*exp(-470*t))*exp(-14*t));
    make("kickOver",.48,t=>{
      const x=sin(TAU*(44*t+4.8*(1-exp(-43*t))));
      return (tanh(5*x+.8*x*x)-.18)*exp(-10*t);
    });
    make("subBoom",.72,t=>sin(TAU*(40*t+.32*(1-exp(-13*t))))*exp(-7*t));
    make("snareDry",.28,t=>(drumNoise(noise())+.27*sin(TAU*193*t)*exp(-45*t))*exp(-24*t));
    const trash1=band(1480,4),trash2=band(3270,5);
    make("snareTrash",.46,t=>{
      const n=noise();
      return tanh(2.4*(drumNoise(n)+trash1(n)+.7*trash2(n)))*exp(-12*t);
    });
    make("hatTick",.09,t=>hatHP(noise())*exp(-67*t));
    make("metalClang",.55,t=>{
      const ph=TAU*511*t;
      return (sin(ph+3.6*sin(ph*1.417)*exp(-9*t))+.45*sin(ph*2.731))*exp(-10*t);
    });
    let hold=0;
    const burst=band(3400,2.4);
    make("glitchBurst",.42,(t,i)=>{
      if(i%11===0)hold=noise();
      return tanh(3*burst(hold))*(.25+.75*sin(t*239)**8)*exp(-9*t);
    });
    const scrapeHP=highpass(800),scrapeBand=band(2600,5);
    make("scrapeTail",.95,t=>scrapeHP(tanh(3*scrapeBand(noise())+
      sin(TAU*(1730*t+850*t*t))))*sin(Math.PI*t/.95)**2);
    [["kickOver",.14],["snareDry",.18],["snareTrash",.28],["metalClang",.34],["scrapeTail",.32]]
      .forEach(([name,wet])=>addRoom(waves[name],3.7,wet,r));
    return waves;
  }

  function score(seed,rootHz=0,mantraDur=3.25){
    const r=random(seed),range=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(r()*a.length)];
    const events=[];
    function hit(t,voice,amp,rate=1,pan=0,dur=20,opts={}){
      if(t<0 || t>=480 || dur<=0)return;
      events.push({t,voice,amp,rate,pan,dur,offset:0,reverse:false,attack:.0004,release:.012,crush:0,bits:0,ringHz:0,ringMix:0,drive:1,duck:0,...opts});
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

    // III. Continuous high-frequency habitat, with independent near-ear darts.
    for(let side=-1;side<=1;side+=2){
      for(let t=240.2;t<357.5;t+=8.2){
        hit(t,side<0?"swarmA":"swarmB",range(.21,.23),1,side*.85,Math.min(side<0?12:13,359.35-t),
          {attack:1.8,release:2,panEnd:side*.12});
      }
    }
    for(let t=241;t<357; t+=range(1.3,3.7)){
      const late=t>=325,laser=t>=285&&r()<.64,dir=r()<.5?-1:1;
      hit(t,laser?"flyLaser":pick(["flyDart","waspHover"]),range(.27,.40),range(1,1.09),
        dir*.96,Math.min(laser?1.6:1.8,359.35-t),
        {panEnd:dir*(r()<.65?-.91:.75),attack:.018,release:.065,
          crush:late&&laser?pick([0,2,3]):0,ringHz:late&&laser?range(950,1750):0,ringMix:late&&laser?.19:0});
      if(t>=285){
        hit(t+.34,"beam",.24,range(1,1.25),-dir*.8,.48,{reverse:r()<.4,panEnd:dir*.9});
        if(late)hit(t+.78,"insectGlitch",.25,1,dir*.7,.65,{reverse:r()<.5,panEnd:-dir*.8});
      }
    }

    // IV. Instrumental density rises while the language repairs itself.
    const step=60/184/4;
    function instrumental(t,voice,amp,rate=1,pan=0,dur=2,opts={}){
      if(t<360 || t>=475.2)return;
      hit(t,voice,amp,rate,pan,Math.min(dur,475.2-t),opts);
    }
    function echo(t,voice,amp,rate){
      instrumental(t+.028,voice,amp*.24,rate,-.8,.7);
      instrumental(t+.059,voice,amp*.13,rate,.8,.7);
    }
    function drums(start,end,act){
      let bar=0;
      for(let t=start;t<end;){
        const span=act===1?16:pick([16,14,12,18]);
        const gaps=act===4&&bar%pick([2,3])===1;
        const cut=t+step*pick([5,9]);
        if(gaps){
          // A control event, interpreted with absolute sample time by mix().
          hit(cut,"silence",0,1,0,range(.12,.24),{instrumentMute:true});
        }
        for(let i=0;i<span;i++){
          const at=t+i*step;
          if(at>=end)break;
          const pan=range(-.75,.75),kick=act<3?"kickDry":"kickOver";
          const dirty=act===4?{crush:pick([4,7,9,12]),bits:pick([6,8,12]),drive:range(1.7,2.8),ringHz:range(650,2700),ringMix:.24}:
            act===3?{crush:pick([3,4,6]),drive:1.5,ringHz:range(440,1500),ringMix:.16}:act===2?{crush:pick([0,2,3]),drive:1.3}:{};
          if([0,6,10].includes(i)||(act>=3&&i%3===2)){
            instrumental(at,kick,.91,range(.94,1.05),0,.48);
            if(act>=3)instrumental(at+step*.5,kick,.59,1.12,0,.24);
          }
          if(i===4||i===12||(act===4&&i%3===1)){
            const snare=act>=3||(act===2&&r()<.5)?"snareTrash":"snareDry";
            instrumental(at,snare,.72,range(.92,1.15),pan*.4,.46,dirty);
            if(act>=2&&bar%3===1)echo(at,snare,.55,1);
          }
          if(i%2===1||act>=3)instrumental(at,"hatTick",act===1?.23:.36,range(.93,1.4),pan,.09,dirty);
          if(act>=2&&i===7)instrumental(at,"subBoom",.54,1,0,.72);
          if(i===0&&bar%(act===1?3:2)===0){
            instrumental(at,"metalClang",act===1?.34:.58,range(.8,1.3),pan,.55,dirty);
            echo(at,"metalClang",.4,1);
          }
          if(act>=2&&i===span-2){
            const count=pick(act===2?[3,5,7]:[5,7,9,11]);
            for(let j=0;j<count;j++)instrumental(at+j*step*1.7/count,"snareTrash",.27+.2*j/count,
              .75+j/count,-.85+1.7*j/count,step*1.6/count,dirty);
          }
          if(act>=3&&i%7===2){
            instrumental(at,"glitchBurst",act===4?.66:.43,range(.8,1.4),pan,.36,dirty);
            instrumental(at+.016,pick(["flyLaser","insectGlitch"]),.3,1.3,-pan,.13,dirty);
          }
          if(act===4){
            for(let j=0;j<4;j++)instrumental(at+j*step/4,pick(["glitchBurst","metalClang","snareTrash"]),
              range(.2,.48),range(.8,2),range(-.96,.96),step/4*.88,dirty);
          }
        }
        if(act>=3)instrumental(t+step*(span-4),"scrapeTail",act===4?.6:.38,1,-.8,.95,{reverse:true,panEnd:.8,drive:act===4?2:1});
        bar++;t+=step*span;
      }
    }
    drums(362,390,1);drums(390,418,2);drums(420,450,3);drums(450,475.2,4);

    const slots=Array.from({length:24},(_,i)=>360.15+(475.5-360.15)*i/23+(i===0||i===23?0:range(-.14,.14)));
    slots.forEach((t,i)=>{
      const slot=i+1,next=slots[i+1]??480;
      const voice=(at,amp,rate,pan,dur,opts={})=>hit(at,"mantra",amp,rate,pan,dur,{slot,...opts});
      if(slot<=4){
        const count=pick([8,10,11,13]);
        for(let j=0;j<count;j++){
          const at=t+j*.265,offset=range(0,Math.max(0,mantraDur-.28)),dur=range(.06,.24);
          const opts={offset,reverse:r()<.25,crush:pick([5,7,9,11]),bits:pick([6,8,10]),
            ringHz:range(180,620),ringMix:range(.35,.58),duck:.28};
          voice(at,.87,range(.86,1.20),range(-.88,.88),dur,opts);
          if(j%4===1)for(let k=1;k<pick([2,3,4]);k++)
            voice(at+k*.048,.58,1,range(-.88,.88),.045,opts);
        }
      }else if(slot<=9){
        let offset=0,at=t,part=0;
        while(offset<mantraDur-.001){
          const len=Math.min(range(.32,.70),mantraDur-offset),rate=range(.97,1.05);
          voice(at,.95,rate,range(-.45,.45),len/rate,
            {offset,crush:pick([2,3,5]),bits:pick([10,14,18]),ringHz:range(160,360),ringMix:range(.08,.20),duck:.48});
          if(part===1||part===3){
            voice(at+len/rate,.52,1,range(-.45,.45),.09,{offset,crush:3,duck:.48});
            at+=.09;
          }
          offset+=len;at+=len/rate;part++;
        }
      }else{
        const clean=slot>=17,pan=clean?0:(slot%2?1:-1)*.20*(16-slot)/6;
        voice(t,.98,1,pan,mantraDur+.1,{crush:slot<=12?2:0,duck:clean?(slot===24?0:.76):.64});
        if(slot<=14)voice(t+.09,.24,1,pan+.28,.19,{offset:.5,crush:4,bits:14});
      }
      // Slot intervals leave space for the entire supplied phrase.
      if(slot>=10 && t+mantraDur>next)throw Error("Mantra exceeds slot");
    });
    return events.sort((a,b)=>a.t-b.t);
  }

  function mix(waves,events,from,seconds){
    const start=Math.round(from*SR), frames=Math.round(seconds*SR);
    const left=new Float32Array(frames),right=new Float32Array(frames);
    const speechL=new Float32Array(frames),speechR=new Float32Array(frames),duck=new Float32Array(frames),mute=new Float32Array(frames);
    for(const e of events){
      const onset=Math.round(e.t*SR);
      if(onset>=start+frames+SR*.036)break;
      if(e.instrumentMute){
        const pos=onset-start,life=Math.round(e.dur*SR);
        for(let k=Math.max(0,pos);k<Math.min(frames,pos+life);k++){
          const n=k-pos;
          mute[k]=Math.max(mute[k],Math.min(1,n/44,(life-n)/44));
        }
        continue;
      }
      const src=waves[e.voice],skip=Math.floor(e.offset*SR);
      const life=Math.min(Math.floor((src.length-skip-1)/e.rate),Math.round(e.dur*SR));
      if(life<=0)continue;
      const pos=onset-start,voice=e.voice==="mantra";
      if(e.duck>0){
        const pre=Math.round(.030*SR),post=Math.round(.11*SR);
        for(let k=Math.max(0,pos-pre);k<Math.min(frames,pos+life+post);k++){
          const n=k-pos;
          duck[k]=Math.max(duck[k],e.duck*Math.min(1,(n+pre)/pre,(life+post-n)/post));
        }
      }
      const first=Math.max(0,-pos),last=Math.min(life,frames-pos);
      if(first>=last)continue;
      const a=(e.pan+1)*Math.PI/4,b=((e.panEnd??e.pan)+1)*Math.PI/4;
      const l0=cos(a),r0=sin(a),dl=(cos(b)-l0)/life,dr=(sin(b)-r0)/life;
      const att=Math.max(1,e.attack*SR),rel=Math.max(1,Math.min(life*.45,e.release*SR));
      for(let n=first;n<last;n++){
        const effN=e.crush>1?Math.floor(n/e.crush)*e.crush:n;
        const index=skip+(e.reverse?life-1-effN:effN)*e.rate,j=clamp(Math.floor(index),0,src.length-2);
        let sample=(src[j]+(src[j+1]-src[j])*(index-j))*e.amp*Math.min(1,n/att,(life-n)/rel);
        if(e.bits>0)sample=Math.round(sample*e.bits)/e.bits;
        if(e.ringHz>0&&e.ringMix>0)sample*=(1-e.ringMix)+e.ringMix*sin(TAU*e.ringHz*(n/SR));
        if(e.drive>1)sample=tanh(sample*e.drive)/tanh(e.drive);
        const k=pos+n;
        if(voice){speechL[k]+=sample*(l0+n*dl);speechR[k]+=sample*(r0+n*dr);}
        else {left[k]+=sample*(l0+n*dl);right[k]+=sample*(r0+n*dr)}
      }
    }
    for(let k=0;k<frames;k++){
      const t=(start+k)/SR;
      const pause=t>=417.976&&t<420?clamp((418-t)/.024,0,1):1;
      const entry=t>=420&&t<420.016?(t-420)/.016:1;
      const outroCut=t>=475.176?clamp((475.2-t)/.024,0,1):1;
      const gain=pause*entry*outroCut*(1-duck[k])*(1-mute[k]);
      const vL=speechL[k]*1.10,vR=speechR[k]*1.10;
      left[k]=.89*tanh(1.56*(gain*left[k]+vL));
      right[k]=.89*tanh(1.56*(gain*right[k]+vR));
    }
    return [left,right];
  }
  const api={SR,DURATION,bank,score,mix};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PoUchu=api;
})(typeof self!=="undefined"?self:this);
