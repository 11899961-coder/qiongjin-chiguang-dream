"use strict";

const raceSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, master, effects, piano, ambience, noise, engine, road, tires, maps, waves, windmill, deepCurrent, sand, breeze;
  const mainlineSelect=new window.Audio("mainline-select.mp3");
  mainlineSelect.volume=.7;
  const mainlineMusic=new window.Audio("mainline-menu.wav");
  mainlineMusic.loop=true;
  mainlineMusic.volume=.36;
  mainlineMusic.preload="none";
  const homeMusic=new window.Audio("home-menu.wav?v=600c0437cf");
  homeMusic.loop=true;
  homeMusic.volume=.36;
  homeMusic.preload="none";
  let menuMusic=null;
  let waitingForMainlineMusic=false;
  mainlineSelect.addEventListener("ended",finishMainlineSelect);
  const courseMusic=[
    {index:4,media:new window.Audio("space-music.mp3"),volume:.50,loop:true,playing:false},
    {index:2,media:new window.Audio("deep-sea-music.mp3"),volume:.50,loop:true,playing:false},
    {index:5,media:new window.Audio("fortress-music.mp3"),volume:.48,loop:true,playing:false},
    {index:0,media:new window.Audio("city-music.mp3"),volume:.50,loop:true,playing:false},
    {index:1,media:new window.Audio("windmill-music.mp3"),volume:.50,loop:true,playing:false},
    {index:3,media:new window.Audio("glacier-music.mp3"),volume:.58,loop:true,playing:false},
    {index:8,media:new window.Audio("lost-time.mp3"),volume:.56,loop:false,playing:false},
    {index:6,media:new window.Audio("launch-music.mp3"),volume:.50,loop:false,playing:false}
  ];
  for(const {media,loop} of courseMusic) {
    media.preload="auto";
    media.loop=loop;
    media.volume=0;
  }
  const errorSoundtrack=courseMusic.find(soundtrack=>soundtrack.index===8);

  function errorClock() {
    const {media,failed}=errorSoundtrack;
    if(failed || media.error || !Number.isFinite(media.duration)) return null;
    return {position:media.ended ? media.duration : media.currentTime,duration:media.duration};
  }

  function pauseCourseMusic() {
    for(const soundtrack of courseMusic) {
      soundtrack.media.pause();
      soundtrack.playing=false;
    }
  }

  function resetCourseMusic() {
    pauseCourseMusic();
    errorSoundtrack.failed=false;
    for(const {media} of courseMusic) {
      if(media.currentTime>0) media.currentTime=0;
      media.volume=0;
    }
  }

  let pianoStep=0, pianoNext=0;
  let muted=false, lastTick=-1, lastMap=-1, nextAccent=0, lastUpdate=-1;
  try { muted=localStorage.getItem("apex-dream-muted")==="true"; } catch {}
  const control=document.getElementById("sound");
  const homeControl=document.getElementById("home-sound");
  const label=()=>{
    control.textContent=muted ? "声音关" : "声音开";
    control.setAttribute("aria-pressed",String(!muted));
    homeControl.textContent=control.textContent;
    homeControl.setAttribute("aria-checked",String(!muted));
  };
  label();

  function gain(destination,volume=0) {
    const node=context.createGain();
    node.gain.value=volume;
    node.connect(destination);
    return node;
  }

  function filter(destination,type,frequency,q=.7) {
    const node=context.createBiquadFilter();
    node.type=type;
    node.frequency.value=frequency;
    node.Q.value=q;
    node.connect(destination);
    return node;
  }

  function oscillator(destination,type,frequency) {
    const node=context.createOscillator();
    node.type=type;
    node.frequency.value=frequency;
    node.connect(destination);
    return node;
  }

  function noiseSource(destination,loop=false) {
    const node=context.createBufferSource();
    node.buffer=noise;
    node.loop=loop;
    node.connect(destination);
    return node;
  }

  function bed(destination,type,frequency,volume,q) {
    const level=gain(destination,volume);
    const sweep=filter(level,type,frequency,q);
    noiseSource(sweep,true).start(0,Math.random()*3);
    return {level,sweep};
  }

  function toneBed(destination,type,hz,volume) {
    oscillator(gain(destination,volume),type,hz).start();
  }

  function unlock() {
    if(!Audio) return;
    if(!context) {
      context=new Audio();
      master=gain(context.destination,muted ? 0 : .71);
      effects=gain(master,1);
      piano=gain(master);
      ambience=gain(effects);
      noise=context.createBuffer(1,context.sampleRate*4,context.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      const level=gain(effects);
      const low=filter(level,"lowpass",330,.56);
      const exhaust=filter(low,"highpass",33,.64);
      const firing=oscillator(exhaust,"sine",36);
      // A rounded exhaust pulse with softer upper harmonics than a sawtooth.
      firing.setPeriodicWave(context.createPeriodicWave(
        new Float32Array([0,.74,.31,.18,.08,.064,.032,.023]),
        new Float32Array([0,0,-.074,.05,.016,-.021,.009,0])
      ));
      const rumble=oscillator(gain(exhaust,.23),"sine",18);
      const texture=bed(exhaust,"bandpass",190,0,.75);
      firing.start();
      rumble.start();
      engine={level,low,firing,rumble,texture,previousSpeed:0,previousTime:0,load:0};
      road=bed(effects,"lowpass",760,0);
      tires=bed(effects,"lowpass",480,0,.55);

      maps=Array.from({length:8},()=>gain(ambience));
      bed(maps[0],"lowpass",440,.48);
      bed(maps[0],"bandpass",740,.26,1.1);
      toneBed(maps[0],"triangle",51,.037);
      waves=bed(maps[1],"bandpass",620,.69,.72);
      windmill=bed(maps[1],"bandpass",162,.12,2.7);
      bed(maps[1],"lowpass",280,.36);
      bed(maps[2],"lowpass",180,.72);
      deepCurrent=bed(maps[2],"bandpass",340,.52,1.4);
      toneBed(maps[2],"sine",43,.047);
      bed(maps[3],"lowpass",530,.57);
      sand=bed(maps[3],"bandpass",2180,.5,.85);
      breeze=bed(maps[5],"lowpass",390,.36);
      bed(maps[6],"lowpass",410,.73);
      bed(maps[6],"bandpass",130,.83,1.1);
      toneBed(maps[7],"sine",74,.04);
      toneBed(maps[7],"sine",111,.025);
      bed(maps[7],"lowpass",350,.13);
    }
    if(context.state==="suspended" && !muted) context.resume().catch(()=>{});
  }

  function set(parameter,value,time=.085) {
    parameter.setTargetAtTime(value,context.currentTime,time);
  }

  function sweep(hz,end,duration,volume,type="sine",output=effects,delay=0) {
    const at=context.currentTime+delay;
    const level=gain(output);
    const voice=oscillator(level,type,hz);
    voice.frequency.setValueAtTime(hz,at);
    voice.frequency.exponentialRampToValueAtTime(end,at+duration);
    level.gain.setValueAtTime(.0001,at);
    level.gain.exponentialRampToValueAtTime(volume,at+Math.min(.065,duration*.16));
    level.gain.exponentialRampToValueAtTime(.0001,at+duration);
    voice.start(at);
    voice.stop(at+duration+.015);
    voice.onended=()=>{voice.disconnect();level.disconnect();};
  }

  function burst(hz,end,duration,volume,type="lowpass",output=effects,delay=0) {
    const at=context.currentTime+delay;
    const level=gain(output);
    const shaping=filter(level,type,hz);
    const source=noiseSource(shaping,delay>0);
    shaping.frequency.exponentialRampToValueAtTime(end,at+duration);
    level.gain.setValueAtTime(.0001,at);
    level.gain.exponentialRampToValueAtTime(volume,at+Math.min(.13,duration*.22));
    level.gain.exponentialRampToValueAtTime(.0001,at+duration);
    source.start(at,Math.random()*.2);
    source.stop(at+duration+.01);
    source.onended=()=>{source.disconnect();shaping.disconnect();level.disconnect();};
  }

  function play(event,amount=1) {
    if(!context || context.state!=="running" || muted) return;
    if(event==="abyss") {
      burst(1350,145,2.8,.43,"lowpass");
      sweep(138,34,3.2,.22,"triangle");
    } else if(event==="fortressCollapse") {
      burst(3200,280,.30,.49*amount,"bandpass",master);
      burst(760,58,2.7,.54*amount,"lowpass",master);
      sweep(89,24,2.9,.31*amount,"sine",master);
      sweep(121,43,1.15,.18*amount,"triangle",master,.05);
      sweep(238,51,1.35,.09*amount,"triangle",master,.34);
      burst(960,110,1.45,.19*amount,"bandpass",master,.62);
      burst(660,72,2.15,.125*amount,"lowpass",master,1.48);
      burst(425,48,2.75,.075*amount,"lowpass",master,2.62);
      burst(265,40,2.25,.038*amount,"lowpass",master,3.92);
    } else if(event==="storyShockwave") {
      burst(2650,460,.33,.28*amount,"bandpass",master);
      burst(540,68,1.7,.48*amount,"lowpass",master);
      sweep(92,32,1.45,.24*amount,"triangle",master);
    } else if(event==="routeConnected") {
      sweep(590,820,.14,.09,"sine",master);
      sweep(890,1180,.26,.10,"sine",master,.075);
      burst(1900,720,.19,.07,"bandpass",master);
    } else if(event==="storyKeystroke") {
      const pitch=1550+Math.random()*650;
      burst(pitch,690,.038,.14,"bandpass",master);
      sweep(pitch*.39,290,.025,.045,"triangle",master);
    } else if(event==="interceptorExplosion") {
      burst(3400,480,.29,.43,"bandpass");
      burst(420,76,.69,.64,"lowpass");
      sweep(106,32,.62,.30,"triangle");
    } else if(event==="breakable") {
      burst(3100,560,.24,.45*amount,"bandpass",effects);
      burst(690,140,.26,.26*amount,"lowpass",effects);
    } else if(event==="scrape") {
      burst(2400,530,.28,.48*amount,"bandpass");
      sweep(141,52,.24,.11*amount,"triangle");
    } else if(event==="land") {
      burst(185,60,.25,.51*amount);
      sweep(77,32,.24,.21*amount);
    } else if(event==="splash") {
      burst(2600,260,1.12,.75,"lowpass");
      sweep(120,45,.67,.19);
    } else if(event==="arrival") {
      sweep(118,48,1.3,.145);
      burst(130,1800,1.7,.38,"bandpass");
    } else if(event==="finish") {
      sweep(430,663,.19,.065);
      sweep(645,890,.27,.055,"sine",effects,.12);
    } else if(event==="count") {
      sweep(amount===0 ? 740 : 414,amount===0 ? 920 : 385,amount===0 ? .31 : .15,.095);
    }
  }

  function accent(index,progress) {
    const output=maps[index];
    if(index===0) {
      const hz=165+Math.random()*125;
      sweep(hz,hz*.91,.63,.14,"triangle",output);
      sweep(hz*1.37,hz*1.29,.37,.055,"triangle",output,.11);
      burst(1300,420,1.12,.63,"bandpass",output);
      sweep(510,490,.16,.048,"triangle",output,.36);
    } else if(index===1) {
      burst(580,145,1.33,.72,"bandpass",output);
      sweep(99,65,.69,.086,"triangle",output);
      sweep(180,108,.45,.062,"triangle",output,.27);
      burst(410,235,1.8,.42,"bandpass",output);
    } else if(index===2) {
      burst(280,90,1.8,.72,"lowpass",output);
      for(let i=0;i<4;i++) sweep(180+i*42,280+i*71,.29,.048,"sine",output,i*.12);
    } else if(index===3) {
      burst(760,390,1.95,.72,"lowpass",output);
      burst(3100,1040,1.25,.65,"bandpass",output);
      burst(4650,1500,.88,.28,"highpass",output);
    } else if(index===7) {
      for(const [step,hz] of [295,370,443,590].entries())
        sweep(hz,hz*.995,1.26,.038,"sine",output,step*.19);
    } else if(index===6 && progress<.62) {
      burst(570,150,3.5,1.18,"lowpass",output);
      sweep(42,32,3.6,.27,"triangle",output);
      burst(1300,340,2.5,.61,"bandpass",output);
    }
  }

  const bass=[50,45,47,42,43,38,43,45];
  const harmony=[[57,62,66],[57,61,64],[59,62,66],[54,57,61],
    [55,59,62],[54,57,62],[55,59,62],[57,61,64]];
  const theme=[[78,78],[76,76],[74,74],[73,73],[71,71],[69,69],[71,71],[73,73],
    [74,66],[69,71],[73,66],[69,66],[67,71],[69,66],[67,62],[64,73]];

  function pianoNote(midi,at,volume,length) {
    const release=at+length;
    const hz=440*2**((midi-69)/12);
    const voiceGain=gain(piano);
    voiceGain.gain.setValueAtTime(.0001,at);
    voiceGain.gain.exponentialRampToValueAtTime(volume,at+.014);
    voiceGain.gain.exponentialRampToValueAtTime(volume*.30,at+.22);
    voiceGain.gain.exponentialRampToValueAtTime(.0001,release);
    for(const [multiple,level] of [[1,1],[2,.20],[3,.055]]) {
      const harmonic=gain(voiceGain,level);
      const voice=oscillator(harmonic,"sine",hz*multiple);
      voice.start(at);
      voice.stop(release+.015);
      voice.onended=()=>{ voice.disconnect(); harmonic.disconnect(); };
    }
    // Disconnect the note envelope after its last partial ends.
    const cleanup=oscillator(gain(voiceGain,0),"sine",40);
    cleanup.start(at);
    cleanup.stop(release+.022);
    cleanup.onended=()=>{ cleanup.disconnect(); voiceGain.disconnect(); };
  }

  function playCanon(now,active,volume) {
    set(piano.gain,active ? .51*volume : 0,.22);
    if(!active) {
      pianoStep=0;
      pianoNext=0;
      return;
    }
    if(!pianoNext || pianoNext<now-.6) pianoNext=now+.045;
    while(pianoNext<now+.27) {
      const bar=Math.floor(pianoStep/4);
      const pulse=pianoStep%4;
      const chord=bar%8;
      if(pulse===0) pianoNote(bass[chord],pianoNext,.076,2.3);
      pianoNote(harmony[chord][[0,1,2,1][pulse]],pianoNext,.038,1.65);
      if(pulse%2===0) pianoNote(theme[bar%theme.length][pulse/2],pianoNext+.035,.066,2.1);
      pianoStep++;
      pianoNext+=.63;
    }
  }

  function update(course,next,run,state,dt=0) {
    const racing=state==="race";
    const transition=run.transition;
    const soundtrackIndex=course.chapterTwo ? -1 : course.index>=9 ? 0 : course.index;
    const leaving=transition && transition.kind!=="fortressIntro";
    const outgoing=courseMusic.some(({index,media})=>index!==soundtrackIndex && media.volume>0);
    for(const soundtrack of courseMusic) {
      const {index,media,volume}=soundtrack;
      const active=soundtrackIndex===index && state!=="menu";
      if(index===8) {
        const rate=run.speedScale;
        if(media.playbackRate!==rate) media.playbackRate=rate;
      }
      const wanted=active && racing && run.countdown<=0 && !leaving && !outgoing;
      media.muted=muted;
      if(state==="pause") continue;
      const envelope=wanted ? Math.min(volume,media.volume+volume*dt/1.1) :
        Math.max(0,media.volume-volume*dt/1.45);
      media.volume=envelope;
      const playing=wanted || (soundtrack.playing && envelope>0);
      if(playing && !soundtrack.playing && !media.ended) {
        media.play().catch(()=>{soundtrack.failed=true;});
      }
      if(!playing && soundtrack.playing) media.pause();
      soundtrack.playing=playing;
      if(!active && !playing && media.currentTime>0) media.currentTime=0;
    }
    const inDream=course.index===7 && state!=="menu" && state!=="ending";
    const dreamGain=state==="victory" ? Math.max(0,((run.victoryTime ?? 3)-1.55)/1.45) :
      Math.min(1,run.elapsed/1.1);
    const dreamPlaying=inDream && !outgoing && !leaving && run.countdown<=0 && (racing || state==="victory" && dreamGain>0);
    const custom=window.dreamMusic?.update(dreamPlaying,muted,inDream,(run.memory?.rate ?? 1)*run.speedScale,dreamGain);
    if(!context || context.state!=="running") return;
    const now=context.currentTime;
    if(now-lastUpdate<.032) return;
    lastUpdate=now;
    const dream=course.index===7 || run.transition?.kind==="coreFall";
    const fall=run.transition?.kind==="coreFall" ? Math.max(0,Math.min(1,run.transition.time/2.6)) : 0;
    set(effects.gain,(dream ? .5 : 1)*(1-fall),dream ? .18 : .48);
    playCanon(now,dreamPlaying && !custom,dreamGain);
    set(ambience.gain,["lostTime","fortressExit"].includes(run.transition?.kind) ? 0 : racing ? .60 : .11,.25);
    const index=course.index>=9 ? 0 : course.index;
    const quiet=index===4 || index===5;
    const cinematic=["fortressIntro","lostTime","fortressExit"].includes(run.transition?.kind);
    const currentAmbience=index===4 ? 5 : index;
    const nextAmbience=next.index===4 ? 5 : next.index>=9 ? 0 : next.index;
    const fraction=Math.min(1,run.s/course.length);
    const blend=Math.max(0,Math.min(1,1-(course.length-run.s)/160));
    for(let i=0;i<maps.length;i++) {
      const level=(i===currentAmbience ? 1-blend : 0)+(i===nextAmbience ? blend : 0);
      set(maps[i].gain,level*(i===3 ? .57 : i===5 ? .57 : i===6 ? .83 : 1),.26);
    }

    if(index===1 || next.index===1) {
      const nearMill=Math.exp(-Math.abs(run.s%288-144)/95);
      set(waves.level.gain,.50+.22*Math.sin(now*1.6),.18);
      set(windmill.level.gain,(.12+.21*nearMill)*(.68+.32*Math.sin(now*5.8)),.045);
    }
    if(index===2 || next.index===2) set(deepCurrent.sweep.frequency,290+65*Math.sin(now*.9),.28);
    if(index===3 || next.index===3) set(sand.level.gain,.34+.16*Math.sin(now*2.15)+.09*Math.sin(now*.72),.16);
    if(currentAmbience===5 || nextAmbience===5) set(breeze.level.gain,.32+.09*Math.sin(now*.86),.35);
    const speed=Math.min(run.speed/108,1.1);
    const underwater=index===2 ? Math.max(0,Math.min(1,(19-(run.height??0))/8)) :
      run.transition?.kind==="dive" ? Math.min(1,run.transition.time/run.transition.duration) :
      run.transition?.wasDive ? 1 : 0;
    const submerged=gain=>1-underwater*gain;
    const engineRunning=racing && !cinematic;
    const sampleTime=now-engine.previousTime;
    const acceleration=engineRunning && sampleTime>0 && sampleTime<.16
      ? (run.speed-engine.previousSpeed)/sampleTime : 0;
    engine.previousSpeed=run.speed;
    engine.previousTime=now;
    const load=engineRunning && run.countdown<=0 && !run.airborne
      ? Math.max(.12,Math.min(1,.57+acceleration/72)) : .12;
    engine.load+=(load-engine.load)*.24;

    const gearStart=[0,16,29,44,63,84];
    const gearEnd=[16,29,44,63,84,119];
    let gear=gearStart.length-1;
    while(gear>0 && run.speed<gearStart[gear]) gear--;
    const gearProgress=Math.max(0,Math.min(1,(run.speed-gearStart[gear])/(gearEnd[gear]-gearStart[gear])));
    const rev=gear===0 ? 33+gearProgress*109 : 91+gearProgress*51;
    const firingRate=rev+(run.drift ? 6 : 0);
    set(engine.firing.frequency,firingRate,.10);
    set(engine.rumble.frequency,firingRate*.5,.10);
    set(engine.texture.sweep.frequency,110+firingRate*.82,.16);
    set(engine.texture.level.gain,.016+engine.load*.039,.15);
    set(engine.low.frequency,(175+rev*2.1+engine.load*135)*Math.max(.19,submerged(.68)),.17);
    const mapGain=quiet ? .29 : index===7 ? .18 : 1;
    const motorGain=(.019+.016*speed+.026*engine.load)*mapGain*submerged(.75);
    set(engine.level.gain,engineRunning ? motorGain : 0,.22);
    set(road.level.gain,racing && !run.airborne && !quiet ? speed*.16*Math.max(0,submerged(.64)) : 0);
    set(tires.level.gain,racing && !cinematic && run.drift && !run.airborne ?
      (.012+speed*.018)*(quiet ? .58 : 1)*Math.max(.01,submerged(.70)) : 0,.14);
    set(tires.sweep.frequency,(360+speed*220)*Math.max(.28,submerged(.54)));
    if(!racing) { lastTick=-1; return; }
    const tick=Math.max(0,Math.ceil(run.countdown));
    if(tick!==lastTick && (tick>0 || lastTick>0)) play("count",tick);
    lastTick=tick;
    if(index!==lastMap) {
      lastMap=index;
      nextAccent=now+(index===6 ? .3 : .65);
    }
    if(!course.chapterTwo && index!==8 && tick===0 && now>=nextAccent) {
      if(!muted) accent(index,fraction);
      nextAccent=now+[2.4,2.8,3.5,2.2,4.4,20,5.3,3.8][index]+Math.random()*1.35;
    }
  }

  control.onclick=()=>{
    muted=!muted;
    mainlineSelect.muted=muted;
    if(muted) {
      menuMusic?.pause();
      musicPrompt.hidden=true;
    }
    else resumeMenuMusic();
    label();
    try { localStorage.setItem("apex-dream-muted",String(muted)); } catch {}
    if(!muted) {
      unlock();
      for(const {playing,media} of courseMusic) {
        if(playing && media.paused && !media.ended) media.play().catch(()=>{});
      }
    }
    if(context) set(master.gain,muted ? 0 : .71);
  };
  homeControl.onclick=control.onclick;
  if(!Audio) control.hidden=homeControl.hidden=true;
  function finishMainlineSelect() {
    waitingForMainlineMusic=false;
    resumeMenuMusic();
  }

  function playMainlineSelect() {
    if(muted) return;
    waitingForMainlineMusic=true;
    mainlineSelect.currentTime=0;
    mainlineSelect.play().catch(finishMainlineSelect);
  }

  function resumeMenuMusic() {
    if(menuMusic===mainlineMusic && waitingForMainlineMusic) return;
    if(muted || !menuMusic?.paused) return;
    const track=menuMusic;
    track.play().then(()=>{
      if(track===menuMusic) musicPrompt.hidden=true;
    }).catch(error=>{
      if(track===homeMusic && track===menuMusic && !muted && error.name==="NotAllowedError") {
        musicPrompt.hidden=false;
      }
    });
  }

  const musicPrompt=document.getElementById("home-music-start");
  musicPrompt.onclick=resumeMenuMusic;

  function setMenuMusic(screen) {
    const next=screen==="mainline" ? mainlineMusic : screen==="home" ? homeMusic : null;
    if(next!==mainlineMusic && waitingForMainlineMusic) {
      waitingForMainlineMusic=false;
      mainlineSelect.pause();
    }
    if(menuMusic===next) return;
    if(menuMusic) {
      menuMusic.pause();
      menuMusic.currentTime=0;
    }
    musicPrompt.hidden=true;
    menuMusic=next;
    resumeMenuMusic();
  }

  // Browsers can defer audible playback until the first interaction.
  window.addEventListener("click",resumeMenuMusic);
  window.addEventListener("keydown",resumeMenuMusic);
  return {unlock,update,play,pauseCourseMusic,resetCourseMusic,errorClock,playMainlineSelect,setMenuMusic};
})();
