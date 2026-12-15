"use strict";

function createDepthRenderer() {
  const T=window.THREE;
  if(!T) throw new Error("Three.js 未加载");
  const renderer=new T.WebGLRenderer({alpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.17;
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(0xa3a6c3,.0022);
  const camera=new T.PerspectiveCamera();
  const ambient=new T.HemisphereLight(0xd7e1f2,0x82798b,1.23);
  const sun=new T.DirectionalLight(0xffdfbd,2.45);
  const rim=new T.DirectionalLight(0x9fdaff,.48);
  sun.position.set(-.7,1,.42);
  rim.position.set(.8,.44,-.9);
  scene.add(ambient,sun,rim,sun.target);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-78,right:78,top:78,bottom:-78,near:2,far:295});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.115;
  sun.shadow.bias=-.00017;

  const studio=document.createElement("canvas");
  studio.width=512;
  studio.height=256;
  const studioPaint=studio.getContext("2d");
  const gradient=studioPaint.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,"#456596");
  gradient.addColorStop(.44,"#a6b9d5");
  gradient.addColorStop(.53,"#fff2df");
  gradient.addColorStop(.68,"#5f677f");
  gradient.addColorStop(1,"#20232e");
  studioPaint.fillStyle=gradient;
  studioPaint.fillRect(0,0,512,256);
  studioPaint.fillStyle="#fff6e6";
  studioPaint.fillRect(52,42,104,48);
  studioPaint.fillStyle="#74b9fd";
  studioPaint.fillRect(316,66,110,12);
  const panorama=new T.CanvasTexture(studio);
  panorama.colorSpace=T.SRGBColorSpace;
  panorama.mapping=T.EquirectangularReflectionMapping;
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(panorama).texture;
  panorama.dispose();
  pmrem.dispose();

  const vehicle=new T.Group();
  vehicle.matrixAutoUpdate=false;
  scene.add(vehicle);
  const lacquer=new T.MeshPhysicalMaterial({color:0xe44a31,metalness:.64,roughness:.21,
    clearcoat:1,clearcoatRoughness:.10,envMapIntensity:1.2});
  const boostPaint=lacquer.clone();
  const boostColors=new Uint8Array(32*4);
  for(let i=0;i<32;i++) {
    const t=i/31;
    boostColors.set([Math.round(58+197*t),Math.round(145-75*t),255,255],i*4);
  }
  const boostGradient=new T.DataTexture(boostColors,32,1);
  boostGradient.magFilter=boostGradient.minFilter=T.LinearFilter;
  boostGradient.needsUpdate=true;
  boostPaint.side=T.DoubleSide;
  boostPaint.color.set(0xc5b7ff);
  boostPaint.emissive.set(0xffffff);
  boostPaint.emissiveMap=boostGradient;
  boostPaint.emissiveIntensity=2.15;
  const canopy=new T.MeshPhysicalMaterial({color:0x30485e,metalness:.64,roughness:.12,
    clearcoat:1,envMapIntensity:1.6});
  const rubber=new T.MeshStandardMaterial({color:0x12131a,roughness:.95});
  const carbon=new T.MeshStandardMaterial({color:0x202633,metalness:.28,roughness:.57});
  const chrome=new T.MeshStandardMaterial({color:0xb2bbc6,metalness:.86,roughness:.25});
  const tailLight=new T.MeshBasicMaterial({color:0xff527a});
  const headLight=new T.MeshBasicMaterial({color:0xc5eeff});
  function carPart(geometry,material,x=0,y=0,z=0) {
    const mesh=new T.Mesh(geometry,material);
    mesh.castShadow=!material.isMeshBasicMaterial;
    mesh.receiveShadow=!material.isMeshBasicMaterial;
    mesh.position.set(x,y,z);
    vehicle.add(mesh);
    return mesh;
  }
  function shell(rows,material) {
    const vertices=[];
    const uvs=[];
    const indices=[];
    const sides=32;
    for(const [z,width,low,high] of rows) {
      for(let side=0;side<sides;side++) {
        const angle=side/sides*Math.PI*2;
        const curve=(n)=>Math.sign(n)*Math.abs(n)**.42;
        const x=width*curve(Math.cos(angle));
        vertices.push(x,(high+low)/2+(high-low)/2*curve(Math.sin(angle)),z);
        uvs.push(.5+x/2.2,.5);
      }
    }
    for(let row=0;row<rows.length-1;row++) for(let side=0;side<sides;side++) {
      const a=row*sides+side,b=row*sides+(side+1)%sides,c=a+sides,d=b+sides;
      indices.push(a,b,c,b,d,c);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    material.side=T.DoubleSide;
    return carPart(geometry,material);
  }
  const bodyShell=shell([[-2.27,.73,.38,.55],[-2.10,.95,.26,.64],[-1.64,1.06,.24,.76],
    [-.83,1.04,.23,.74],[.05,1.00,.23,.72],[.91,1.08,.25,.80],
    [1.57,1.09,.27,.86],[2.05,1.02,.27,.78],[2.23,.81,.34,.67]],lacquer);
  const interior=new T.MeshStandardMaterial({color:0x211b22,roughness:.91});
  const leather=new T.MeshStandardMaterial({color:0x62383b,roughness:.79});
  const cockpit=carPart(new T.BoxGeometry(1.32,.09,1.49),interior,0,.76,.08);
  cockpit.rotation.x=.012;
  carPart(new T.BoxGeometry(1.27,.18,.27),carbon,0,.86,-.55);
  for(const side of [-1,1]) {
    carPart(new T.BoxGeometry(.44,.12,.47),leather,side*.32,.84,.18);
    const seat=carPart(new T.BoxGeometry(.43,.34,.16),leather,side*.32,.98,.47);
    seat.rotation.x=-.17;
    const headrest=carPart(new T.SphereGeometry(.13,16,10),interior,side*.32,1.17,.52);
    headrest.scale.set(1,.87,.56);
    const hoop=carPart(new T.TorusGeometry(.15,.025,9,20,Math.PI),chrome,side*.32,1.02,.62);
    hoop.scale.y=1.12;
  }
  const windshield=carPart(new T.BoxGeometry(1.35,.33,.028),canopy,0,.995,-.59);
  windshield.rotation.x=-.43;
  const divider=carPart(new T.BoxGeometry(1.36,.028,.041),chrome,0,1.149,-.65);
  divider.rotation.x=-.43;
  const wheelRim=carPart(new T.TorusGeometry(.105,.014,8,20),carbon,-.32,1.00,-.37);
  wheelRim.rotation.x=-.37;
  carPart(new T.BoxGeometry(1.63,.17,.18),carbon,0,.33,2.20);
  carPart(new T.BoxGeometry(1.86,.041,.16),lacquer,0,.82,1.99);
  carPart(new T.BoxGeometry(.53,.16,.02),carbon,0,.51,2.24);
  for(const side of [-1,1]) {
    carPart(new T.BoxGeometry(.59,.068,.045),tailLight,side*.60,.671,2.151);
    carPart(new T.BoxGeometry(.44,.072,.10),headLight,side*.61,.65,-2.12);
    carPart(new T.BoxGeometry(.13,.26,.15),carbon,side*.65,.80,1.97);
    carPart(new T.BoxGeometry(.19,.10,.24),lacquer,side*.89,1.06,-.47);
    for(const z of [-1.4,1.42]) {
      const tire=carPart(new T.CylinderGeometry(.34,.34,.29,32),rubber,side*.98,.34,z);
      tire.rotation.z=Math.PI/2;
      const wheel=carPart(new T.CylinderGeometry(.228,.228,.31,24),chrome,side*.99,.34,z);
      wheel.rotation.z=Math.PI/2;
      for(let i=0;i<7;i++) {
        const angle=i*Math.PI*2/7;
        const spoke=carPart(new T.BoxGeometry(.018,.040,.28),carbon,side*1.154,.34,z);
        spoke.rotation.x=angle;
      }
    }
  }

  const frameTarget=new T.WebGLRenderTarget(1,1,{samples:0,type:T.HalfFloatType});
  let vehicleTarget=null;
  const composite=new T.Scene();
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,2);
  screen.position.z=1;
  const bloomSamples=Array.from({length:12},(_,i)=>{
    const angle=Math.fround(i*Math.fround(2.399963));
    const x=Math.fround(Math.cos(angle)).toFixed(9);
    const y=Math.fround(Math.sin(angle)).toFixed(9);
    const near=(4+i*.55).toFixed(2);
    const far=(13+i*1.5).toFixed(2);
    return `bloomOffset=vec2(${x},${y})*pixel;
      bloom+=highlight(uv+bloomOffset*${near})*.7;
      bloom+=highlight(uv+bloomOffset*${far})*.3;`;
  }).join("\n");
  const bloomTarget=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const bloomScene=new T.Scene();
  const bloomMaterial=new T.ShaderMaterial({
    uniforms:{frame:{value:frameTarget.texture},pixel:{value:new T.Vector2()}},
    vertexShader:`
      varying vec2 screenUv;
      void main() { screenUv=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:`
      uniform sampler2D frame;
      uniform vec2 pixel;
      varying vec2 screenUv;
      vec3 highlight(vec2 at) {
        vec4 c=texture2D(frame,at);
        float brightness=dot(c.rgb,vec3(.2126,.7152,.0722));
        return min(c.rgb,vec3(2.4))*smoothstep(.46,1.18,brightness)*c.a;
      }
      void main() {
        vec2 uv=screenUv;
        vec2 bloomOffset;
        vec3 bloom=vec3(0.);
        ${bloomSamples}
        gl_FragColor=vec4(bloom/12.,1.);
      }
    `,depthTest:false,depthWrite:false
  });
  const post=new T.ShaderMaterial({
    uniforms:{
      frame:{value:frameTarget.texture},bloomFrame:{value:bloomTarget.texture},vehicleFrame:{value:frameTarget.texture},protectVehicle:{value:false},pixel:{value:new T.Vector2()},glow:{value:.30},heartbeat:{value:0},distortionTime:{value:0},
      shadowTint:{value:new T.Vector3()},lightTint:{value:new T.Vector3()}
    },
    vertexShader:`
      varying vec2 screenUv;
      void main() { screenUv=uv; gl_Position=vec4(position.xy,0.,1.); }
    `,
    fragmentShader:`
      uniform sampler2D frame;
      uniform sampler2D bloomFrame;
      uniform sampler2D vehicleFrame;
      uniform bool protectVehicle;
      uniform vec2 pixel;
      uniform float glow;
      uniform float heartbeat;
      uniform float distortionTime;
      uniform vec3 shadowTint;
      uniform vec3 lightTint;
      varying vec2 screenUv;
      void main() {
        vec2 uv=screenUv;
        if(heartbeat>0.) {
          vec2 offset=uv-.5;
          uv-=offset*heartbeat*(.031+.11*dot(offset,offset));
          float envelope=smoothstep(.035,.27,length(offset));
          uv.x+=sin(uv.y*26.+distortionTime*13.)*heartbeat*.008*envelope;
          uv.y+=sin(uv.x*18.-distortionTime*9.)*heartbeat*.005*envelope;
        }
        vec4 base=texture2D(frame,uv);
        vec3 bloom=vec3(0.);
        #ifndef SIMPLE_GRAPHICS
        vec4 horizontal=(texture2D(frame,uv+vec2(pixel.x,0.))+texture2D(frame,uv-vec2(pixel.x,0.)))*.5;
        vec4 vertical=(texture2D(frame,uv+vec2(0.,pixel.y))+texture2D(frame,uv-vec2(0.,pixel.y)))*.5;
        float edgeX=length(base.rgb-horizontal.rgb)+abs(base.a-horizontal.a);
        float edgeY=length(base.rgb-vertical.rgb)+abs(base.a-vertical.a);
        float edge=max(edgeX,edgeY);
        vec4 alongEdge=edgeX>edgeY ? vertical : horizontal;
        vec4 localAverage=(horizontal+vertical)*.5;
        float solidSurface=smoothstep(.94,1.,min(base.a,localAverage.a));
        vec3 detail=clamp(base.rgb-localAverage.rgb,vec3(-.10),vec3(.10));
        base=mix(base,alongEdge,smoothstep(.10,.45,edge)*.19);
        base.rgb=max(vec3(0.),base.rgb+detail*solidSurface*(1.-smoothstep(.16,.48,edge))*.42);
        bloom=texture2D(bloomFrame,uv).rgb*glow;
        #endif
        if(protectVehicle) {
          vec4 car=texture2D(vehicleFrame,screenUv);
          base=car+base*(1.-car.a);
          bloom*=1.-car.a;
        }
        float alpha=max(base.a,clamp(length(bloom)*1.7,0.,1.));
        vec3 source=base.rgb/max(base.a,.001);
        float luminance=dot(source,vec3(.2126,.7152,.0722));
        vec3 chroma=mix(shadowTint,lightTint,smoothstep(.05,.78,luminance));
        vec3 graded=source*chroma+shadowTint*.021*(1.-smoothstep(.07,.46,luminance));
        float aspect=length((screenUv-.5)*vec2(.83,1.));
        vec3 color=graded*base.a*(1.-.085*smoothstep(.28,.68,aspect))+bloom;
        gl_FragColor=vec4(clamp(color/max(alpha,.001),0.,3.),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb*=alpha;
      }
    `,depthTest:false,depthWrite:false
  });
  const screenQuad=new T.Mesh(new T.PlaneGeometry(2,2),post);
  screenQuad.frustumCulled=false;
  composite.add(screenQuad);
  const bloomQuad=new T.Mesh(screenQuad.geometry,bloomMaterial);
  bloomQuad.frustumCulled=false;
  bloomScene.add(bloomQuad);

  function texture(kind) {
    const tile=document.createElement("canvas");
    tile.width=tile.height=256;
    const paint=tile.getContext("2d");
    let seed=19073+kind.length*10297;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const pixels=paint.createImageData(256,256);
    const base={asphalt:194,stone:216,terrain:216,metal:228}[kind];
    for(let y=0;y<256;y++) for(let x=0;x<256;x++) {
      const i=(y*256+x)*4;
      const bands=(Math.sin(x*.0245+y*.0491)+Math.sin(y*.0736-x*.0491)*.45
        +Math.cos(x*.1227+y*.0982)*.23)*.62;
      const grain=base+(random()-.5)*(kind==="metal" ? 13 : 47)+bands*(kind==="terrain" ? 42 : 16);
      pixels.data.set([grain,grain,grain,255],i);
    }
    paint.putImageData(pixels,0,0);
    if(kind==="asphalt") {
      for(let i=0;i<2700;i++) {
        paint.fillStyle=i%4===0 ? "#ffffff55" : "#1c213134";
        paint.fillRect(random()*256,random()*256,1+random()*3,1+random()*2);
      }
    }
    if(kind==="stone" || kind==="metal") {
      const row=kind==="stone" ? 64 : 128;
      for(let y=0;y<256;y+=row) {
        paint.fillStyle="#30344460";
        paint.fillRect(0,y,256,2);
        paint.fillStyle="#ffffff55";
        paint.fillRect(0,y+2,256,1);
        for(let x=(y/row%2)*64;x<256;x+=128) {
          paint.fillStyle="#30344460";
          paint.fillRect(x,y,2,row);
        }
      }
    }
    const map=new T.CanvasTexture(tile);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  function facadeTexture() {
    const tile=document.createElement("canvas");
    tile.width=tile.height=128;
    const paint=tile.getContext("2d");
    paint.fillStyle="#637498";
    paint.fillRect(0,0,128,128);
    for(let row=0;row<8;row++) for(let column=0;column<8;column++) {
      const x=column*16,y=row*16;
      const lit=(row*13+column*7+row*column)%11<4;
      paint.fillStyle=lit ? "#e3e2f7" : "#293857";
      paint.fillRect(x+2,y+3,12,11);
      paint.fillStyle=lit ? "#fbf1dc" : "#53658a";
      paint.fillRect(x+3,y+4,10,2);
      paint.fillStyle="#344462";
      paint.fillRect(x+8,y+3,1,11);
    }
    const map=new T.CanvasTexture(tile);
    map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    return map;
  }

  function roadRoughness() {
    const tile=document.createElement("canvas");
    tile.width=tile.height=128;
    const paint=tile.getContext("2d");
    const surface=paint.createImageData(128,128);
    for(let y=0;y<128;y++) for(let x=0;x<128;x++) {
      const streak=Math.cos(x*Math.PI/32)*.09+Math.sin((x+y)*Math.PI/16)*.06;
      const pebble=((Math.imul(x+127*y,2654435761)>>>23)&31)-15;
      const value=207+streak*255+pebble;
      surface.data.set([value,value,value,255],(y*128+x)*4);
    }
    paint.putImageData(surface,0,0);
    const map=new T.CanvasTexture(tile);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    return map;
  }
  const asphaltRoughness=roadRoughness();
  const textures=Object.fromEntries(["asphalt","stone","terrain","metal"].map(kind=>[kind,texture(kind)]));
  textures.facade=facadeTexture();
  const batches=new Map();
  const palette=new Map();
  function rgba(hex) {
    if(!palette.has(hex)) {
      if(palette.size>=8192) palette.clear();
      const color=new T.Color(hex.slice(0,7));
      palette.set(hex,[color.r,color.g,color.b,hex.length===9 ? parseInt(hex.slice(7),16)/255 : 1]);
    }
    return palette.get(hex);
  }

  const nitroMapTint={value:0};

  function batchFor(kind,transparent) {
    const key=transparent ? "transparent" : kind;
    if(batches.has(key)) return batches.get(key);
    const map=textures[kind]||null;
    const unlit=transparent || kind==="light";
    const material=unlit
      ? new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent,depthWrite:!transparent})
      : new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,
        roughnessMap:kind==="asphalt" ? asphaltRoughness : null,
        bumpMap:map,bumpScale:kind==="asphalt" ? .06 : kind==="terrain" ? .04 : .024,
        envMapIntensity:kind==="crystal" ? .28 : kind==="metal" ? .45 : .10,
        roughness:kind==="crystal" ? .58 : kind==="metal" ? .67 : kind==="asphalt" ? .87 : 1,
        metalness:kind==="crystal" ? .12 : kind==="metal" ? .25 : 0});
    material.onBeforeCompile=shader=>{
      if(!unlit && kind!=="asphalt") {
        shader.uniforms.nitroMapTint=nitroMapTint;
        shader.fragmentShader="uniform float nitroMapTint;\n"+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace("#include <tonemapping_fragment>",
          "gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.28,.43,.85)+vec3(.008,.018,.055),nitroMapTint);\n#include <tonemapping_fragment>");
      }
      shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",
        T.ShaderChunk.fog_fragment.replace("mix( gl_FragColor.rgb, fogColor, fogFactor )",
          "mix( gl_FragColor.rgb, fogColor, fogFactor * 0.66 )"));
    };
    const geometry=new T.BufferGeometry();
    const mesh=new T.Mesh(geometry,material);
    mesh.frustumCulled=false;
    mesh.renderOrder=transparent ? 2 : 0;
    mesh.castShadow=!transparent && (kind==="stone" || kind==="metal");
    mesh.receiveShadow=!transparent && kind!=="light";
    scene.add(mesh);
    const batch={geometry,unlit,count:0,capacity:0};
    batches.set(key,batch);
    return batch;
  }

  const unlitAttributes=[["position",3],["color",4]];
  const litAttributes=[...unlitAttributes,["uv",2],["normal",3]];
  function reserveVertices(batch,required) {
    if(required<=batch.capacity) return;
    const capacity=Math.max(4096,2**Math.ceil(Math.log2(required)));
    const attributes=batch.unlit ? unlitAttributes : litAttributes;
    const previous=batch.geometry.attributes;
    const replacements={};
    for(const [name,size] of attributes) {
      const values=new Float32Array(capacity*size);
      if(previous[name] && batch.count) values.set(previous[name].array.subarray(0,batch.count*size));
      replacements[name]=new T.BufferAttribute(values,size).setUsage(T.DynamicDrawUsage);
    }
    batch.geometry.dispose();
    for(const [name,attribute] of Object.entries(replacements)) batch.geometry.setAttribute(name,attribute);
    batch.capacity=capacity;
  }

  function submit(batch) {
    batch.geometry.setDrawRange(0,batch.count);
    if(batch.count) for(const [name,size] of (batch.unlit ? unlitAttributes : litAttributes)) {
      const attribute=batch.geometry.attributes[name];
      attribute.updateRange.offset=0;
      attribute.updateRange.count=batch.count*size;
      attribute.needsUpdate=true;
    }
    batch.count=0;
  }

  const rivalVehicles=new Map();
  const vector=new T.Vector3();
  const rightAxis=new T.Vector3(), upAxis=new T.Vector3(), backAxis=new T.Vector3();

  function placeVehicle(model,origin,right,up,back) {
    const axis=(target,p)=>target.set(p.x-origin.x,p.y-origin.y,origin.z-p.z);
    model.matrix.makeBasis(axis(rightAxis,right),axis(upAxis,up),axis(backAxis,back));
    model.matrix.setPosition(vector.set(origin.x,origin.y,-origin.z));
    model.matrixWorldNeedsUpdate=true;
  }

  const courseLighting=[
    [0xb7c7e0,0xffd6ac,1.98],[0xd1dced,0xffebd0,2.37],
    [0x85b7bb,0xacdfdd,1.27],[0xc9bcc6,0xffd5ad,2.55],
    [0xaeb8db,0xf4edfb,2.63],[0xc0cddd,0xffecd4,2.18],
    [0xcabfce,0xffdebb,2.14],[0xaab4dc,0xe4cfea,1.21],[0xa27a8a,0xff3e54,1.32],
    [0x879eca,0xc2a7c2,.83],[0xd4c6bf,0xffdda6,2.12]
  ];
  const grades=[
    [[.94,1.00,1.13],[1.09,1.01,.96],.28],
    [[.95,1.05,1.10],[1.06,1.03,.94],.22],
    [[.91,1.09,1.15],[.96,1.10,1.13],.19],
    [[1.02,.97,1.11],[1.11,1.02,.92],.23],
    [[.99,.98,1.16],[1.02,1.06,1.13],.28],
    [[.97,1.04,1.15],[1.08,1.04,1.01],.27],
    [[1.02,.99,1.11],[1.10,1.02,.96],.24],
    [[1.05,1.00,1.17],[1.12,1.01,1.08],.36],
    [[1.14,.78,.82],[1.20,.86,.86],.20],
    [[.94,1.01,1.12],[1.09,1.02,.97],.27],[[1.03,1.01,1.09],[1.12,1.03,.94],.24]
  ];

  const sunDirection=new T.Vector3();

  return {
    setSimpleGraphics(enabled) {
      if(renderer.shadowMap.enabled===!enabled) return;
      renderer.shadowMap.enabled=!enabled;
      if(enabled) post.defines.SIMPLE_GRAPHICS=1;
      else delete post.defines.SIMPLE_GRAPHICS;
      post.needsUpdate=true;
    },
    setVehicleVisible(visible) { vehicle.visible=visible; },
    vehicle(origin,right,up,back,boosting=false) {
      bodyShell.material=boosting ? boostPaint : lacquer;
      placeVehicle(vehicle,origin,right,up,back);
    },
    rivalVehicle(origin,right,up,back,color) {
      let model=rivalVehicles.get(color);
      if(!model) {
        model=vehicle.clone();
        const bodyPaint=lacquer.clone();
        bodyPaint.color.set(color);
        model.traverse(part=>{
          if(part.material===lacquer || part.material===boostPaint) part.material=bodyPaint;
        });
        scene.add(model);
        rivalVehicles.set(color,model);
      }
      model.visible=true;
      placeVehicle(model,origin,right,up,back);
    },
    polygon(projected,shade,opacity,world,kind="stone",normals) {
      const [r,g,b,a]=rgba(shade);
      const alpha=a*opacity;
      const batch=batchFor(kind,alpha<1);
      reserveVertices(batch,batch.count+(projected.length-2)*3);
      const attributes=batch.geometry.attributes;
      const positions=attributes.position.array;
      const colors=attributes.color.array;
      const uv=attributes.uv?.array;
      const outputNormals=attributes.normal?.array;
      const dx=world[1].x-world[0].x, dz=world[1].z-world[0].z;
      const vertical=!batch.unlit && Math.abs(world[2].y-world[0].y)>Math.hypot(world[2].x-world[0].x,world[2].z-world[0].z)*.58;
      const useWorldZ=vertical && Math.abs(dx)<Math.abs(dz);
      const tileSize=kind==="asphalt" ? 4.3 : kind==="terrain" ? 12 : kind==="facade" ? 38.4 : 5.2;
      for(let i=1;i<projected.length-1;i++) {
        let nx=0,ny=0,nz=0;
        if(!batch.unlit) {
          const first=projected[0], middle=projected[i], last=projected[i+1];
          const ax=middle.x-first.x,ay=middle.y-first.y,az=first.z-middle.z;
          const bx=last.x-first.x,by=last.y-first.y,bz=first.z-last.z;
          nx=ay*bz-az*by;ny=az*bx-ax*bz;nz=ax*by-ay*bx;
          const length=Math.hypot(nx,ny,nz)||1;
          nx/=length;ny/=length;nz/=length;
        }
        for(let corner=0;corner<3;corner++) {
          const index=corner===0 ? 0 : i+corner-1;
          const p=projected[index];
          const vertex=batch.count++;
          const position=vertex*3, color=vertex*4;
          positions[position]=p.x;positions[position+1]=p.y;positions[position+2]=-p.z;
          colors[color]=r;colors[color+1]=g;colors[color+2]=b;colors[color+3]=alpha;
          if(batch.unlit) continue;
          const v=world[index], normal=normals?.[index];
          const length=normal ? Math.hypot(normal.x,normal.y,normal.z)||1 : 1;
          outputNormals[position]=normal ? -normal.x/length : nx;
          outputNormals[position+1]=normal ? -normal.y/length : ny;
          outputNormals[position+2]=normal ? normal.z/length : nz;
          uv[vertex*2]=(useWorldZ ? v.z : v.x)/tileSize;
          uv[vertex*2+1]=(vertical ? v.y : v.z)/tileSize;
        }
      }
    },
    draw(context,pixelWidth,pixelHeight,width,height,focal,theme,lightDirection,heartbeat=0,distortionTime=0) {
      nitroMapTint.value=theme.nitroTint ?? 0;
      post.uniforms.heartbeat.value=heartbeat;
      post.uniforms.distortionTime.value=distortionTime;
      if(frameTarget.width!==pixelWidth || frameTarget.height!==pixelHeight) {
        renderer.setSize(pixelWidth,pixelHeight,false);
        frameTarget.setSize(pixelWidth,pixelHeight);
        bloomTarget.setSize(Math.max(1,Math.ceil(pixelWidth/3)),Math.max(1,Math.ceil(pixelHeight/3)));
        post.uniforms.pixel.value.set(1/pixelWidth,1/pixelHeight);
        bloomMaterial.uniforms.pixel.value.copy(post.uniforms.pixel.value);
      }
      camera.projectionMatrix.set(2*focal/width,0,0,0,0,2*focal/height,.10,0,
        0,0,-1.000625,-2.000625,0,0,-1,0);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      scene.fog.color.set(theme.horizon);
      const visualIndex=theme.visualIndex ?? theme.index;
      scene.fog.density=theme.fogDensity ?? [.00079,.00074,.0018,.00084,.00050,.00060,.00083,.00093,.00122,.00073,.00081][visualIndex];
      const lighting=courseLighting[visualIndex];
      ambient.color.set(lighting[0]);
      sun.color.set(lighting[1]);
      const errorWorld=theme.index===8;
      const fill=theme.index===7 ? 1.53 : 1.42;
      sun.intensity=lighting[2]*(errorWorld ? .91 : .73);
      ambient.intensity=errorWorld ? fill : fill+lighting[2]*.075;
      ambient.groundColor.set(errorWorld ? 0x82798b : 0x9990a8);
      rim.intensity=errorWorld ? .48 : .57;
      const direction=sunDirection.set(lightDirection.x,lightDirection.y,-lightDirection.z).normalize();
      sun.target.position.set(0,-3,-51);
      sun.position.copy(sun.target.position).addScaledVector(direction,137);
      for(const batch of batches.values()) submit(batch);
      const current=grades[visualIndex];
      const target=grades[theme.hazeTarget]||current;
      const blend=theme.hazeMix||0;
      for(const [uniform,key] of [["shadowTint",0],["lightTint",1]]) {
        const [r,g,b]=current[key].map((value,channel)=>value+(target[key][channel]-value)*blend);
        post.uniforms[uniform].value.set(r,g,b);
      }
      const glow=current[2]+(target[2]-current[2])*blend;
      post.uniforms.glow.value=glow+(errorWorld ? 0 : .035);
      const protectVehicle=heartbeat>0 && vehicle.visible;
      post.uniforms.protectVehicle.value=protectVehicle;
      if(protectVehicle) {
        if(!vehicleTarget) {
          vehicleTarget=frameTarget.clone();
          post.uniforms.vehicleFrame.value=vehicleTarget.texture;
          ambient.layers.enable(1);
          sun.layers.enable(1);
          rim.layers.enable(1);
        }
        if(vehicleTarget.width!==pixelWidth || vehicleTarget.height!==pixelHeight) {
          vehicleTarget.setSize(pixelWidth,pixelHeight);
        }
        vehicle.traverse(part=>part.layers.set(1));
      }
      renderer.setRenderTarget(frameTarget);
      renderer.render(scene,camera);
      if(protectVehicle) {
        camera.layers.set(1);
        const updateShadows=renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate=false;
        renderer.setRenderTarget(vehicleTarget);
        renderer.render(scene,camera);
        renderer.shadowMap.autoUpdate=updateShadows;
        camera.layers.set(0);
        vehicle.traverse(part=>part.layers.set(0));
      }
      for(const rival of rivalVehicles.values()) rival.visible=false;
      if(renderer.shadowMap.enabled) {
        renderer.setRenderTarget(bloomTarget);
        renderer.render(bloomScene,screen);
      }
      renderer.setRenderTarget(null);
      renderer.render(composite,screen);
      context.drawImage(renderer.domElement,0,0,width,height);
      if(document.body.dataset.renderer!=="three") document.body.dataset.renderer="three";
    }
  };
}
