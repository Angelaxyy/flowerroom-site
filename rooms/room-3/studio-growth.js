import { CatmullRomCurve3, MathUtils, Vector3 } from "three";

export const duration = 17;
const progress = (t, start, end) => MathUtils.smoothstep(t, start, end);
const path = points => new CatmullRomCurve3(points.map(p => new Vector3(...p)));

// TubeGeometry stores each ring's triangles together. Reveal the very same
// surface that remains in the walkable room.
function trace(mesh, fraction) {
  const count = mesh.geometry.index.count;
  mesh.visible = fraction > 0;
  mesh.geometry.setDrawRange(0, Math.floor(fraction * count / 3) * 3);
}

export function studioGrowth({world, shell, tree, wood, branches, back, frame, windowCorners, stairs,
  outside, enclosing, curtains, set, friends, mouth, plane, chair, legs, line}) {
  const greeting = line(world,.039,[[0,.78,2.42],[-.32,.37,2.09],[-.84,.045,1.51],
    [-.94,.04,.62],[-.54,.057,-.22],[-.5,.1,-.8]]);
  const approach = path([[-6.7,.04,.2],[-3.15,.04,.9],[-1.42,.04,1.68],[-.83,.04,1.57]]);
  const cross = path([[-.83,.04,1.57],[-2.1,.04,.63],[-3.35,.04,-1.7],[-3.85,.04,-3.52]]);
  const returning = path([[-3.85,.78,-5.51],[-3.85,.36,-4.27],[-3.78,.04,-3.33],
    [-2.4,.04,-1.87],[-.84,.07,.63],[.48,.08,.72],[1.39,.09,-.12]]);
  const corners=[...windowCorners,windowCorners[0]];
  const start=corners[0].toArray();
  const takeoff=path([[2.7,3.88,-.8],[3.58,4.13,-1.19],[5.01,3.27,-2.42],start]);
  const landing=path([start,[6.96,2.12,-2.74],[6.34,2.86,-2.03],[4.61,3.27,-1.78],[2.8,2.98,-2.25]]);
  const otherTree = tree.children.filter(n => n !== wood && n !== branches);
  const floor = shell.children.filter(n=>![back,frame,stairs,outside,enclosing,curtains].includes(n));
  const furniture = set.children.filter(n=>n!==plane).map(node=>({node,y:node.position.y}));
  const chairHome = chair.position.clone();
  let ready = false;
  function seek(t) {
    ready = t >= duration;
    chair.visible = t > .45;
    let stride = 0;
    if (t < 3.15) {
      const u=progress(t,.45,3.15);
      chair.position.copy(approach.getPointAt(u));
      stride=u*4;
    } else if (t < 11.6) {
      const u=progress(t,7.8,11.6);
      chair.position.copy(cross.getPointAt(u));
      stride=u*6;
    } else if (t < 13.3) {
      const u=MathUtils.clamp((t-11.6)/1.7,0,1);
      chair.position.set(-3.85,.04+.74*u,-3.52-1.99*u);
      stride=u*5;
    } else {
      const u=progress(t,13.3,16.75);
      chair.position.copy(returning.getPointAt(u));
      stride=u*7;
    }
    const foot=Math.sin(stride*Math.PI*2);
    chair.position.y+=Math.abs(foot)*.12;
    chair.rotation.z=foot*.055;
    legs.forEach((leg,i)=>leg.rotation.x=foot*(i%2?-.52:.52));
    if(ready)chair.position.copy(chairHome);

    // One greeting bends down to the floor, becoming a root.
    friends.visible=t>=2.7;
    friends.children.forEach((node,i)=>{
      const u=progress(t,2.7+i*.16,3.35+i*.16);
      if(node.isMesh)trace(node,u);
      else {node.visible=u>0;node.rotation.x=(1-u)*Math.PI/2;}
    });
    mouth.rotation.z=Math.sin(progress(t,3.1,4.1)*Math.PI*2)*.14;
    trace(greeting,progress(t,3.45,5.25));
    wood.children.forEach(node=>trace(node,progress(t,5.18,7.55)));
    branches.children.forEach((node,i)=>{
      const start=i<8?6.58+Math.floor(i/2)*.14:7.3+(i-8)*.04;
      trace(node,progress(t,start,start+1.65));
    });
    otherTree.forEach(node=>{node.visible=t>=7.95;});
    // The branch releases a paper plane. Its nose follows the four actual
    // perimeter edges, then doubles back through the finished opening.
    plane.visible=t>=8.33;
    const lap=MathUtils.clamp((t-9.65)/2.8,0,1)*4;
    if(t<9.65)plane.position.copy(takeoff.getPointAt(progress(t,8.33,9.65)));
    else if(t<12.45){
      const edge=Math.min(3,Math.floor(lap));
      plane.position.lerpVectors(corners[edge],corners[edge+1],lap-edge);
    } else plane.position.copy(landing.getPointAt(progress(t,12.45,14.4)));
    plane.rotation.z=.17+.52*Math.sin(Math.PI*lap/2)+.32*Math.sin(Math.PI*progress(t,8.33,9.65));
    frame.children.forEach((edge,i)=>trace(edge,i<4?MathUtils.clamp(lap-i,0,1):progress(t,12.45,13.45)));

    stairs.children.forEach((step,i)=>{
      const u=progress(t,11.25+i*.34,11.65+i*.34);
      step.visible=u>0;
      step.scale.y=Math.max(.001,u);
      step.position.y=.075*(i+1)*u;
    });
    const unfold=progress(t,12.45,14.7);
    back.visible=unfold>0;
    back.rotation.x=-(1-unfold)*Math.PI/2;
    outside.visible=t>12.45;
    outside.scale.y=Math.max(.001,progress(t,12.45,14.9));
    enclosing.visible=t>=13;
    enclosing.children.forEach((panel,i)=>{
      const u=progress(t,13+i*.18,15.1+i*.18);
      if(i<3){panel.scale.y=Math.max(.001,u);panel.position.y=2.55*u;}
      else {panel.scale.y=Math.max(.001,u);panel.position.z=-8+8*u;}
    });
    curtains.children.forEach(drape=>{
      const u=progress(t,14.8,16.35);
      drape.visible=u>0;drape.scale.y=Math.max(.001,u);drape.position.y=5.05*(1-u);
    });
    floor.forEach(node=>{node.visible=t>13.4;});
    furniture.forEach(({node,y})=>{
      const delay=(node.position.x+6)*.07;
      const u=progress(t,13.8+delay,16.1+delay);
      node.visible=u>0;
      node.position.y=y-(1-u)*2.5;
    });
  }
  return {seek,get ready(){return ready;}};
}
