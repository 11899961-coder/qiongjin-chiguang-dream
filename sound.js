"use strict";

const raceSound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context, master, effects, ambience, noise, engine, road, tires, maps, waves, windmill, deepCurrent, sand, breeze;
  let musicBus, activeCue, musicVolume, musicStep=0, nextBeat=0;
  let scoreVoices, musicOutput;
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
      musicOutput=context.createDynamicsCompressor();
      musicOutput.threshold.value=-8;
      musicOutput.knee.value=8;
      musicOutput.ratio.value=5;
      musicOutput.connect(master);
      scoreVoices={
        pluck:context.createPeriodicWave(new Float32Array(6),
          new Float32Array([0,1,.38,.08,.13,.03])),
        glass:context.createPeriodicWave(new Float32Array(9),
          new Float32Array([0,1,0,.18,0,.06,0,.13,.04])),
        keys:context.createPeriodicWave(new Float32Array(7),
          new Float32Array([0,1,.24,.09,.035,.025,.014])),
        strings:context.createPeriodicWave(new Float32Array(8),
          new Float32Array([0,1,.36,.24,.14,.095,.065,.04])),
        horns:context.createPeriodicWave(new Float32Array(7),
          new Float32Array([0,1,.57,.35,.12,.05,.027])),
        choir:context.createPeriodicWave(new Float32Array(9),
          new Float32Array([0,1,.19,.10,.31,.16,.05,.015,.01]))
      };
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

  // Each row voices one bar: bass, two inner voices, and a color tone.
  const openChords=[[45,60,64,71],[41,57,64,67],[48,59,64,67],[43,57,62,69],
    [45,60,65,72],[38,57,60,64],[41,60,64,69],[43,59,62,67]];
  const darkChords=[[45,60,64,70],[46,58,61,65],[41,56,60,66],[40,56,62,65],
    [45,57,63,67],[42,57,60,66],[41,56,62,65],[40,56,62,68]];
  const resolvedChords=[[48,59,64,67],[43,57,62,69],[45,60,64,71],[41,57,60,64],
    [38,57,60,64],[43,59,62,69],[48,59,64,67],[48,60,64,72]];
  // Motif of the journey, with the gaps written into the melody.
  const melody=[[null,76,71,72],[null,69,67,null],[74,null,76,79],[74,71,null,69],
    [null,77,72,76],[null,74,69,72],[76,null,81,79],[74,71,67,null]];
  const ascentMelody=[[69,null,72,76],[77,null,76,null],[79,81,null,84],[83,null,79,null],
    [81,76,77,null],[74,null,77,76],[72,76,81,84],[83,79,74,null]];
  const resolvedAscent=[[67,null,72,76],[74,null,76,79],[81,79,76,null],[77,null,72,69],
    [74,77,null,81],[79,null,74,71],[76,79,null,84],[84,null,null,null]];
  const homeChords=[[38,57,64,65],[46,57,62,65],[41,57,60,67],[48,55,62,64],
    [43,58,62,69],[46,57,62,65],[45,55,61,64],[38,57,64,65]];
  const homeTheme=[[null,69,74,null],[72,null,77,76],[72,67,null,69],[null,64,67,null],
    [null,69,74,null],[77,null,81,79],[76,73,null,76],[74,null,null,null]];
  const homeClimax=[[69,74,81,null],[79,null,77,74],[76,null,84,81],[79,76,null,72],
    [74,79,86,null],[81,null,77,74],[76,79,null,73],[74,null,null,null]];
  const selectHarmonies={
    C:[36,55,64,71],
    Am:[45,55,60,64],
    F:[41,57,60,64],
    G:[43,57,62,71]
  };
  const selectChords=["C","Am","F","G","C","G","Am","F",
    "C","Am","F","G","C","F","G","C"].map(name=>selectHarmonies[name]);
  const selectTheme=[[null,76,79,null],[81,null,76,72],[null,77,76,72],[74,null,71,null],
    [76,null,72,67],[null,71,74,null],[76,72,69,null],[72,null,69,null],
    [null,76,79,81],[84,null,83,79],[81,77,null,76],[74,null,71,null],
    [76,null,79,72],[81,null,77,76],[74,71,null,67],[72,null,null,null]];
  const hall=new Set(["home","story","launch","stars","recovery","fortress","collapse","ending"]);
  const cues={
    home:{bpm:66,chords:homeChords,voice:"keys",lead:.087,pulse:"sparse"},
    select:{bpm:62,chords:selectChords,voice:"keys",lead:.080,pulse:"sparse",hold:2.5},
    story:{bpm:66,chords:darkChords,voice:"sine",lead:.041,pulse:"sparse"},
    city:{bpm:114,chords:openChords,voice:"triangle",lead:.055,pulse:"drive"},
    fields:{bpm:96,chords:resolvedChords,voice:"sine",lead:.068,pulse:"gentle"},
    ocean:{bpm:74,chords:openChords,voice:"sine",lead:.057,pulse:"sparse"},
    glacier:{bpm:92,chords:openChords,voice:"sine",lead:.059,pulse:"gentle",octave:12},
    launch:{bpm:128,chords:openChords,voice:"triangle",lead:.062,pulse:"drive"},
    stars:{bpm:108,chords:resolvedChords,voice:"triangle",lead:.060,pulse:"drive"},
    fracture:{bpm:122,chords:darkChords,voice:"triangle",lead:.034,pulse:"drive"},
    recovery:{bpm:78,chords:resolvedChords,voice:"sine",lead:.065,pulse:"sparse"},
    fortress:{bpm:138,chords:openChords,voice:"triangle",lead:.075,pulse:"drive"},
    collapse:{bpm:64,chords:darkChords,voice:"sine",lead:.052,pulse:"sparse"},
    dream:{bpm:71,chords:resolvedChords,voice:"sine",lead:.064,pulse:"sparse"},
    ending:{bpm:76,chords:resolvedChords,voice:"sine",lead:.079,pulse:"gentle"},
    shanghai:{bpm:124,chords:openChords,lead:.065,pulse:"drive"},
    beijing:{bpm:98,chords:resolvedChords,lead:.075,pulse:"gentle"}
  };
  // Drum hits are placed on the eight eighth-note positions of a bar.
  const drums={
    electronic:{kick:[0,3,4,6],snare:[2,6],hat:[1,3,5,7],body:[100,45,.24,.24]},
    launch:{kick:[0,2,4,6],snare:[2,6],hat:[1,3,5,7],body:[118,42,.30,.26]},
    taiko:{kick:[0,3,4,7],snare:[4],hat:[],body:[108,42,.41,.29]},
    fracture:{kick:[0,3,5],snare:[3,7],hat:[1,6],body:[82,35,.28,.21]},
    club:{kick:[0,2,4,6],snare:[2,6],hat:[1,3,5,7],body:[122,48,.23,.27]},
    ceremonial:{kick:[0,4],snare:[6],hat:[],body:[91,48,.39,.24]}
  };
  const arrangements={
    home:{theme:homeTheme,climaxTheme:homeClimax},
    select:{theme:selectTheme},
    city:{voice:"triangle",drums:"electronic",theme:[[76,null,79,72],[74,72,null,69],[76,79,81,null],[79,null,74,71]]},
    fields:{voice:"pluck",theme:[[72,76,79,null],[74,71,67,null],[69,72,76,72],[77,76,69,null]]},
    ocean:{voice:"sine",theme:[[null,64,null,71],[null,null,69,null],[67,null,null,72],[null,74,null,67]]},
    glacier:{voice:"glass",theme:[[72,null,76,71],[69,null,76,null],[79,76,null,71],[74,null,69,null]]},
    stars:{voice:"choir",theme:[[67,null,72,76],[74,null,79,null],[76,79,84,null],[81,null,77,null]]},
    launch:{voice:"horns",drums:"launch",theme:[[69,72,76,72],[77,76,72,null],[79,76,84,79],[83,79,74,null]]},
    fortress:{voice:"horns",drums:"taiko",theme:[[69,72,76,81],[77,null,84,81],[79,84,88,86],[83,79,86,null]]},
    dream:{voice:"keys",theme:[[76,null,72,null],[74,null,71,null],[72,76,null,null],[69,null,65,null]]},
    fracture:{voice:"triangle",drums:"fracture",theme:[[69,null,70,76],[73,70,null,65],[66,null,72,68],[65,62,null,68]]},
    shanghai:{voice:"glass",drums:"club",theme:[[76,71,72,76],[79,76,72,null],[76,79,84,83],[81,79,74,null]]},
    beijing:{voice:"pluck",drums:"ceremonial",theme:[[67,72,74,76],[79,76,74,null],[72,74,76,79],[81,79,76,72]]}
  };
  const courseCues=["city","fields","ocean","glacier","stars","fortress","launch","dream","fracture","shanghai","beijing"];

  function playScoreDrums(pattern,pulse,at,intensity) {
    const delay=at-context.currentTime;
    const [start,end,length,volume]=pattern.body;
    if(pattern.kick.includes(pulse)) {
      sweep(start,end,length,volume*intensity,"sine",musicBus,delay);
    }
    if(pattern.snare.includes(pulse)) {
      burst(2480,570,.14,.099*intensity,"bandpass",musicBus,delay);
      sweep(192,118,.10,.051*intensity,"triangle",musicBus,delay);
    }
    if(pattern.hat.includes(pulse)) {
      burst(7800,3900,.054,.039*intensity,"highpass",musicBus,delay);
    }
  }

  function musicNote(note,at,volume,duration,type="sine",attack=.025) {
    const level=gain(musicBus);
    const voice=oscillator(level,scoreVoices[type] ? "sine" : type,440*2**((note-69)/12));
    if(scoreVoices[type]) voice.setPeriodicWave(scoreVoices[type]);
    level.gain.setValueAtTime(.0001,at);
    level.gain.exponentialRampToValueAtTime(volume,at+attack);
    level.gain.exponentialRampToValueAtTime(volume*.54,at+duration*.47);
    level.gain.exponentialRampToValueAtTime(.0001,at+duration);
    voice.start(at);
    voice.stop(at+duration);
    voice.onended=()=>{voice.disconnect();level.disconnect();};
  }

  function updateMusic(id,volume=1) {
    if(!context || context.state!=="running") return;
    const now=context.currentTime;
    if(activeCue!==id) {
      if(musicBus) {
        const previous=musicBus;
        previous.gain.cancelScheduledValues(now);
        set(previous.gain,0,.26);
        setTimeout(()=>previous.disconnect(),1700);
      }
      activeCue=id;
      musicBus=id ? gain(musicOutput) : null;
      musicVolume=undefined;
      musicStep=0;
      nextBeat=now+.035;
    }
    if(!musicBus) return;
    if(musicVolume!==volume) {
      musicVolume=volume;
      musicBus.gain.cancelScheduledValues(now);
      set(musicBus.gain,1.32*volume,.28);
    }
    if(muted || document.hidden) {
      nextBeat=now+.035;
      return;
    }
    const cue=cues[id];
    const arrangement=arrangements[id];
    const drumPattern=drums[arrangement?.drums];
    const beat=60/cue.bpm;
    if(nextBeat<now) nextBeat=now+.02;
    while(nextBeat<now+.12) {
      const phraseBar=Math.floor(musicStep/8)%16;
      const bar=phraseBar%8;
      const pulse=musicStep%8;
      const [bass,third,fifth,color]=cue.chords[phraseBar%cue.chords.length];
      const driving=cue.pulse==="drive";
      const sparse=cue.pulse==="sparse";
      const orchestral=hall.has(id);
      const rising=phraseBar>=4;
      const climax=phraseBar>=8 && phraseBar<15;
      const intensity=climax ? 1 : rising ? .74 : .50;
      if(pulse===0) {
        musicNote(bass-12,nextBeat,.105*intensity,beat*4.16,"sine",.15);
        musicNote(third,nextBeat,.051*intensity,beat*4.15,"strings",beat*.58);
        musicNote(color,nextBeat+.041,.041*intensity,beat*4.04,"strings",beat*.76);
        if(orchestral) {
          musicNote(fifth,nextBeat+.06,.038*intensity,beat*4.19,"choir",beat*.97);
          musicNote(bass,nextBeat,.047*intensity,beat*4.12,"choir",beat*.71);
        }
        if(orchestral && (climax || phraseBar===0 && id==="fortress")) {
          musicNote(bass,nextBeat,.075,beat*2.9,"horns",.11);
          musicNote(fifth-12,nextBeat+.028,.048,beat*2.7,"horns",.16);
        }
      }
      if(driving && (pulse===0 || pulse===3 || pulse===4 || pulse===6)) {
        musicNote(bass-12,nextBeat,.139*intensity,beat*.52,"triangle",.012);
      }
      if(drumPattern) {
        playScoreDrums(drumPattern,pulse,nextBeat,.40+.60*intensity);
      } else if(orchestral && climax && pulse===0) {
        sweep(96,39,.33,.16,"sine",musicBus,nextBeat-now);
      }
      if(orchestral && phraseBar===8 && pulse===0) {
        burst(5700,670,1.65,.082,"highpass",musicBus,nextBeat-now);
      }
      if(!sparse || pulse===2 || pulse===6) {
        const arpeggio=[fifth,color,third,fifth,color,fifth,third,color];
        const accompaniment=driving && climax ? "strings" : "sine";
        musicNote(arpeggio[pulse]+12,nextBeat,.039*intensity,beat*.91,accompaniment);
      }
      const highTheme=cue.chords===resolvedChords ? resolvedAscent : ascentMelody;
      const phrase=climax ? arrangement?.climaxTheme ?? arrangement?.theme ?? highTheme :
        arrangement?.theme ?? melody;
      const lead=phrase[phraseBar%phrase.length][pulse/2];
      if(lead!==null && lead!==undefined) {
        const pitch=lead+(cue.octave ?? 0)+(climax && arrangement && !sparse && bar>=6 ? 12 : 0);
        const leadVoice=arrangement?.voice ?? (orchestral && climax ? "horns" : cue.voice);
        const hold=cue.hold ?? (leadVoice==="pluck" ? .88 : orchestral && climax ? 2.1 : 1.55);
        musicNote(pitch,nextBeat,cue.lead*intensity,beat*hold,leadVoice,.065);
        musicNote(pitch,nextBeat+beat*.68,cue.lead*.23*intensity,beat*1.5,"sine");
        if(orchestral && climax) {
          musicNote(pitch-12,nextBeat+.032,cue.lead*.59,beat*hold,"strings",.16);
          musicNote(pitch,nextBeat+beat*1.37,cue.lead*.11,beat*1.5,"sine");
        }
      }
      nextBeat+=beat/2;
      musicStep++;
    }
  }

  function update(course,next,run,state) {
    const racing=state==="race";
    const transition=run.transition?.kind;
    if(racing) {
      const cutscene={lostTime:"fracture",errorReveal:"fracture",fortressExit:"recovery",
        fortressIntro:"fortress",coreFall:"collapse"};
      const cue=cutscene[transition] ?? (course.chapterTwo ? "story" : courseCues[course.index]);
      const fading=["arrival","dive","racePortal"].includes(transition);
      updateMusic(cue,fading ? .55 : run.countdown>0 ? .70 : 1);
    } else if(state!=="menu") {
      updateMusic(state==="ending" ? "ending" : state==="errorFailure" ? "collapse" : activeCue ?? null,
        state==="pause" ? .22 : 1);
    }
    if(!context || context.state!=="running") return;
    const now=context.currentTime;
    if(now-lastUpdate<.032) return;
    lastUpdate=now;
    const dream=course.index===7 || run.transition?.kind==="coreFall";
    const fall=run.transition?.kind==="coreFall" ? Math.max(0,Math.min(1,run.transition.time/2.6)) : 0;
    set(effects.gain,(dream ? .5 : 1)*(1-fall),dream ? .18 : .48);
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
    if(!course.chapterTwo && !transition && index!==8 && tick===0 && now>=nextAccent) {
      if(!muted) accent(index,fraction);
      nextAccent=now+[2.4,2.8,3.5,2.2,4.4,20,5.3,3.8][index]+Math.random()*1.35;
    }
  }

  control.onclick=()=>{
    muted=!muted;
    label();
    try { localStorage.setItem("apex-dream-muted",String(muted)); } catch {}
    if(!muted) unlock();
    if(context) set(master.gain,muted ? 0 : .71);
  };
  homeControl.onclick=control.onclick;
  if(!Audio) control.hidden=homeControl.hidden=true;
  // A user gesture may be required before the browser will let Web Audio play.
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden) updateMusic(null);
  });
  document.addEventListener("pointerdown",unlock);
  document.addEventListener("keydown",unlock);
  document.addEventListener("click",event=>{
    const button=event.target.closest?.("button, summary, #story, #error-failure");
    if(!button || button.disabled || button.closest("#mobile-controls")) return;
    unlock();
    if(muted || !context) return;
    if(button.id==="story-start") {
      sweep(412,520,.13,.13,"sine",master);
      sweep(620,782,.22,.085,"sine",master,.055);
    } else {
      sweep(710,530,.065,.073,"sine",master);
      sweep(1260,1410,.09,.036,"sine",master,.024);
    }
  },true);
  return {unlock,update,updateMusic,play};
})();
