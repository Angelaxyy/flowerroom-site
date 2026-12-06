import * as T from "three";

import {windowSurface,elevationRows,bentElevation,floweringWall} from "./window-wall.js";
import { gardenEnvelope } from "./garden-envelope.js";
import { entranceDuration, loop, swimDrawing } from "./swim-drawing.js";

const vec = (x,y,z) => new T.Vector3(x,y,z);

export function lakeGarden(world, camera, canvas, status, scene, signal) {
  const white = new T.MeshLambertMaterial({color: 0xffffff});
  const reflectedLight=new T.DirectionalLight(0xffffff,.72);
  reflectedLight.position.set(-4,3,-6);
  world.add(reflectedLight);
  world.background = new T.Color(0xe4e4e4);
  function group(parent, x=0, y=0, z=0) {
    const node = new T.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  function mesh(parent, geometry, x,y,z) {
    const node = new T.Mesh(geometry,white);
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  const sphere = new T.SphereGeometry(1,28,18), cube = new T.BoxGeometry();
  function oval(parent,x,y,z,w,h,d) {
    const node = mesh(parent,sphere,x,y,z);
    node.scale.set(w,h,d);
    return node;
  }
  function box(parent,x,y,z,w,h,d) {
    const node = mesh(parent,cube,x,y,z);
    node.scale.set(w,h,d);
    return node;
  }
  function stem(parent,r,points) {
    return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),32,r,8,false),0,0,0);
  }
  function blossom(parent,x,y,z,size) {
    const flower = group(parent,x,y,z);
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      oval(flower,Math.sin(a)*size*.62,Math.cos(a)*size*.62,0,size*.38,size*.65,size*.18).rotation.z=-a;
    }
    oval(flower,0,0,size*.12,size*.27,size*.27,size*.2);
  }
  const shell=group(world), landscape=group(world);
  // One continuous rear wall, with real openings onto a miniature landscape.

  const {width,depth,height}=scene;
  const back=-depth/2, half=width/2;
  const span=.94*half;
  const surfacePoint=windowSurface(span,back,height);

  const windows=[[-2.65,3.3,3.05,2.38],[1.68,1.96,1.26,1.12],[5.16,2.78,1.52,1.82],[2.45,4.76,.86,.92]];
  // Smaller openings below the window table keep the low sightline open.
  windows.push([2.86,.48,.64,.26],[5.18,.49,.82,.26],[.24,4.90,.41,.50]);
  const frames=windows.map(([x,y,rx,ry])=>{

    const edge=Array.from({length:80},(_,i)=>{
      const a=i*Math.PI/40;
      return surfacePoint(x+rx*Math.cos(a),y+ry*Math.sin(a),.16);
    });
    return new T.CatmullRomCurve3(edge,true);
  });
  const rows=elevationRows(height,windows);
  mesh(shell,bentElevation(span,height,windows,rows,surfacePoint),0,0,0);
  const wallSurface=white.clone();
  const wallCut=new T.Plane(vec(0,-1,0),0);
  wallSurface.clippingPlanes=[wallCut];
  shell.children[0].material=wallSurface;
  for(const aperture of frames.slice(4)){
    const rim=new T.Mesh(new T.TubeGeometry(aperture,64,.053,8,true),wallSurface);
    shell.add(rim);
  }
  const envelope=gardenEnvelope(world,shell,white,wallSurface,width,depth,height,surfacePoint,rows);
  const bloomWall=floweringWall(shell,wallSurface,surfacePoint);
  landscape.position.z=back+3.1;
  landscape.scale.set(1.5,1.4,1.3);
  for(let i=0;i<9;i++){
    const x=-12+i*3;
    const peak=mesh(landscape,new T.ConeGeometry(3.2,3+Math.sin(i*2)*1.3,5),x,2,-11-i%2);
    peak.rotation.y=i;
  }
  oval(landscape,0,.94,-7.3,12,.14,3.2);
  oval(landscape,0,.97,-9.6,13,.29,1.8);
  for(let i=0;i<45;i++){
    const h=.55+(.5+.5*Math.sin(i*32))*.95;
    mesh(landscape,new T.ConeGeometry(h*.31,h,7),-10+i*.46,1.05+h/2,-8.5+Math.cos(i)*.45);
  }
  const vines=group(world);
  const vineCurve=new T.CatmullRomCurve3([[-4.9,0,-3.6],[-4.7,1.9,-3.7],[-4.1,3.2,-4],[-3.4,4.3,-4.05],[-1.4,4.63,-3.9],[.3,4.55,-4]].map(p=>surfacePoint(p[0]*1.4,p[1]*1.3,.24)));
  for(let i=0;i<10;i++){
    const leaf=oval(vines,-3.45+i*.36,4.30+Math.sin(i*.32)*.27,-3.9,.12,.32,.045);
    leaf.rotation.z=(i%2?1:-1)*.86;
  }
  blossom(vines,-3.9,3.63,-3.87,.26);
  blossom(vines,.28,4.52,-3.96,.21);
  blossom(vines,-.66,4.35,-3.86,.22);
  for(const node of vines.children){
    const {x,y}=node.position;
    node.position.copy(surfacePoint(x*1.4,y*1.3,.25));
    node.scale.multiply(vec(1.4,1.3,1));
  }
  const furniture=group(world);
  const rug=group(furniture,2.7,.035,1.05);
  const petals=6;
  function rugPoint(a){
    const r=1.36+.42*Math.cos(petals*a);
    return vec(r*Math.cos(a),.048,r*.86*Math.sin(a));
  }
  const rugPoints=Array.from({length:144},(_,i)=>rugPoint(i*Math.PI/72));
  const footprint=new T.Shape(rugPoints.map(p=>new T.Vector2(p.x,-p.z)));
  const mat=mesh(rug,new T.ExtrudeGeometry(footprint,{depth:.027,bevelThickness:.018,bevelSize:.018,bevelSegments:2}),0,0,0);
  mat.rotation.x=-Math.PI/2;
  for(let i=0;i<petals;i++){
    const a=2*Math.PI*i/petals;
    const vein=oval(rug,.78*Math.cos(a),.046,.70*Math.sin(a),.48,.025,.11);
    vein.rotation.y=-a;
  }
  oval(rug,0,.065,0,.22,.07,.19);
  const hem=new T.CatmullRomCurve3(rugPoints.map(p=>p.clone().add(rug.position)),true);

  const sill=group(furniture,4.52,0,-4.95);
  const baseShape=new T.Shape();
  baseShape.moveTo(-1.28,1.22);
  baseShape.bezierCurveTo(-.96,.97,-.89,.46,-1.12,.06);
  baseShape.lineTo(-.61,.06);
  baseShape.bezierCurveTo(-.50,.90,.80,1.04,.93,.06);
  baseShape.lineTo(1.40,.06);
  baseShape.bezierCurveTo(1.43,.57,1.30,1.04,1.53,1.22);
  baseShape.closePath();
  mesh(sill,new T.ExtrudeGeometry(baseShape,{depth:.43,bevelSize:.07,bevelThickness:.06,bevelSegments:3}),0,0,-.22);
  oval(sill,0,1.28,0,1.78,.13,.69);
  const lip=loop(sill.position.clone().add(vec(0,1.28,0)),vec(1.78,0,0),vec(0,0,.69));
  const ornament=group(sill,-.30,1.40,0);
  oval(ornament,0,.045,0,.44,.066,.24);
  const profile=[[-.28,.08],[-.50,.28],[-.48,.58],[-.14,.90],
    [-.12,1.23],[-.17,1.52],[.08,1.65],[.38,1.45],[.34,1.12],
    [.28,.88],[.40,.51],[.36,.22],[.20,.08]];
  const outline=new T.CatmullRomCurve3(profile.map(([x,y])=>ornament.localToWorld(vec(x,y,0))),true);
  const beads=[];
  for(let i=0;i<9;i++){
    const t=i/8,r=.12-.082*t;
    const bead=oval(ornament,-.16+.32*Math.sin(t*2.18),.18+1.23*t,.025,r,r,r);
    beads.push({bead,r});
  }
  const sprout=group(sill,.62,1.39,.02);
  stem(sprout,.036,[[0,0,0],[.27,.14,0],[.42,.55,0],[.37,.91,0],[.13,1.05,0],[-.03,.96,0],[.03,.82,0],[.19,.86,0]]);
  oval(sprout,.15,.13,.01,.23,.09,.09).rotation.z=.34;
  const sofa=group(furniture,-3.15,0,-.90);
  sofa.rotation.y=.27;
  oval(sofa,-1.32,.56,.32,.23,.23,.23);
  oval(sofa,1.39,.59,.22,.23,.23,.23);
  oval(sofa,0,.37,0,1.51,.34,.70);
  oval(sofa,0,.57,.10,1.34,.22,.59);
  const backrest=new T.CatmullRomCurve3([[-1.32,.56,.32],[-1.28,.91,-.22],[-.91,1.19,-.45],[-.3,1.14,-.46],[.55,.97,-.43],[1.19,.71,-.32],[1.39,.59,.22]].map(p=>sofa.localToWorld(vec(...p))));
  oval(sofa,-.59,.88,-.15,.42,.34,.18).rotation.z=-.29;
  const coat=oval(sofa,.79,.78,-.20,.36,.13,.43);
  coat.rotation.x=-.47;
  const table=group(furniture,.22,0,.30);
  const legs=[];
  for(const x of [-.61,.61]) for(const z of [-.29,.29]) legs.push(oval(table,x,.28,z,.12,.29,.12));
  const tabletop=oval(table,0,.58,0,.99,.14,.56);
  const book=group(table,-.22,.73,.11);
  book.rotation.y=-.12;
  for(const sign of [-1,1]){
    box(book,sign*.166,0,0,.34,.035,.43);
    box(book,sign*.158,.030,0,.305,.04,.39).rotation.z=sign*.045;
    for(let j=0;j<3;j++) box(book,sign*.16,.055,-.09+j*.072,.18,.006,.009);
  }
  const cup=mesh(table,new T.CylinderGeometry(.098,.084,.19,28),.45,.79,-.08);
  oval(cup,0,.096,0,.081,.009,.081);
  const phone=box(table,.31,.726,.19,.16,.025,.27);
  phone.rotation.y=.19;
  const globe=group(table,.16,.705,-.17);
  mesh(globe,new T.TorusGeometry(.20,.022,10,48),0,.20,0);
  mesh(globe,new T.TorusGeometry(.20,.015,8,48),0,.20,0).rotation.y=1.18;
  blossom(globe,0,.20,.01,.095);
  const smallOrb=group(table,-.56,.69,-.12);
  oval(smallOrb,0,.095,0,.11,.11,.11);
  const garden=group(world), grass=group(garden,1.85,.26,-5.65);
  oval(garden,1.85,.16,-5.65,1.24,.23,.71);
  for(let i=0;i<36;i++){
    const a=i*2.39996, r=Math.sqrt(i/36);
    const leaf=oval(grass,Math.cos(a)*r, .25+r*.09,Math.sin(a)*r*.48,.080,.34+.18*Math.sin(i*2),.045);
    leaf.rotation.z=-Math.cos(a)*.56;
    leaf.rotation.x=Math.sin(a)*.35;
  }
  for(const [x,y] of [[-.62,1.0],[.03,1.33],[.63,.88]]){
    stem(grass,.024,[[x*.8,0,0],[x*.86,y*.55,.08],[x,y,.03]]);
    blossom(grass,x,y,.03,.18);
  }
  const school=group(world), fishes=[];
  for(let i=0;i<3;i++){
    const fish=group(school);
    oval(fish,0,0,0,.35,.155,.095);
    for(const sign of [-1,1]) oval(fish,.36,sign*.059,0,.13,.067,.039).rotation.z=sign*.6;
    oval(fish,.02,.12,0,.13,.059,.044).rotation.z=.22;
    for(const side of [-1,1]) oval(fish,-.21,.045,side*.075,.027,.03,.013);
    fishes.push(fish);
  }
  let elapsed=0, stageTime=entranceDuration, page=-1, greeting=0, nearFish=false, nearGrass=false;
  const ray=new T.Raycaster(), point=new T.Vector2();
  let press=null;
  canvas.addEventListener("pointerdown",e=>{press=[e.clientX,e.clientY];},{signal});
  canvas.addEventListener("pointerup",e=>{
    if(!press || e.button!==0) return;
    const moved=Math.hypot(e.clientX-press[0],e.clientY-press[1]); press=null;
    const locked=document.pointerLockElement===canvas;
    if(stageTime<entranceDuration || (!locked && moved>5)) return;
    const rect=canvas.getBoundingClientRect();
    point.set(locked?0:2*(e.clientX-rect.left)/rect.width-1,locked?0:1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(point,camera);
    let node=ray.intersectObjects(world.children,true)[0]?.object;
    while(node && node!==book) node=node.parent;
    if(node){page=(page+1)%scene.lakeGarden.pages.length; status.textContent=`小册子 · ${page+1} / ${scene.lakeGarden.pages.length}　${scene.lakeGarden.pages[page]}`;}
  },{signal});
  const edge=loop(vec(.22,.58,.30),vec(.99,0,0),vec(0,0,.56));
  const trim=white.clone();
  trim.clippingPlanes=wallSurface.clippingPlanes.slice(-1);
  vines.traverse(node=>{ if(node.isMesh) node.material=trim; });
  const line=(curve,radius,start,end)=>({curve,radius,start,end,material:frames.includes(curve)||curve===vineCurve?trim:white});
  const home=i=>vec(1.42+i*.47,2.3+i*.23,-1.73-i*.37);
  const draw=swimDrawing(world,white,fishes,[
    {entry:vec(-1.5,1.65,1.6),home:home(0),lines:[
      line(backrest,.23,1.3,4.3),line(frames[0],.09,6.6,12.9),line(vineCurve,.12,14,17.4)]},
    {entry:vec(.6,1.35,1.8),home:home(1),lines:[
      line(edge,.052,1.9,5.1),line(frames[1],.07,7.8,11.1),line(frames[3],.065,12.4,15.2)]},
    {entry:vec(2.4,1.9,1.4),home:home(2),lines:[
      line(hem,.027,2.2,5.4),line(lip,.055,7.15,10.35),
      line(outline,.049,11.1,13.95),line(frames[2],.085,14.4,17.6)]}
  ]);
  const beat=T.MathUtils.smootherstep;
  const cushions=sofa.children.map(node=>({node,size:node.scale.clone(),y:node.position.y}));
  const tableObjects=[book,cup,phone,globe,smallOrb].map(node=>({node,restY:node.position.y}));
  const foliage=vines.children.map(node=>({node,size:node.scale.clone()}));
  function assemble(time){
    stageTime=time;
    draw(time);
    bloomWall(time);
    for(const {node,size,y} of cushions){
      const start=1.38+.52*(node.position.x+1.32);
      const fill=beat(time,start,start+1.65);
      node.visible=fill>0;
      node.scale.set(size.x*fill,size.y*fill*fill,size.z*fill);
      node.position.y=y-size.y*(1-fill*fill);
    }
    const spread=beat(time,2.1,4.85);
    tabletop.visible=spread>0;
    tabletop.scale.set(.99*spread,.14*spread,.56*spread);
    for(const leg of legs){
      const reach=beat(time,3.05,5.25);
      leg.visible=reach>0;
      leg.scale.y=.29*reach;
      leg.position.y=.57-.29*reach;
    }
    tableObjects.forEach(({node,restY},i)=>{
      const place=beat(time,3.65+.14*i,5.2+.14*i);
      node.visible=place>0;
      node.position.y=restY+.36*(1-place);
      node.rotation.z=(1-place)*.52;
    });
    const horizon=beat(time,9.3,13.8);
    landscape.visible=horizon>0;
    landscape.scale.y=1.4*horizon;
    const rise=beat(time,8.75,16.3);
    shell.visible=rise>0;
    wallCut.constant=(height+.15)*rise-.07;
    const cover=beat(time,14,18.3);
    envelope.finishRoof(cover);
    envelope.growRelief(beat(time,14.05,18.95));
    for(const {node,size} of foliage){
      const bud=15.3+(node.position.x+4)*.43;
      const open=beat(time,bud,bud+.85);
      node.visible=open>0;
      node.scale.copy(size).multiplyScalar(open);
    }
    rug.visible=time>2.25;
    rug.scale.setScalar(beat(time,2.25,4.95));
    const riseTable=beat(time,7.30,10.25);
    sill.visible=riseTable>0;
    sill.scale.y=riseTable;
    ornament.visible=time>10.9;
    beads.forEach(({bead,r},i)=>bead.scale.setScalar(r*beat(time,11.1+i*.23,11.7+i*.23)));
    sprout.scale.setScalar(beat(time,11.8,14.4));
    garden.visible=time>8;
    garden.scale.y=beat(time,8,10.4);
  }
  function constrain(x,z,rx,rz){
    const dx=(camera.position.x-x)/rx, dz=(camera.position.z-z)/rz, d=Math.hypot(dx,dz);
    if(d<1){camera.position.x=x+rx*(d?dx/d:0);camera.position.z=z+rz*(d?dz/d:1);}
  }
  return {duration:entranceDuration,assemble,mode(){nearFish=false;nearGrass=false;},update(dt,walking,orbitTarget){
    envelope.cutaway(camera.position,orbitTarget,walking);
    landscape.visible=stageTime>9.3 && (walking || camera.position.z>=back);
    elapsed+=dt;
    if(walking){
      camera.position.x=T.MathUtils.clamp(camera.position.x,-half+.23,half-.23);
      camera.position.z=T.MathUtils.clamp(camera.position.z,back+.32,-back-.24);
      constrain(-3.15,-.90,1.67,.9); constrain(.22,.30,1.1,.69); constrain(1.85,-5.65,1.37,.84);
      constrain(sill.position.x,sill.position.z,1.96,.89);
      constrain(-6.60,.15,.93,2.05);
      constrain(5.14,.56,.85,1.90);
      envelope.constrain(camera.position);
    }
    const distance=(x,z)=>Math.hypot(camera.position.x-x,camera.position.z-z);
    const f=walking && distance(1.32,-1.75)<2.05, g=walking && distance(1.85,-5.65)<1.9;
    if(f && !nearFish){greeting=2.6;status.textContent="鱼群摆了摆尾巴，游向圆窗。";}
    if(g && !nearGrass) status.textContent="近处的草叶轻轻向你点头。";
    nearFish=f;nearGrass=g;
    greeting=Math.max(0,greeting-dt);
    const wave=Math.sin(Math.PI*greeting/2.6);
    grass.rotation.z=(nearGrass?.14:.025)*Math.sin(elapsed*2.7);
    fishes.forEach((fish,i)=>{
      if(stageTime<entranceDuration) return;
      fish.rotation.set(0,0,0);
      fish.visible=true;
      fish.scale.setScalar(1);

      fish.position.set(1.42+i*.47+Math.sin(elapsed*.7+i)*.15-wave*.93,
        2.3+i*.23+Math.sin(elapsed*1.6+i)*.065+wave*.18,-1.73-i*.37-wave*.56);
      fish.rotation.y=.17*Math.sin(elapsed*3+i);
    });
  }};
}


















