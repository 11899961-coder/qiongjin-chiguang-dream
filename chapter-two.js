"use strict";

chapterTwo=(()=>{
  const levels=[
    ["残墟风驿","余烬启程","原野边缘","#526949",1,[420,6,520,-1,460,6,530,-1,620],
      "极光落幕，穹顶倾塌。天光重临荒原，世人以为浩劫已终。可要塞只是一座表层终端。爆炸唤醒了深埋世界底层的天枢锁网，山河正在自行改写。你望向风车原野，终端噪声骤起，草皮从视野中闪过。你回到车内，引擎重新点火。",
      "废墟终端日志。极光圣土计划只是表层枷锁。",
      "残骸日志已取得。终端标记原野深处的异常信号点，风卷着碎金属掠过战车，风车群传来低鸣。",
      "获取残骸数据日志"],
    ["乱风轮原","风序崩坏","错位原野","#536c52",1,[390,1,400,-6,460,2,350,-1,440,1,540],
      "镜头扫过风车原野。有的风轮逆转，有的静止。草木在枯黄与新绿间反复切换，车载雷达突然标出大片空间异常。",
      "追踪空间波动。世界修正程序正在改写大地。",
      "信号点已抵达。一道微光裂隙映出失真裂隙里的无尽公路，随即闭合。你调头驶向峡谷。",
      "穿过错乱风车群，抵达信号点"],
    ["镜影裂谷","幻途窥影","镜面峡谷","#69566e",3,[360,2,355,-1,360,4,410,-2,380,3,360,-1,490],
      "镜面裂隙照见旧都会、崩塌的穹顶，以及仍在无尽公路上徘徊的车手。",
      "每一道镜影都通向另一场失败。天枢锁网覆盖了整片大地。",
      "裂隙收敛。终端解析出锁网分区图，数座隐秘浮空枢纽现出坐标。",
      "穿过裂谷，取得锁网分区资料"],
    ["锈轨断层","浮轨断章","废弃铁路","#785c4c",6,[400,1,420,-2,440,6,490,-4,470,2,410,-6,550],
      "旧铁轨折离地面，货运车厢悬在裂谷上方。终端记录表明，穹顶只是众多浮空枢纽之一。",
      "旧轨指向云端。仍有次级枢纽在运转。",
      "第一座次级枢纽的地面基座已锁定。坐标投射在挡风玻璃上。",
      "跨越断层，锁定次级枢纽"],
    ["灰霭隘口","雾隘逐锋","雾中山地","#555c62",3,[330,2,270,-4,325,3,300,-2,315,4,290,-2,340,3,510],
      "灰雾漫过山脊，旧哨塔忽隐忽现。警报响起，锁网防御载具正在靠近。",
      "锁网已将你判定为异常变量。防御巡逻车正在追击。",
      "追兵在雾的边缘停下，雷达仍显示更多待命单位。巨型支架从云层垂下，垂云基座就在眼前。",
      "甩开追兵，抵达基座"],
    ["垂云基座","云基叩门","云端基座","#515a79",5,[245,4,240,4,242,4,248,4,256,4,264,4,280,4,310,4,480],
      "金属支架刺入云层，层叠的平台映出程序流光。一阵低沉的广播嗡鸣从顶层传来。",
      "次级枢纽正在广播世界修正信号。地貌异变由此而起。",
      "你冲上顶层平台。枢纽就在云层之上，能量管路若隐若现。准备突进核心。",
      "冲上顶层，抵达枢纽入口"],
    ["次枢回响","枢音暂歇","次级枢纽","#444a75",4,[320,7,340,7,360,7,380,7,400,7,420,7,440,7,510],
      "战车冲入枢纽。悬浮管路交错延伸，复刻核心正向环形赛道释放脉冲。天际还有更大的云端结构。",
      "核心就在前方。避开脉冲，切断广播。",
      "核心破裂，管路相继爆开。终端完成最后一次下载。次级枢纽只是分支，主枢纽群仍在深空云海深处运转。",
      "躲开脉冲，撞碎次级核心"]
  ];
  const prologue=[
    "极光落幕，穹顶倾塌。你亲手击碎了高悬千年的云端桎梏，大地终于挣脱冰封般的禁锢，天光重临废土原野。",
    "世人皆以为终局已至，浩劫终结。可真正的枷锁，从来不是一座穹顶孤舟，不是一层极光屏障。",
    "穹顶的爆炸，只是撕开了虚假的安宁。深埋世界底层的天枢锁网程序被彻底唤醒。",
    "大地开始错位，时空开始紊乱，山河自我修正，世界正在以另一种方式，重启它的秩序。",
    "胜利只是一瞬。真正的灾难，自此，刚刚苏醒。",
    "接下来，你将穿越异变的原野、裂隙的时空、崩塌的旧轨，追猎潜藏云端的无数隐秘枢纽，在错乱的世界里，寻找真正的真相。"
  ];
  const base=11;
  const full=new Map(), shortened=new Map();
  let unlocked=false, progress=0, completed=false;
  try {
    const saved=JSON.parse(localStorage.getItem("apex-chapter-two")) || {};
    unlocked=saved.unlocked===true;
    progress=Number.isInteger(saved.progress) ? clamp(saved.progress,0,6) : 0;
    completed=saved.completed===true;
  } catch {}
  const back=el("chapter-two-back");
  const caption=el("chapter-two-caption");
  const save=()=>{
    try {localStorage.setItem("apex-chapter-two",JSON.stringify({unlocked,progress,completed}));} catch {}
  };

  function course(index,short) {
    const cache=short ? shortened : full;
    if(cache.has(index)) return cache.get(index);
    const stage=index-base;
    const [name,,,ground,visualIndex,route]=levels[stage];
    const length=[4300,4750,5200,5630,5950,6200,6500][stage];
    const elevation=stage===5 ? s=>s*.095 :
      stage===3 ? s=>18*Math.sin(s/92)+11*Math.sin(s/43) :
      stage===4 ? s=>18*Math.sin(s/132) : s=>3*Math.sin(s/103);
    const theme={chapterTwo:true,stage,name,ground,visualIndex,vistaIndex:[1,1,3,6,3,5,5][stage],route,elevation,relief:1.1,
      sky:["#798fba","#646a90","#36334c","#76646a","#666e7e","#354f77","#1b254c"][stage],
      horizon:["#d6c4a6","#c3bacd","#b7a2b2","#dfaa81","#bbc2c8","#aabbd9","#956fc1"][stage],
      tint:ground,road:stage===5 ? "#46566e" : "#424750",edge:stage>=5 ? "#88e5ff" : "#dd9d7d",area:levels[stage][2],
      fogDensity:stage===4 ? .003 : .00105};
    const result=makeTrack(theme,index,short ? Math.round(length/2) : length,false,short);
    if(stage===3) for(let s=310;s<result.length-250;s+=410) {
      for(let k=s;k<s+145;k++) {
        const x=(k-s)/145;
        result.points[k].y+=x<.3 ? 8*(x/.3)**2 : 8*(1-((x-.3)/.7)**2);
      }
      result.features.push({kind:"jump",start:s,span:145,lip:s+43});
    }
    cache.set(index,result);
    return result;
  }

  function updateMenu(active) {
    back.hidden=!active;
    caption.hidden=true;
  }
  function unlock() {
    unlocked=true;
    save();
  }
  function show() {
    if(!unlocked) return;
    showMapSelection(true);
    updateMenu(true);
    el("menu").classList.remove("signal-lost");
    el("map-selection-back").hidden=true;
    el("mainline-skip").hidden=true;
    el("home-settings").open=false;
    el("map-selection-title").textContent="第二章 · 残穹余响";
    el("tracks").replaceChildren(...levels.map(([name,achievement,area],stage)=>{
      const card=document.createElement("button");
      card.type="button";
      card.className="card";
      const offset=mainlineNodeOffsets[stage];
      const rise=mainlineNodeOffsets[stage+1]-offset;
      card.style.setProperty("--node-offset",offset+"px");
      card.style.setProperty("--link-width",Math.hypot(44,rise)+"px");
      card.style.setProperty("--link-angle",Math.atan2(rise,44)+"rad");
      if(stage>progress && !developerMode) {
        card.disabled=true;
        card.classList.add("locked-stage");
        card.innerHTML="<strong>密钥缺失</strong><small>未破译数据</small>";
      } else {
        card.style.setProperty("--tint",course(base+stage,shortMainline).tint);
        card.innerHTML="<small>"+area+"</small><strong>"+name+"</strong><span>"+achievement+"</span>";
        card.onclick=()=>launchMainline(base+stage,card);
        card.onpointerenter=card.onfocus=()=>{track=course(base+stage,shortMainline);};
      }
      return card;
    }));
  }
  back.onclick=showMenu;
  updateMenu(false);

  function begin() {
    run.chapterCheckpoint=0;
    run.chapterLog=false;
    run.chapterMirror=false;
    run.chapterHitAt=-Infinity;
    run.chapterPatrol=[];
    run.transition={kind:"chapterTwo",phase:"intro",time:0,
      duration:track.stage===0 ? (prologue.length+1)*7 : 7};
    el("eyebrow").textContent="残穹余响";
  }
  function advance(sequence) {
    if(sequence.time<sequence.duration) return;
    caption.hidden=true;
    if(sequence.phase==="intro") {
      run.transition=null;
      return;
    }
    const stage=track.stage;
    const stageReward=rewardGarageCoins(mainlineStageReward);
    if(stage===6) {
      completed=true;
      save();
      sound?.play("finish");
      state="chapterTwoResult";
      overlay("残穹余响", "次级枢纽已摧毁。主枢纽群仍在深空云海中运转。"+stageReward,[
        ["返回第二章",()=>{showMenu();show();}],["返回主界面",showMenu]
      ]);
      return;
    }
    const nextIndex=track.index+1;
    if(developerMode) start(nextIndex);
    else openGarageIntermission(track,levels[stage+1][0],stageReward,()=>start(nextIndex));
  }

  function hazard(id,from,to) {
    const step=Math.floor(to/id);
    return step>0 && from<step*id;
  }

  function drive(previous,dt) {
    const stage=track.stage;
    const ratio=run.s/track.length;
    if(!run.chapterLog && ratio>=.46) {
      run.chapterLog=true;
      run.chapterLogUntil=run.elapsed+6;
      sound?.play("routeConnected");
    }
    const zone=Math.floor(run.s/380);
    const local=run.s%380;
    const unstable=zone%2===1 && local<105;
    const manual=!run.autopilot && !run.assistDriving && run.speedScale===1;
    run.chapterMirror=stage===2 && unstable && Math.abs(run.lateral)>4.6 && manual;
    if(stage<=1 && manual && Math.cos(sceneTime*.7+zone)>-.1) {
      const drift=Math.sin(zone*9.7)*dt*(stage===0 ? 1.5 : 2.5);
      run.lateral=clamp(run.lateral+drift,-roadHalfWidth+.8,roadHalfWidth-.8);
    }
    if(stage<=3 && stage!==2 && unstable && Math.abs(run.lateral-(zone%4===1 ? 7 : -7))<2.2) {
      run.speed=Math.min(run.speed+8*dt,topSpeedLimit*run.speedScale);
    }
    if(stage===3 && hazard(410,previous-338,run.s-338) && run.airborne && Math.abs(run.lateral)<2) {
      impact(.85);
    }
    if(stage===4) {
      if(run.chapterPatrol.length===0 && run.elapsed>6) {
        run.chapterPatrol=[{s:Math.max(0,run.s-44),lane:-5,color:"#8799a4"},
          {s:Math.max(0,run.s-73),lane:6,color:"#b07180"}];
      }
      for(const [i,car] of run.chapterPatrol.entries()) {
        car.s=Math.min(track.length,car.s+dt*(i===0 ? 90 : 81)*vehicleSpeedFactor*run.speedScale);
        if(Math.abs(car.s-run.s)<5 && Math.abs(car.lane-run.lateral)<2.5 && manual) impact(.78);
      }
      if(unstable && manual) run.height+=Math.sin(sceneTime*2.6)*.7;
    }
    if(stage===5) {
      if(hazard(540,previous,run.s)) run.chapterCheckpoint=run.s;
      if(unstable && Math.abs(run.lateral)>9.2 && manual && run.curbSide) {
        run.s=run.chapterCheckpoint;
        const road=point(run.s);
        run.heading=run.velocityHeading=run.cameraHeading=road.h;
        run.height=road.y;
        run.speed=30*vehicleSpeedFactor;
        run.lateral=0;
        notice="坠入裂隙 · 已返回检查点";
        noticeTime=3;
      }
    }
    if(stage===6 && hazard(460,previous,run.s) && Math.abs(run.lateral)<4 && !run.airborne && manual) {
      impact(.67);
    }
    if(run.s<track.length) return;
    if(stage===6 && Math.abs(run.lateral)>5 && manual) {
      run.s=track.length-24;
      run.speed=25*vehicleSpeedFactor;
      warning="对准中央核心，撞击以切断广播";
      return;
    }
    run.speed=0;
    run.transition={kind:"chapterTwo",phase:"outro",time:0,duration:stage===6 ? 11 : 7};
    if(stage===6) sound?.play("fortressCollapse",.7);
    if(!developerMode && stage===progress && stage<6) {
      progress++;
      save();

    }
  }

  function impact(multiplier) {
    if(run.elapsed-run.chapterHitAt<1.3) return;
    run.chapterHitAt=run.elapsed;
    run.speed*=multiplier;
    run.impact=.55;
    sound?.play("scrape",.65);
  }

  function camera() {
    const shot=run.transition;
    if(shot?.kind!=="chapterTwo") return null;
    const progress=shot.time/shot.duration;
    const t=smoothMemory(shot.phase==="intro" ? (shot.time-shot.duration+7)/7 : progress);
    const side=[-1,1,-1,1,1,-1,1][track.stage];
    const opening=shot.phase==="intro";
    return {
      distance:opening ? mix(105,0,t) : mix(3,128,t),
      height:opening ? mix(36,0,t) : mix(2,55,t),
      pitch:opening ? mix(.17,0,t) : mix(0,.20,t),
      turn:side*(opening ? mix(.34,0,t) : .32*Math.sin(t*Math.PI*.5))
    };
  }

  function scenery(distance) {
    const stage=track.stage;
    const spacing=stage<=1 ? 105 : 83;
    const first=Math.max(0,Math.floor((distance-160)/spacing)*spacing);
    const stone=landmarkPalette(track.ground);
    const metal=landmarkPalette("#535a72");
    const signal=landmarkPalette(stage>=5 ? "#99dcff" : "#dec5ed");
    const trim=landmarkPalette(stage<=1 ? "#c3bfaa" : "#9ea6ba");
    const farStart=Math.max(0,Math.floor((distance-240)/270)*270);
    for(let s=farStart;s<Math.min(track.length,distance+1300);s+=270) {
      for(const side of [-1,1]) {
        const anchor=point(s,side*(125+(hash(s+side)%1)*90),stage>=5 ? -40 : -17);
        if(!clearOfRoad(anchor,53) || view(anchor).z<15) continue;
        const rise=38+(hash(s+35*side)%1)*64;
        if(stage>=5) {
          solid(anchor,54,76,7,metal,0,"metal");
          solid(anchor,35,40,rise,trim,7,"facade");
          solid(anchor,40,45,3,signal,rise+7,"light");
        } else {
          const peak=point(s+31,side*190,rise);
          const left=point(s-75,side*118,-18);
          const right=point(s+85,side*126,-16);
          const ridge=point(s+20,side*245,rise*.62);
          polygon([left,peak,right],stone[0],1,"terrain");
          polygon([right,peak,ridge],stone[1],1,"stone");
        }
      }
    }
    for(let s=first;s<Math.min(track.length+50,distance+970);s+=spacing) {
      for(const side of [-1,1]) {
        const seed=s+side*51;
        const p=point(s,side*(29+(hash(seed)%1)*31),-5);
        if(!clearOfRoad(p,13)) continue;
        if(stage<=1) {
          const phase=sceneTime*(stage===0 ? 1.25+Math.sin(sceneTime*.38+seed)*.5 : s%3===0 ? -1.65 : s%2===0 ? 0 : 1.5);
          solid(p,6,6,3.2,stone);
          solid(p,3.6,3.6,23,trim,0,"stone");
          solid(p,6.2,5.6,3.5,metal,21,"metal");
          for(let blade=0;blade<3;blade++) {
            const a=phase+blade*Math.PI*2/3;
            const x=Math.cos(a)*14, y=Math.sin(a)*14;
            polygon([{...p,y:p.y+22},{x:p.x+x,y:p.y+22+y,z:p.z-2},
              {x:p.x+x-1.7,y:p.y+24+y,z:p.z-2}],"#e4e0d4");
          }
          const wreck=point(s+18,side*24,3+Math.sin(sceneTime+seed)*1.4);
          if(clearOfRoad(wreck,9)) solid(wreck,stage===0 ? 15 : 5,10,6,stage===0 ? metal : stone);
          if(stage===0) solid({...p,y:p.y+34+Math.sin(sceneTime*.48+seed)*7},.8,.8,1.8,signal,0,"light");
        } else if(stage===2) {
          solid(p,18,32,32,stone,0,"stone");
          solid({...p,y:p.y+13},13,24,30,trim,0,"stone");
          polygon([point(s,side*22,0),point(s+33,side*26,3),point(s+23,side*23,34),point(s+5,side*22,29)],
            "#c6dbf5",.42+.15*Math.sin(sceneTime*2+seed),"light");
          if(s%2===0) {
            const echo=point(s+26,side*24,9);
            solid(echo,2.2,8,2.2,signal,0,"light");
          }
        } else if(stage===3) {
          const rail=point(s,side*24,5+8*Math.sin(s/93));
          if(clearOfRoad(rail,15)) {
            solid(rail,8,41,.85,metal);
            solid({...rail,y:rail.y+2.2},5.6,14,4.6,stone,0,"metal");
          }
        } else if(stage===4) {
          solid(p,18,33,21+(hash(seed)%1)*25,stone);
          const tower=point(s+16,side*26,0);
          if(Math.sin(sceneTime*.9+seed)>-.5) solid(tower,4,5,17,metal);
        } else {
          solid({...p,y:p.y-23},12,18,28,metal,0,"metal");
          solid(p,18,28,2.7,stone,0,"metal");
          solid({...p,y:p.y+14+stage},2,33,2,signal,0,"light");
          if(stage===6) solid({...p,y:p.y+23},5,42,3,metal,0,"metal");
        }
      }
    }
    if(stage===4) for(const car of run?.chapterPatrol ?? []) drawRival(distance,car);
    if(stage>=5 && distance>track.length-1100) {
      const node=point(track.length,0,stage===5 ? 95 : 3);
      const burst=stage===6 && run?.transition?.phase==="outro" ? run.transition.time : 0;
      if(!burst) solid(node,stage===5 ? 94 : 8,stage===5 ? 98 : 9,stage===5 ? 29 : 12,signal,0,"light");
      else for(let i=0;i<35;i++) {
        const a=i*2.39996, spread=burst*(3+i%7);
        solid({...node,x:node.x+Math.sin(a)*spread,z:node.z+Math.cos(a)*spread,
          y:node.y+burst*(4+i%9)-burst*burst*.9},2,3,2,signal,0,"light");
      }
      if(stage===6) {
        const beyond=point(track.length+180,95,120);
        solid(beyond,180,95,48,metal);
      }
    }
    if(stage===6 && state==="race" && !run.transition) {
      for(let s=Math.ceil(distance/460)*460;s<distance+500;s+=460) {
        const pulse=point(s,0,.7+Math.sin(sceneTime*7)*.3);
        solid(pulse,roadHalfWidth*2,.35,.16,signal,0,"light");
      }
    }
  }

  function effects() {
    if(state==="chapterTwoResult") {caption.hidden=true; return;}
    const stage=track.stage;
    const shot=run.transition;
    const anomaly=run.s%380<105 && Math.floor(run.s/380)%2===1;
    if((stage===1 || stage===2) && anomaly && !shot) {
      ctx.fillStyle="#c3c8ed23";
      for(let i=0;i<8;i++) {
        const seed=i+Math.floor(sceneTime*11)*11;
        ctx.fillRect((hash(seed)%1)*width,(hash(seed+93)%1)*height,width*.20,2+i%4);
      }
    }
    if(stage===6 && shot?.phase==="outro") {
      const flash=Math.max(0,1-shot.time/1.55);
      ctx.fillStyle="rgba(221,239,255,"+flash*.8+")";
      ctx.fillRect(0,0,width,height);
      if(shot.time>8) {
        ctx.fillStyle="rgba(0,0,0,"+smoothMemory((shot.time-8)/3)+")";
        ctx.fillRect(0,0,width,height);
      }
    }
    if(shot?.kind==="chapterTwo") {
      const fade=shot.phase==="intro" ? 1-smoothMemory(shot.time/.62) :
        smoothMemory((shot.time-shot.duration+.62)/.62);
      if(fade>0) {
        ctx.fillStyle="rgba(210,225,255,"+fade*.62+")";
        ctx.fillRect(0,0,width,height);
      }
      caption.hidden=false;
      caption.firstElementChild.textContent=shot.phase==="outro" ? "已达成 · "+levels[stage][1] : track.name;
      const prologueLine=stage===0 && shot.phase==="intro" ? prologue[Math.floor(shot.time/7)] : null;
      caption.children[1].textContent=prologueLine ?? levels[stage][shot.phase==="outro" ? 7 : 5];
      caption.children[2].textContent="目标 · "+levels[stage][8]+"　｜　点击或空格继续";
    } else if(run.chapterLogUntil>run.elapsed) {
      caption.hidden=false;
      caption.firstElementChild.textContent="车载终端";
      caption.children[1].textContent=levels[stage][6];
      caption.children[2].textContent=levels[stage][8];
    } else caption.hidden=true;
  }
  function handleKey(event) {
    if(event.code!=="Space" || state!=="race" || run?.transition?.kind!=="chapterTwo") return false;
    event.preventDefault();
    if(!event.repeat && run.transition.time>=1) {
      const shot=run.transition;
      if(track.stage===0 && shot.phase==="intro" && shot.time<prologue.length*7) {
        shot.time=(Math.floor(shot.time/7)+1)*7;
      } else advance({...shot,time:shot.duration});
    }
    return true;
  }
  caption.onclick=()=>handleKey({code:"Space",preventDefault(){}});
  return {course,next:current=>current.stage===6 ? current : course(current.index+1,current.short),
    updateMenu,unlock,begin,advance,drive,camera,scenery,effects,handleKey};
})();
