/* Po uchu. A lineage of three attacks, then an instrumental takeover. */
(function (root) {
  "use strict";
  const SR = 44100, DURATION = 480, TAU = 2 * Math.PI;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  function random(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) >>> 0;
      let n = Math.imul(seed ^ seed >>> 15, seed | 1);
      n ^= n + Math.imul(n ^ n >>> 7, n | 61);
      return ((n ^ n >>> 14) >>> 0) / 4294967296;
    };
  }
  // Each object is excited independently. No recorded or remote samples.
  function bank() {
    const waves = {}, noise = random(19671), sin = Math.sin, exp = Math.exp;
    function make(name, duration, waveform) {
      const buf = new Float32Array(Math.ceil(duration * SR));
      let peak = 0.0001;
      for (let i = 0; i < buf.length; i++) {
        const t = i / SR;
        buf[i] = waveform(t, duration) * Math.min(1, t / .0008, (duration - t) / .025);
        peak = Math.max(peak, Math.abs(buf[i]));
      }
      for (let i = 0; i < buf.length; i++) buf[i] /= peak;
      waves[name] = buf;
    }
    const tone = (phase) => sin(TAU * phase);
    const bend = (t, end, extra, decay) => t * end + extra * (1 - exp(-t * decay)) / decay;
    make("wood", .24, t => tone(bend(t, 715, 530, 55)) * exp(-48*t) +
      .51*tone(1760*t)*exp(-72*t) + .2*(noise()-.5)*exp(-260*t));
    make("wire", 3.8, t => {
      const p = bend(t, 222, 285, 3.7);
      return (tone(p + .17*tone(p*1.417)*exp(-3*t)) + .61*tone(p*2.013)*exp(-1.6*t) +
        .36*tone(p*3.93)*exp(-2.2*t) + .2*tone(p*6.37)*exp(-4*t))*exp(-1.45*t);
    });
    make("throat", 5.2, (t,d) => {
      const p = bend(t, 121, 104, 1.1) + .06*tone(4.3*t);
      const vowel = .5+.5*tone(.22*t-.23);
      let z = 0;
      for (let k=1; k<=19; k++) {
        const a = .24/k + exp(-((k-4-3*vowel)**2)/3.2) + .42*exp(-((k-13+3*vowel)**2)/5.5);
        z += a*tone(k*p+.05*tone(t*1.6+k));
      }
      return z*Math.min(1,t/.42)*exp(-.65*t)*Math.min(1,(d-t)/.8);
    });
    make("plate", 5.1, t => {
      const p=bend(t,152,87,1.8);
      return (tone(p)+.72*tone(1.403*p+.35*tone(3.1*p)*exp(-.8*t))+
        .52*tone(2.731*p)+.37*tone(4.172*p)*exp(-.8*t)+.18*tone(6.39*p))*exp(-.76*t);
    });
    make("kick", .63, t => Math.tanh(1.9*tone(bend(t,48,150,29)))*exp(-7.3*t) + .12*exp(-200*t)*(noise()-.5));
    let low=0, previous=0;
    make("skin", .39, t => {
      const n=2*noise()-1; low+=.27*(n-low);
      return (.85*(n-low)+.25*low)*(exp(-19*t)+.46*exp(-(((t-.038)/.014)**2))) +
        .65*tone(bend(t,165,83,36))*exp(-21*t);
    });
    make("foil", .32, t => {
      const n=2*noise()-1, h=n-previous; previous=n;
      return (.6*h+.25*Math.sign(tone(3120*t))*tone(4133*t))*exp(-32*t);
    });
    make("bass", 1.7, t => {
      const p=bend(t,55,49,12);
      return Math.tanh(1.8*(tone(p)+.4*tone(2*p+.53*tone(1.5*p)*exp(-4*t))+
        .22*tone(3*p)))*exp(-3*t);
    });
    return waves;
  }

  function score(seed) {
    const r=random(seed), pick=a=>a[Math.floor(r()*a.length)], range=(lo,hi)=>lo+(hi-lo)*r();
    const events=[];
    function hit(t, voice, amp, rate=1, pan=0, dur=12, offset=0, reverse=false) {
      if (t >= 0 && t < DURATION)
        events.push({t,voice,amp,rate,pan:clamp(pan,-1,1),dur,offset,reverse});
    }
    const original={gap:.178,wait:.51,ratio:1,tail:1.75,pan:-.22};
    const memory=[original]; let m=original;
    function inherit() {
      m={...(r()<.65 ? m : pick(memory))};
      switch(Math.floor(r()*5)) {
        case 0: m.gap=clamp(m.gap*pick([.8,1.25,1.5]),.11,.27); break;
        case 1: m.wait=clamp(m.wait*pick([.7,1.32]),.24,1.25); break;
        case 2: m.ratio=clamp(m.ratio*pick([.875,1.125,1.2]),.65,1.7); break;
        case 3: m.tail=clamp(m.tail*pick([.6,1.5]),.4,3.8); break;
        default: m.pan=range(-.65,.65);
      }
      memory.push(m); if(memory.length>7) memory.shift();
    }
    function pair(t, g, a, p) {
      hit(t,"wood",a,g.ratio,p);
      hit(t+g.gap,"wood",a*.77,g.ratio*1.126,p+.1);
    }
    function phrase(t,g,a,split=false) {
      const p=split ? -.72:g.pan, reply=t+g.gap+g.wait;
      pair(t,g,a,p);
      hit(reply,"wire",a*1.22,g.ratio,split?.69:-p,g.tail);
      hit(reply+.073,"wire",a*.18,g.ratio*.998,-.56,g.tail);
      if(split) {
        hit(reply+range(.45,1.5),"throat",a*1.15,g.ratio*.91,.72,4.7);
        hit(reply+1.93,"wire",a*.32,g.ratio*1.5,-.51,.7,.08,true);
      }
    }
    [14,33,58,84,108].forEach((t,i)=>{
      if(i>1) inherit(); phrase(t+(i ? range(-2,2):0),m,.24+i*.013);
    });
    for(let t=122;t<235;t+=range(7.5,15)) {
      if(r()<.78) inherit();
      phrase(t,m,range(.27,.38));
      if(r()<.28) pair(t+2.17,m,.15,-m.pan);
    }
    for(let t=242;t<340;t+=range(7.4,13)) {
      inherit(); phrase(t,m,range(.27,.39),true);
      if(r()<.62) hit(t+3.6,"throat",.15,m.ratio*1.51,-.65,2.1,.2,true);
    }
    pair(347.2,m,.29,-.45);
    pair(359.24,m,.37,-.15);
    // The final pulse inherits the last interval played by the wooden pair.
    const unit=m.gap, rootPitch=m.ratio;
    function bloom(t,gain,length) {
      hit(t,"plate",gain,rootPitch*.53,0,length);
      hit(t+.018,"wire",gain*.63,rootPitch,-.83,length);
      hit(t+.053,"plate",gain*.69,rootPitch*1.007,.82,length);
      hit(t+.13,"throat",gain*.52,rootPitch*.76,-.55,length);
    }
    bloom(360,.73,5);
    function grains(t, span, count, direction, level) {
      for(let j=0;j<count;j++){
        const f=j/count;
        hit(t+span*f,"wire",level*range(.55,1)*(1-.35*f),
          rootPitch*(.63+f*2.6),direction*(1.7*f-.85),range(.035,.145),range(.008,.33),j%3===0);
      }
    }
    // Break cells have rests, ghost notes, unequal lengths and occasional ratchets.
    const masks=[
      [[0,7,10],[4,12],[2,6,9,14]],
      [[0,3,11],[6,12,15],[2,5,8,14]],
      [[0,6,9,14],[4,11],[2,7,10,13,15]]
    ];
    function breaks(start,end,intense) {
      let bar=0;
      for(let t=start;t<end;bar++){
        const step=unit*(intense?.81:1);
        const mask=pick(masks);
        const size=bar%5===4 ? 12:16;
        const bassRate=pick([.875,1,1,1.125,1.333])*rootPitch;
        for(let i=0;i<size;i++){
          const at=t+i*step+(i%2?.052*step:0);
          if(at>=end || (bar%6===5 && i>=10)) continue;
          if(mask[0].includes(i)){
            hit(at,"kick",range(.56,.76),range(.92,1.08),0,.55);
            if(i===0 || r()<.57) hit(at+.018,"bass",.47,bassRate,0,step*pick([1.5,2.8,4.1]));
          }
          if(mask[1].includes(i)) {
            hit(at,"skin",range(.43,.64),range(.86,1.23),range(-.22,.22));
            hit(at+.054,"wood",.22,rootPitch*1.25,.48);
          }
          if(mask[2].includes(i) || (intense && r()<.25))
            hit(at,"foil",range(.16,.33),range(.62,1.52),range(-.88,.88),step*.9);
          if(i===size-2 && (intense || bar%3===1)){
            const n=pick([3,5,7]);
            for(let j=0;j<n && at+j*step/n<end;j++)
              hit(at+j*step/n,"skin",.12+.19*j/n,.71+.87*j/n,(j/n-.5)*1.5,step/n*.88,.013);
          }
        }
        if(bar%3===1) grains(t,step*6,intense?22:14,bar%2?1:-1,.23);
        if(bar%4===2) hit(t,"throat",.33,rootPitch*pick([.74,1.5]),-.43,step*size,.08,true);
        t+=size*step;
      }
    }
    grains(361.6,3.3,25,1,.26);
    breaks(364.4,404.94,false);
    // Exact two-second general pause is also enforced on signal tails in mix().
    bloom(407,.67,4);
    for(let t=407;t<431;t+=unit*pick([11,14,18])){
      hit(t,"kick",.73,.85); hit(t+.035,"bass",.57,rootPitch*.87,0,1.6);
      hit(t+unit*2,"skin",.55,.76,-.7);
      grains(t+unit*3,unit*6,18,1,.33);
    }
    breaks(432,467.55,true);
    bloom(465.8,.46,2.2);
    pair(470,original,.35,-.18);
    return events.sort((a,b)=>a.t-b.t);
  }

  // Render independent sample-accurate tiles. A tile boundary never restarts a voice.
  function mix(waves,events,from,seconds) {
    const start=Math.round(from*SR), frames=Math.round(seconds*SR);
    const left=new Float32Array(frames),right=new Float32Array(frames);
    for(const e of events) {
      const onset=Math.round(e.t*SR);
      if(onset>=start+frames) break;
      const src=waves[e.voice], skip=Math.floor(e.offset*SR);
      const life=Math.min(Math.floor((src.length-skip-1)/e.rate),Math.round(e.dur*SR));
      const first=Math.max(0,start-onset), last=Math.min(life,start+frames-onset);
      if(first>=last) continue;
      const angle=(e.pan+1)*Math.PI/4, l=e.amp*Math.cos(angle),r=e.amp*Math.sin(angle);
      const fadeIn=e.reverse||e.offset ? 190:25, fadeOut=Math.min(750,life*.26);
      for(let n=first;n<last;n++){
        const k=onset-start+n;
        const pos=skip+(e.reverse ? life-1-n:n)*e.rate,idx=Math.floor(pos);
        const s=(src[idx]+(src[idx+1]-src[idx])*(pos-idx))*Math.min(1,n/fadeIn,(life-n)/fadeOut);
        left[k]+=l*s; right[k]+=r*s;
      }
    }
    for(let i=0;i<frames;i++) {
      const t=(start+i)/SR;
      let gain=1;
      if(t>=404.98 && t<407) gain=clamp((405-t)/.02,0,1);
      if(t>=407 && t<407.012) gain=(t-407)/.012;
      // Bound the analogue output with gentle saturation and fixed digital headroom.
      left[i]=.85*Math.tanh(1.5*left[i])*gain;
      right[i]=.85*Math.tanh(1.5*right[i])*gain;
    }
    return [left,right];
  }
  const api={SR,DURATION,bank,score,mix};
  if(typeof module!=="undefined" && module.exports) module.exports=api;
  else root.PoUchu=api;
})(typeof self!=="undefined"?self:this);
