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
    {index:5,media:new window.Audio("fortress-music.mp3?v=d1a6e18adf"),volume:.48,loop:true,playing:false,softFade:true},
    {index:0,media:new window.Audio("neon-city-race.mp3?v=b2ec9fcd3f"),volume:.50,loop:true,playing:false,softFade:true},
    {index:"practice",media:new window.Audio("city-music.mp3"),volume:.50,loop:true,playing:false},
    {index:1,media:new window.Audio("windmill-music.mp3?v=fc66e4e082"),volume:.50,loop:true,playing:false,softFade:true},
    {index:3,media:new window.Audio("glacier-music.mp3"),volume:.58,loop:true,playing:false},
    {index:8,media:new window.Audio("lost-time.mp3"),volume:.56,loop:false,playing:false},
    {index:6,media:new window.Audio("launch-music.mp3"),volume:.50,loop:false,playing:false}
  ];
  for(const {media,loop,softFade} of courseMusic) {
    media.preload=softFade ? "metadata" : "auto";
    media.loop=loop;
    media.volume=0;
  }
  let musicLevel=1;
  function courseMusicLevel(soundtrack) {
    const gain=soundtrack.envelope||0;
    if(!soundtrack.softFade)return gain*musicLevel;
    const progress=gain/soundtrack.volume;
    return musicLevel*gain*progress*(3-2*progress);
  }
  function setMusicVolume(fraction) {
    if(!Number.isFinite(fraction))return;
    // 80% preserves the authored mix and leaves room to turn it up.
    musicLevel=Math.max(0,Math.min(1,fraction))/.8;
    homeMusic.volume=mainlineMusic.volume=.36*musicLevel;
    for(const track of courseMusic) track.media.volume=courseMusicLevel(track);
    const ending=document.getElementById("ending-music");
    if(ending) ending.volume=Math.min(1,musicLevel);
  }
  const errorSoundtrack=courseMusic.find(soundtrack=>soundtrack.index===8);

  const fortressSoundtrack=courseMusic.find(track=>track.index===5);
  function fortressClock(){
    const {media,playing,failed}=fortressSoundtrack;
    return playing && !failed && !media.error && !media.paused && Number.isFinite(media.currentTime) ? media.currentTime : null;
  }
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
    fortressSoundtrack.failed=false;
    for(const track of courseMusic) {
      track.envelope=0;
      const media=track.media;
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
    control.textContent=muted ? raceText("声音关") : raceText("声音开");
    control.setAttribute("aria-pressed",String(!muted));
    homeControl.textContent=control.textContent;
    homeControl.setAttribute("aria-checked",String(!muted));
  };
  document.addEventListener("race-language",label);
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

  // Motor volume is independent of the shared effects and music buses.
  // Keep the saved drift slider and reserve headroom when the two effects overlap.
  const drivingFxPeak=.65;
  let engineVolume=.65, drivingFxVolume=.8, drivingFxBus, jet, jetStart;
  function setDriftVolume(fraction) {
    if(!Number.isFinite(fraction)) return;
    drivingFxVolume=Math.max(0,Math.min(1,fraction));
    if(drivingFxBus) set(drivingFxBus.gain,drivingFxVolume*drivingFxPeak,.025);
  }
  const gearEdges=[0,16,29,44,63,84,119];
  function setEngineVolume(fraction) {
    if(!Number.isFinite(fraction)) return;
    engineVolume=Math.max(0,Math.min(1,fraction));
    if(engine) set(engine.volume.gain,engineVolume,.025);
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
      const volume=gain(effects,engineVolume);
      const level=gain(volume);
      const low=filter(level,"lowpass",330,.64);
      const exhaust=filter(low,"highpass",33,.64);
      const firing=oscillator(exhaust,"sine",36);
      // Uneven combustion pulses, a half-speed exhaust note and intake noise.
      firing.setPeriodicWave(context.createPeriodicWave(
        new Float32Array([0,.72,.38,.24,.09,.078,.049,.023]),
        new Float32Array([0,0,-.13,.10,.042,-.031,.019,0])
      ));
      const rumble=oscillator(gain(exhaust,.29),"triangle",18);
      const texture=bed(exhaust,"bandpass",230,0,.83);
      firing.start();
      rumble.start();
      engine={volume,level,low,firing,rumble,texture,previousSpeed:0,previousTime:0,load:0,gear:0,shiftAt:-1};
      road=bed(effects,"lowpass",760,0);
      // Both tire layers are streamed continuously, including rapid drift taps.
      drivingFxBus=gain(effects,drivingFxVolume*drivingFxPeak);
      tires=bed(drivingFxBus,"bandpass",640,0,.90);
      tires.scrub=bed(drivingFxBus,"bandpass",1350,0,6.5);
      jet=bed(drivingFxBus,"bandpass",870,0,.84);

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
    if(event==="turboCut") {
      if(jetStart)set(jetStart.gain,0,.009);
      if(jet)set(jet.level.gain,0,.009);
      return;
    }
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
    } else if(event==="rampLift") {
      burst(315,1200,.26,.19*amount,"bandpass");
      sweep(107,59,.23,.102*amount,"sine");
    } else if(event==="land") {
      burst(1400,370,.145,.14*amount,"bandpass",effects,.025);
      burst(185,60,.25,.51*amount);
      sweep(77,32,.24,.21*amount);
    } else if(event==="splash") {
      burst(2600,260,1.12,.75,"lowpass");
      sweep(120,45,.67,.19);
    } else if(event==="turboJet") {
      // Bypass valve crack, impeller spin-up and a falling pressure whistle.
      // Give each burst its own envelope. A rapid restart must not
      // bring back the delayed whistle from the interrupted charge.
      jetStart=gain(drivingFxBus,1.32);
      burst(3900,1450,.22,.245,"bandpass",jetStart);
      sweep(127,228,.39,.115,"triangle",jetStart);
      burst(720,2600,.56,.30,"bandpass",jetStart,.025);
      sweep(865,446,.44,.042,"sine",jetStart,.17);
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
    const soundtrackIndex=run.practice ? "practice" : course.chapterTwo ? -1 : course.index>=9 ? 0 : course.index;
    const leaving=transition && transition.kind!=="fortressIntro";
    const outgoing=courseMusic.some(track=>track.index!==soundtrackIndex && track.envelope>0);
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
      const previous=soundtrack.envelope||0;
      const envelope=wanted ? Math.min(volume,previous+volume*dt/1.1) :
        Math.max(0,previous-volume*dt/1.45);
      soundtrack.envelope=envelope;
      const level=courseMusicLevel(soundtrack);
      if(media.volume!==level) media.volume=level;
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
    const custom=window.dreamMusic?.update(dreamPlaying,muted,inDream,(run.memory?.rate ?? 1)*run.speedScale,dreamGain*musicLevel);
    if(!context || context.state!=="running") return;
    const now=context.currentTime;
    if(now-lastUpdate<.032) return;
    lastUpdate=now;
    const dream=course.index===7 || run.transition?.kind==="coreFall";
    const fall=run.transition?.kind==="coreFall" ? Math.max(0,Math.min(1,run.transition.time/2.6)) : 0;
    set(effects.gain,(dream ? .5 : 1)*(1-fall),dream ? .18 : .48);
    playCanon(now,dreamPlaying && !custom,dreamGain*musicLevel);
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
    const engineRunning=racing && !cinematic && !document.hidden;
    const sampleTime=now-engine.previousTime;
    const acceleration=engineRunning && sampleTime>0 && sampleTime<.16
      ? (run.speed-engine.previousSpeed)/sampleTime : 0;
    engine.previousSpeed=run.speed;
    engine.previousTime=now;
    const driving=engineRunning && run.countdown<=0 && !run.airborne;
    const boost=run.quickTurbo?.remaining>0;
    // Follow game state instead of a real-time timer, so pausing or exiting
    // cuts the sustained jet even during the last second of a boost.
    const spraying=boost && engineRunning && !run.transition && run.countdown<=0;
    const jetGain=.148;
    set(jet.level.gain,spraying ? jetGain*submerged(.60) : 0,spraying ? .072 : .032);
    if(spraying) {
      const pitch=1080+245*speed;
      set(jet.sweep.frequency,pitch*(1+.09*Math.sin(now*14))*submerged(.52),.048);
    }
    const load=driving ? boost ? 1 : Math.max(.12,Math.min(1,.54+acceleration/64)) : .12;
    engine.load+=(load-engine.load)*(1-Math.exp(-sampleTime*9));

    // Slightly stagger shift points to avoid rapid up/down shifts near a threshold.
    let gear=engine.gear;
    while(gear<gearEdges.length-2 && run.speed>=gearEdges[gear+1]) gear++;
    while(gear>0 && run.speed<gearEdges[gear]-2) gear--;
    if(gear!==engine.gear && driving && !boost) engine.shiftAt=now;
    engine.gear=gear;
    const shift=Math.max(0,1-(now-engine.shiftAt)/.14);
    const progress=Math.max(0,Math.min(1,(run.speed-gearEdges[gear])/(gearEdges[gear+1]-gearEdges[gear])));
    const rev=gear===0 ? 38+progress*123 : 104+progress*57;
    const slip=driving && run.drift ? Math.min(1,Math.abs(Math.sin(run.heading-run.velocityHeading))*2.7) : 0;
    const firingRate=rev+slip*12+engine.load*7+Math.sin(now*11)*.75;
    set(engine.firing.frequency,firingRate,.068);
    set(engine.rumble.frequency,firingRate*.5,.068);
    set(engine.texture.sweep.frequency,150+firingRate*2.25,.09);
    set(engine.texture.level.gain,.16+engine.load*.39,.10);
    set(engine.low.frequency,(172+rev*2.65+engine.load*295)*submerged(.68),.11);
    const mapGain=quiet ? .52 : index===7 ? .23 : 1;
    const motorGain=(.052+.044*speed+.077*engine.load)*(1-shift*.36)*mapGain*submerged(.75);
    set(engine.level.gain,engineRunning ? motorGain : 0,engineRunning ? .062 : .026);
    const inFlight=engineRunning && run.airborne && run.flightPace && !run.transition;
    const airSpeed=inFlight ? (.12+.08*speed)*submerged(.72) : 0;
    set(road.sweep.frequency,inFlight ? 1260+Math.min(620,Math.max(0,-run.verticalSpeed*25)) : 760,.094);
    set(road.level.gain,inFlight ? airSpeed : racing && !run.airborne && !quiet ? speed*.16*Math.max(0,submerged(.64)) : 0);

    // Rubber hiss builds with speed, with a narrower squeal at high slip angles.
    const skid=slip>0 ? (.17+.83*slip)*(.36+.64*speed)*(quiet ? .68 : 1)*submerged(.70) : 0;
    const fade=skid ? .037 : driving ? .095 : .025;
    set(tires.level.gain,.49*skid,fade);
    set(tires.sweep.frequency,(440+speed*340+slip*190)*submerged(.54),.06);
    set(tires.scrub.level.gain,.50*skid*slip,fade);
    set(tires.scrub.sweep.frequency,(840+speed*285+slip*420+34*Math.sin(now*27))*submerged(.54),.035);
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
  document.addEventListener("visibilitychange",()=>{
    // A hidden tab stops rendering before the paused mix can run.
    if(!document.hidden || !engine) return;
    for(const bus of [engine,tires,tires.scrub,road,jet]) set(bus.level.gain,0,.025);
  });
  return {setMusicVolume,setEngineVolume,setDriftVolume,unlock,update,play,pauseCourseMusic,resetCourseMusic,errorClock,fortressClock,playMainlineSelect,setMenuMusic};
})();
