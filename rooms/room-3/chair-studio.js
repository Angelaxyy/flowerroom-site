import * as T from "three";
import { buildReadingGallery, studioWalker } from "./reading-gallery.js";
import { studioGrowth, duration } from "./studio-growth.js";

const point = a => new T.Vector3(...a);


export function chairStudio(world,camera,canvas,status,signal,renderLens) {
  world.background = new T.Color(0xffffff);
  const clay = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: T.DoubleSide });
  const wallMaterial = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  for (const child of world.children) {
    if (child.isMesh) {
      child.material.color.setHex(0xffffff);
      child.receiveShadow = true;
    }
    if (child.isHemisphereLight) {
      child.color.setHex(0xffffff);
      child.groundColor.setHex(0xaaaaaa);
      child.intensity = 1.18;
    }
    if (child.isDirectionalLight) {
      child.color.setHex(0xffffff);
      child.intensity = 1.9;
      child.position.set(-4, 7, 5);
      child.castShadow = true;
      Object.assign(child.shadow.camera, {left:-9,right:9,top:8,bottom:-8,far:28});
      child.shadow.mapSize.set(1024,1024);
      child.shadow.normalBias = .018;
      child.shadow.bias = -.0004;
    }
  }
  const reliefLight = new T.DirectionalLight(0xffffff,.82);
  reliefLight.position.set(3.2,3.8,-3.6);
  world.add(reliefLight);
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group(); parent.add(g); g.position.set(x,y,z); return g;
  }
  function mesh(parent,geo,x=0,y=0,z=0) {
    const m=new T.Mesh(geo,clay); m.castShadow=true; m.receiveShadow=true; parent.add(m); m.position.set(x,y,z); return m;
  }
  function box(g,x,y,z,w,h,d) { return mesh(g,new T.BoxGeometry(w,h,d),x,y,z); }
  function oval(g,x,y,z,w,h,d) {
    const m=mesh(g,new T.SphereGeometry(1,20,14),x,y,z); m.scale.set(w,h,d); return m;
  }
  function line(g,r,pts) {
    return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(point)),Math.max(10,pts.length*5),r,7,false));
  }
  function disc(g,x,y,z,r,h) { return mesh(g,new T.CylinderGeometry(r,r,h,40),x,y,z); }
  function outline(g,pts,depth=.05) {
    const s=new T.Shape(); s.moveTo(...pts[0]); pts.slice(1).forEach(p=>s.lineTo(...p)); s.closePath();
    return mesh(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}));
  }
  const shell=group(world), tree=group(world,-.5,0,-.8), set=group(world), friends=group(world);
  // A real arch and a cut-out window open onto a second strip of landscape.
  const wall=new T.Shape();
  wall.moveTo(-6.5,-.05); wall.lineTo(-4.75,-.05); wall.lineTo(-4.75,2.1);
  wall.absarc(-3.85,2.1,.9,Math.PI,0,true); wall.lineTo(-2.95,-.05);
  wall.lineTo(6.5,-.05); wall.lineTo(6.5,5.1); wall.lineTo(-6.5,5.1); wall.closePath();
  const back=mesh(shell,new T.ShapeGeometry(wall),0,0,-3.6);
  // On the right wall local X points towards the entrance (+world Z).
  const rim=[[-3.14,1.35],[-2.97,3.98],[.79,4.27],[.56,1.52]];
  const frame=group(shell,6.43,0,0);
  frame.rotation.y=-Math.PI/2;
  for(let i=0;i<4;i++) line(frame,.084,[[...rim[i],0],[...rim[(i+1)%4],0]]);
  line(frame,.056,[[-1.28,1.435,0],[-1.09,4.125,0]]);
  line(frame,.048,[[-1.18,2.79,0],[.68,2.94,0]]);
  const windowCorners=rim.map(([u,y])=>frame.localToWorld(new T.Vector3(u,y,0)));
  const arch=[[-4.75,0,.03],[-4.75,2.1,.03]];
  for(let i=1;i<=16;i++){const a=Math.PI-i*Math.PI/16;arch.push([-3.85+.9*Math.cos(a),2.1+.9*Math.sin(a),.03]);}
  arch.push([-2.95,0,.03]); line(back,.09,arch);
  const stairs=group(shell);
  for(let i=0;i<5;i++) box(stairs,-3.85,.075*(i+1),-3.81-i*.42,1.8,.15*(i+1),.43);
  const outside=group(shell);
  const readingGallery=buildReadingGallery({parent:world,group,mesh,line,oval});
  const walker=studioWalker();
  const snowscape=group(outside,6.5,0,0);
  snowscape.rotation.y=-Math.PI/2;
  box(snowscape,0,-.08,-3.8,24,.14,8);
  for(let i=0;i<3;i++) {
    oval(snowscape,-2.8+i*2.7,.28,-2.6-i*.8,3.1,.78+i*.16,1.3);
  }
  for(let i=0;i<13;i++) {
    const u=-8+i*1.1,z=-1.85-(i%3)*1.13,h=2.15+(i%4)*.43;
    line(snowscape,.05,[[u,0,z],[u+.11,h*.52,z],[u-.09,h,z]]);
    for(const d of [-1,1])line(snowscape,.03,[[u+.08,h*.48,z],[u+d*.34,h*.72,z],[u+d*.53,h*.89,z]]);
  }
  oval(snowscape,-3.1,3.48,-4.75,.51,.51,.09);
  // Single-sided interior walls allow the orbit camera to see through the near side.
  const enclosing=group(shell);
  function inside(w,h,x,y,z,ry,rx) {

    const m=new T.Mesh(new T.PlaneGeometry(w,h),wallMaterial); m.receiveShadow=true; enclosing.add(m);
    m.position.set(x,y,z);m.rotation.set(rx,ry,0);return m;
  }
  const left=inside(16,5.1,-6.5,2.55,0,Math.PI/2,0);
  const side=new T.Shape();
  side.moveTo(-8,-2.55);side.lineTo(8,-2.55);side.lineTo(8,2.55);side.lineTo(-8,2.55);side.closePath();
  const opening=new T.Path();
  rim.forEach(([u,y],i)=>{if(i===0)opening.moveTo(u,y-2.55);else opening.lineTo(u,y-2.55);});
  opening.closePath();side.holes.push(opening);
  const right=new T.Mesh(new T.ShapeGeometry(side),wallMaterial);
  right.position.set(6.5,2.55,0);right.rotation.y=-Math.PI/2;right.receiveShadow=true;enclosing.add(right);
  const entry=inside(13,5.1,0,2.55,8,Math.PI,0);
  inside(13,16,0,5.1,0,0,Math.PI/2);

  // The left relief turns open books into a skyline, a constellation and antlers.
  const library=group(left,-1.2,-.55,.12);
  for(let i=-1;i<=1;i++){
    const book=group(library,i*2.58,.15*Math.cos(i*2),0);
    for(const d of [-1,1]){
      const leaf=group(book,0,0,.05);
      leaf.rotation.y=-d*.24;
      outline(leaf,[[0,-.49],[d*.91,-.36],[d*.91,.72],[d*.32,.64],[0,.49]],.08);
      for(let j=0;j<3;j++)line(leaf,.018,[[d*.14,.25-j*.16,.11],[d*.46,.34-j*.16,.11],[d*.76,.38-j*.16,.11]]);
    }
  }
  line(library,.046,[[-3.48,.9,.13],[-3.02,1.14,.13],[-2.79,1.47,.13],[-2.48,1.16,.13],[-2.12,1.61,.13],[-1.78,1.13,.13]]);
  const stars=[[-.82,1.11],[-.44,1.52],[.03,1.35],[.48,1.85],[.88,1.58]];
  line(library,.021,stars.map(([x,y])=>[x,y,.15]));
  stars.forEach(([x,y])=>oval(library,x,y,.16,.085,.085,.05));
  for(const d of [-1,1]){
    line(library,.052,[[2.57,.79,.17],[2.57+d*.21,1.03,.17],[2.57+d*.63,1.28,.17],[2.57+d*.84,1.67,.17]]);
    line(library,.037,[[2.57+d*.47,1.19,.17],[2.57+d*.46,1.56,.17],[2.57+d*.57,1.72,.17]]);
  }
  // Opposite the tree, a record's outer groove leaves the disc as a voice wave.
  const echo=group(entry,0,.02,.15);
  const vinyl=group(echo,-1.63,.02,.06);
  oval(vinyl,0,0,0,1.22,1.22,.082);
  for(const r of [.22,.43,.78,.96,1.12]){
    mesh(vinyl,new T.TorusGeometry(r,.024,8,80),0,0,.1);
  }
  oval(vinyl,0,0,.12,.064,.064,.035);
  line(echo,.041,[[-1.63,-1.1,.18],[-.55,-.91,.18],[.31,-.27,.18],[.78,.41,.18],[1.26,-.47,.18],[1.69,.67,.18],[2.2,-.13,.18],[2.75,.22,.18]]);
  for(let i=0;i<2;i++){
    const voice=group(echo,2.92+i*.88,.28+i*.38,.18);voice.rotation.z=.14+i*.08;
    outline(voice,[[-.48,0],[-.16,.19],[0,.10],[.18,.19],[.48,0],[.19,-.16],[-.16,-.16]],.065);
    line(voice,.023,[[-.43,0,.095],[0,.043,.095],[.43,.004,.095]]);
  }
  box(shell,0,.006,2.2,13,.015,11.6);
  for(let i=0;i<36;i++) {
    const x=(i%9-4)*1.5,z=-3+Math.floor(i/9)*2.65;
    line(shell,.019,[[x-.62,.023,z],[x,.026,z+.08],[x+.55,.026,z-.09]]);
  }
  const curtains=group(shell);
  for(const d of [-1,1]) {
    const drape=group(curtains,d<0?-5.56:6.14,0,d<0?-2.35:1.55);
    for(let i=0;i<8;i++){
      const offset=(i-3.5)*.16;
      line(drape,.14,[[offset*1.55,5.05,0],[offset*1.18,3.9,.05],[d*.52+offset*.39,2.1,0],[d*.45+offset*.9,.02,.1]]);
    }
  }
  // Sculpted ridges follows the twisting trunk into each root.
  const trunk=[[0,0,0],[-.2,.7,.03],[.03,1.65,0],[.18,2.5,-.06],[.55,3.25,0],[.39,3.9,0]];
  const wood=group(tree), branches=group(tree);
  line(wood,.32,trunk);
  for(let i=0;i<10;i++) {
    const a=i/10*Math.PI*2;
    const pts=trunk.map(([x,y,z],j)=>[x+Math.cos(a+j*.19)*.29,y,z+Math.sin(a+j*.19)*.29]);
    pts.unshift([Math.cos(a)*1.13,.05,Math.sin(a)*.67]);
    line(wood,.077,pts);
  }
  const boughs=[
    [[.05,2,0],[-.55,3.17,0],[-1.45,3.4,.05],[-2.25,3.26,0],[-3.06,3.55,0]],
    [[.2,2.42,0],[1,3.16,0],[1.84,3.46,0],[2.62,3.5,0],[3.2,3.88,0]],
    [[.22,2.9,0],[-.12,3.82,0],[-.72,4.25,0],[-1,4.18,0]],
    [[.4,3.35,0],[.82,4.06,0],[1.36,4.49,0]]];
  for(const pts of boughs){line(branches,.117,pts);line(branches,.052,pts.map(([x,y,z])=>[x,y+.045,z+.08]));}
  for(let i=0;i<12;i++){
    const d=i%2?1:-1,x=d*(.62+Math.floor(i/2)*.48),y=3.47+Math.sin(i*2.3)*.59;
    const pts=[[x-d*.48,3.46,0]];
    for(let j=0;j<=24;j++){const a=j*.23,r=.5*(1-j/32);pts.push([x+d*Math.cos(a)*r,y+Math.sin(a)*r,.02]);}
    line(branches,.03,pts);
  }
  for(const [x,y] of [[-.27,1.13],[.23,1.81],[.32,2.48],[-.16,.65]]) {
    oval(tree,x,y,.33,.15,.19,.06);oval(tree,x,y,.394,.071,.092,.01);
  }
  function candle(g,x,y,z) {
    disc(g,x,y+.18,z,.067,.36);oval(g,x,y+.46,z,.083,.15,.059);oval(g,x,y+.46,z+.047,.037,.082,.026);
  }
  for(const [x,y] of [[-2.25,3.26],[-.72,4.25],[1.84,3.46],[2.62,3.5],[3.2,3.88]]) candle(tree,x,y,0);
  line(tree,.022,[[-1.37,3.41,0],[-1.37,2.96,0]]);
  oval(tree,-1.37,2.61,0,.38,.35,.32);
  for(const y of [2.28,2.94])disc(tree,-1.37,y,0,.13,.06);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;line(tree,.015,[[ -1.37+.1*Math.cos(a),2.91,.1*Math.sin(a)],[-1.37+.38*Math.cos(a),2.61,.32*Math.sin(a)],[-1.37+.1*Math.cos(a),2.31,.1*Math.sin(a)]]);}
  line(tree,.034,[[-1.37,2.25,0],[-1.35,2.06,0],[-1.43,1.94,.04]]);
  const palm=group(tree,.39,3.08,.32);palm.userData.action="hand";
  oval(palm,0,0,0,.24,.23,.09);
  for(let i=0;i<5;i++){const a=(i-2)*.45;line(palm,.057,[[Math.sin(a)*.16,.06,0],[Math.sin(a)*.36,.1+Math.cos(a)*.32,0]]);}
  function table(g,x,z,r,h) {
    disc(g,x,h,z,r,.09);disc(g,x,h+.052,z,r*.95,.023);
    for(let i=0;i<3;i++){const a=i*2.094;line(g,.05,[[x+r*.62*Math.cos(a),0,z+r*.62*Math.sin(a)],[x+r*.5*Math.cos(a),h,z+r*.5*Math.sin(a)]]);}
  }
  table(set,-2.18,-1.1,.41,.76);candle(set,-2.18,.83,-1.1);
  table(set,-2.26,2.23,.81,.62);
  for(let i=0;i<2;i++){const book=group(set,-2.53,.73+i*.095,2.36);book.rotation.y=.18+i*.12;box(book,0,0,0,.54,.092,.37);box(book,0,.003,.018,.5,.055,.35);}
  candle(set,-1.82,.7,2.26);
  const sofa=group(set,-3.6,0,2.23);sofa.rotation.y=.22;
  oval(sofa,0,.5,0,1.02,.37,.69);oval(sofa,0,.59,0,1,.35,.68);
  oval(sofa,0,1.05,-.46,1.03,.72,.26);oval(sofa,0,1.09,-.42,1,.69,.27);
  for(const x of [-.88,.88])oval(sofa,x,.67,0,.24,.39,.73);
  for(let i=0;i<4;i++){const swatch=box(sofa,.31,1.14+i*.095,-.17,.54,.1,.07);swatch.rotation.z=-.12;}
  const stool=group(set,3.23,0,2.35);disc(stool,0,.25,0,.73,.47);disc(stool,0,.495,0,.69,.025);
  for(let i=0;i<6;i++) {let a=i*1.047;oval(stool,.28*Math.cos(a),.52,.28*Math.sin(a),.17,.018,.16);}
  disc(stool,0,.52,0,.15,.03);
  box(set,4.24,.57,-1.63,.98,1.14,.65);
  for(const y of [.34,.78]){box(set,4.24,y,-1.285,.84,.35,.05);oval(set,4.24,y,-1.24,.06,.06,.05);}
  oval(set,4.24,1.35,-1.63,.16,.24,.15);
  for(let i=-1;i<=1;i++){line(set,.025,[[4.24,1.48,-1.63],[4.24+i*.22,1.85+(.13*(1-Math.abs(i))),-1.63]]);oval(set,4.24+i*.22,1.85+(.13*(1-Math.abs(i))),-1.63,.11,.11,.08);}
  const picture=group(back,-5.35,2.55,.09);picture.rotation.z=-.09;
  box(picture,0,0,0,.81,1.16,.09);box(picture,0,0,.06,.65,.99,.04);
  box(picture,0,0,.09,.55,.88,.025);
  outline(group(picture,0,0,.11),[[-.27,-.38],[-.12,.14],[.02,-.06],[.16,.22],[.27,-.38]]);
  outline(group(picture,0,0,.17),[[-.27,-.38],[-.16,-.16],[.09,-.09],[.27,-.27],[.27,-.38]]);
  const broom=group(set,3.49,2.05,-1.23); broom.rotation.z=-.85;
  line(broom,.045,[[0,0,0],[.04,1.1,0],[.25,2.1,0]]);
  for(let i=-4;i<=4;i++)line(broom,.043,[[i*.014,0,0],[i*.047,-.56,.03]]);
  function lips(parent,x,y,z,s) {
    const g=group(parent,x,y,z);g.scale.setScalar(s);g.userData.action="lips";
    const shape=new T.Shape();shape.moveTo(-.64,0);shape.bezierCurveTo(-.32,.15,-.27,.45,0,.24);shape.bezierCurveTo(.28,.44,.38,.15,.64,0);shape.bezierCurveTo(.29,-.34,-.24,-.35,-.64,0);
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.085,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:2}));
    line(g,.023,[[-.55,.006,.118],[-.24,.05,.118],[0,.032,.118],[.23,.08,.118],[.55,.025,.118]]);return g;
  }
  const mouth=lips(friends,0,.81,2.42,1.09);
  lips(friends,-1.06,.22,1.25,.4);lips(friends,.64,.27,.87,.49);
  for(let i=0;i<6;i++){const d=i%2?1:-1;line(friends,.028,[[d*.29,.09,3.1],[d*(.88+i*.08),.09,2.68],[d*(1.45+i*.08),.09,2.4-i*.38],[d*(1.92+i*.18),.09,2.47-i*.39]]);}
  const glasses=group(set,-2.36,.88,2.12); glasses.userData.action="glasses";glasses.rotation.x=-.48;
  for(const x of [-.13,.13]){
    const rim=mesh(glasses,new T.TorusGeometry(.117,.022,8,26),x,0,0);rim.scale.y=.74;
    oval(glasses,x,0,0,.105,.076,.013);
    line(glasses,.013,[[x*1.82,0,0],[x*1.85,0,-.23]]);
  }
  line(glasses,.018,[[-.03,0,0],[.03,0,0]]);
  const record=group(set,4.23,1.16,-1.47);record.userData.action="record";
  for(const r of [.28,.21,.15,.065])disc(record,0,(.29-r)*.09,0,r,.024);
  box(record,.08,.034,0,.04,.021,.19);box(record,.035,.034,.07,.11,.022,.035);
  const plane=group(set,2.8,2.98,-2.25);plane.rotation.z=.17;
  for(const d of [-1,1]){const wing=outline(plane,[[0,.44],[d*.38,-.26],[0,-.12]],.018);wing.rotation.x=-.64;wing.rotation.y=d*.39;}
  const chair=group(world,1.39,.09,-.12);chair.userData.action="chair";
  chair.rotation.y=-.32;
  box(chair,0,1.01,0,.92,.16,.75);box(chair,0,1.105,0,.85,.047,.69);
  for(const x of [-.43,.43])line(chair,.065,[[x,1,-.28],[x,1.63,-.43],[x-.06,2.03,-.57]]);
  for(const y of [1.64,2])box(chair,-.03,y,-.47-(y-1.64)*.34,.9,.122,.11);
  const legs=[];
  for(const [x,d,z] of [[-.36,-1,.27],[.36,1,.27],[-.36,-.77,-.25],[.36,.71,-.25]]){
    const leg=group(chair,x,1,z);legs.push(leg);
    line(leg,.071,[[0,0,0],[d*.18,-.43,d*.18],[d*.57,d<0?-.47:-.8,-d*.13],[d*.68,d<0?-.29:-.67,-d*.19]]);
  }
  line(chair,.062,[[-.43,1.53,-.32],[-.64,1.26,.03],[-.9,1.35,.17]]);
  const responsePath=new T.CatmullRomCurve3([[0,.82,2.42],[-.68,1.17,.15],[-.38,2.67,-.6],[1.37,3.45,-.78],[4.85,3.25,-1.81],[6.45,2.85,-1.88],[7.54,2.93,-1.91]].map(point));
  const sparks=group(world);
  for(let i=0;i<12;i++)oval(sparks,0,0,0,.06,.045,.045);
  sparks.visible=false;
  // A room in the lenses, built from repeated slices of the room's geometry.
  const lens=document.createElement("div");lens.className="studio-lens";lens.hidden=true;
  const close=document.createElement("button");close.textContent="放下眼镜";lens.append(close);
  const prism=document.createElement("canvas");prism.width=prism.height=512;lens.prepend(prism);
  canvas.parentElement.append(lens);
  const ctx=prism.getContext("2d");
  function paintLens(){
    renderLens();
    ctx.clearRect(0,0,512,512);
    for(let i=0;i<8;i++){ctx.save();ctx.translate(256,256);ctx.rotate(i*Math.PI/4);if(i%2)ctx.scale(1,-1);
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,255,-Math.PI/8,Math.PI/8);ctx.closePath();ctx.clip();
      ctx.drawImage(canvas,0,0,canvas.width,canvas.height,0,-100,258,200);ctx.restore();}
  }
  const grow = studioGrowth({world, shell, tree, wood, branches, back, frame, windowCorners, stairs, outside, enclosing, curtains, set, friends, mouth, plane, chair, legs, line});
  let stage=duration, running=0, step=0, wave=-1, age=0, walk=false;
  const stops=[[1.39,.09,-.12],[-.94,.09,1.71],[5.48,.12,-.83],[1.39,.09,-.12]].map(point);
  const from=new T.Vector3();let to=stops[0];
  const say=t=>{status.textContent=t;};
  function hideLens(){lens.hidden=true;say("");}
  close.addEventListener("click",hideLens,{signal});
  signal.addEventListener("abort",()=>lens.remove(),{once:true});
  function action(id){
    if(id==="chair" && !running){
      from.copy(chair.position); step=(step+1)%3;to=stops[step];running=.001;
      say(["又回到树下，随时可以再出发。","Chair Man 跑向朋友。","Chair Man 跑向打开的世界。"][step]);
    } else if(id==="hand" || id==="lips"){wave=0;say(id==="hand"?"向世界打个招呼。":"朋友的回应穿过树枝，向窗外跑去。");}
    else if(id==="record"){record.rotation.y+=Math.PI/3;wave=0;say("唱片上的圆环，沿着树枝荡开。");}
    else if(id==="glasses"){paintLens();lens.hidden=false;if(document.pointerLockElement===canvas)document.exitPointerLock();close.focus();say("透过万花筒，房间有了另一种样子。");}
  }
  const ray=new T.Raycaster(),uv=new T.Vector2();let down;
  canvas.addEventListener("pointerdown",e=>{down=[e.clientX,e.clientY];},{signal});
  canvas.addEventListener("pointerup",e=>{
    if(!down || e.button!==0 || stage<duration)return;
    const locked=document.pointerLockElement===canvas;
    if(!locked && Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
    down=null;const r=canvas.getBoundingClientRect();uv.set(locked?0:2*(e.clientX-r.left)/r.width-1,locked?0:1-2*(e.clientY-r.top)/r.height);
    ray.setFromCamera(uv,camera);
    let obj=ray.intersectObjects(world.children,true).find(hit=>hit.object.visible && hit.object.parent!==sparks)?.object;
    while(obj && !obj.userData.action)obj=obj.parent;
    if(obj)action(obj.userData.action);
  },{signal});
  return {
    mode(value){walk=value;if(walk)walker.reset(camera.position);hideLens();},
    duration,
    assemble(t){
      if(t===duration && stage===duration && grow.ready) return;
      if(t===0){
        running=0; step=0; wave=-1; sparks.visible=false; age=0;
        record.rotation.y=0; hideLens();
      }
      stage=t;
      grow.seek(t);
      readingGallery.seek(t);
    },
    update(dt){
      age+=dt;
      if(walk)walker.constrain(camera.position);
      if(stage<duration){sparks.visible=false;return;}
      if(running){running=Math.min(1,running+dt*.65);const t=running;
        chair.position.lerpVectors(from,to,t*t*(3-2*t));chair.position.y+=Math.abs(Math.sin(t*Math.PI*5))*.17;
        legs.forEach((g,i)=>g.rotation.x=Math.sin(t*Math.PI*10+i*Math.PI/2)*.42);
        if(t===1){running=0;legs.forEach(g=>g.rotation.x=0);wave=0;}
      } else chair.rotation.z=Math.sin(age*1.75)*.025;
      plane.rotation.z=.14+Math.sin(age*1.1)*.075;
      sparks.visible=wave>=0;
      if(wave>=0){wave+=dt*.48;sparks.children.forEach((p,i)=>{const t=wave-i*.024;p.visible=t>=0&&t<=1;if(p.visible)p.position.copy(responsePath.getPointAt(t));});
        mouth.rotation.z=Math.sin(wave*18)*.06;if(wave>1.3){wave=-1;mouth.rotation.z=0;}}
    }
  };
}

