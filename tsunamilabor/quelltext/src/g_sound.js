/* ============================================================================================
   g_sound.js – Ton (abschaltbar, zuerst aus): Meeresrauschen, Grollen des Bebens, Tosen der Flut.
   Alles wird aus Rauschen erzeugt, es werden keine Tondateien geladen.
   ============================================================================================ */
const snd={on:false,ctx:null};
function soundInit(){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return false; const c=snd.ctx=new C(), n=c.sampleRate*6, b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); let v=0; for(let i=0;i<n;i++){ v=(v+0.02*(Math.random()*2-1))/1.02; d[i]=v*3.4; } for(let i=0;i<4000;i++){ const u=i/4000; d[i]=d[i]*u+d[n-4000+i]*(1-u); }
  const out=c.createGain(); out.gain.value=0.9; const comp=c.createDynamicsCompressor(); out.connect(comp); comp.connect(c.destination);
  const voice=(type,f,q,rate)=>{ const s=c.createBufferSource(); s.buffer=b; s.loop=true; s.loopEnd=(n-4000)/c.sampleRate; s.playbackRate.value=rate; const fl=c.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=c.createGain(); g.gain.value=0; s.connect(fl); fl.connect(g); g.connect(out); s.start(); return {g:g.gain,f:fl.frequency}; };
  snd.sea=voice('bandpass',520,0.4,1.5); snd.rum=voice('lowpass',58,0.8,0.55); snd.roar=voice('lowpass',420,0.5,1.0); snd.hiss=voice('highpass',1500,0.3,1.9); return true; }
function updateSound(){ if(!snd.on||!snd.ctx) return; const c=snd.ctx, now=c.currentTime, run=(state.playing||(state.film&&!film.paused&&!film.wait))?1:0.25, t=state.t, ph=phaseAt(t), tau=tauOf(t), big=scen.R>0.2&&rec&&rec.done; const set=(p,v)=>p.setTargetAtTime(v,now,0.25);
  const u=t-TQ, q=ph===1&&u>0?Math.exp(-u*0.55)*(scen.key==='big'?1:0.4):0; let fl=0; if(big&&ph>=3){ const a=rec.arr||11; fl=ph===3?0.55*sstep(a-4,a-0.3,tau):clamp(Math.abs(rec.at(rec.flow,tau,3,0))*1.5,0.10,1); }
  set(snd.sea.g,run*(0.10+0.05*Math.sin(now*0.8))); set(snd.rum.g,run*q*1.6); set(snd.roar.g,run*fl*0.75); set(snd.roar.f,260+520*fl); set(snd.hiss.g,run*fl*0.16); }
function toggleSound(){ if(!snd.ctx&&!soundInit()){ toast('Ton wird von diesem Browser nicht unterstützt.'); return; } snd.on=!snd.on; if(snd.on) snd.ctx.resume(); else snd.ctx.suspend(); const b=$('bSound'); b.setAttribute('aria-pressed',String(snd.on)); b.textContent=snd.on?'Ton aus':'Ton ein'; }
