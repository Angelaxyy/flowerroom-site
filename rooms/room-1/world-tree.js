import { addObservatory } from "./observatory.js";
import { treeEnclosure } from "./tree-enclosure.js";
import * as T from "three";

const vec = point => new T.Vector3(...point);
const up = new T.Vector3(0, 1, 0);

// Taper each ring along a curved centerline, keeping the faceted silhouette.
function limb(points, radius, tip) {
  const curve = new T.CatmullRomCurve3(points.map(vec));
  const rings = 64, sides = 8;
  const geometry = new T.TubeGeometry(curve, rings, 1, sides, false);
  const pos = geometry.attributes.position;
  const vertex = new T.Vector3();
  for (let i = 0; i <= rings; i++) {
    const center = curve.getPointAt(i / rings);
    const scale = T.MathUtils.lerp(radius, tip, i / rings);
    for (let j = 0; j <= sides; j++) {
      const index = i * (sides + 1) + j;
      vertex.fromBufferAttribute(pos,index).sub(center).multiplyScalar(scale).add(center);
      pos.setXYZ(index,vertex.x,vertex.y,vertex.z);
    }
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function buildTree(world, scene) {
  const layout = scene.worldTree;
  const chalk = new T.MeshStandardMaterial({ color: 0xffffff, flatShading: true });
  function mesh(geometry, material, position, parent = world) {
    const item = new T.Mesh(geometry, material);
    item.position.fromArray(position);
    parent.add(item);
    return item;
  }
  const cues = [];
  function cue(start, duration, apply, linear = false) {
    cues.push({start,duration,apply,linear});
  }
  // The bird touches the ground before the first shoot appears.
  const touchDown = 3.2;
  function growthCue(start, duration, apply) {
    cue(touchDown + start, duration, apply);
  }
  function grow(item,start,duration) {
    const count=item.geometry.index.count;
    growthCue(start,duration,p => item.geometry.setDrawRange(0,3*Math.floor(count*p/3)));
    return item;
  }
  // A branch-tip widens like a leaf along its seam, at its final location.
  function spread(item,start,duration) {
    const width=item.scale.x;
    growthCue(start,duration,p=>{
      item.visible=p>0;
      item.scale.x=width*p;
    });
  }
  function branch(points, radius, tip, start = 1.1 + Math.max(0,points[0][1])*.36, duration = 2.4) {
    return grow(mesh(limb(points,radius,tip), chalk, [0,0,0]),start,duration);
  }
  branch([[0,-.35,0],[-.7,1.6,0],[-1.18,3.1,-.15],[-.25,4.75,-.1],
    [1.05,6.5,-.05],[.88,7.9,-.15],[-.35,9.4,-.08],[.48,10.6,-.18],[.3,11.8,-.4]],1.73,.48,0,4.7);
  const winding=[];
  for(let i=0;i<=24;i++) {
    const t=i/24, angle=t*Math.PI*4.2;
    const radius=1.35-.8*t;
    const center=-Math.sin(t*Math.PI*2)*.9;
    winding.push([center+radius*Math.cos(angle),t*10.4,radius*Math.sin(angle)]);
  }
  branch(winding,.26,.085,.8,4.7);
  for (let i=0;i<7;i++) {
    const x=Math.cos(i*2*Math.PI/7), z=Math.sin(i*2*Math.PI/7);
    branch([[-.65,2.05,0],[x*.86,.78,z*.83],[x*2.15,.22,z*1.9],[x*3.85,.04,z*3.25]],.63,.045);
  }
  // Two sweeping crown limbs leave a window above the central resting platform.
  for (const sign of [-1,1]) {
    const rise=sign===1 ? .75 : 0;
    branch([[-.35,9.4,-.08],[sign*2.2,10.25,-.6],[sign*4.5,10.7+rise,-1.15],
      [sign*6.6,12.4+rise,-.9],[sign*8.6,13+rise,-.7],[sign*10.4,15.2,-1.4]],.85,.065);
    branch([[sign*4.5,10.7+rise,-1.15],[sign*3.9,12.4,-1.6],[sign*4.45,13.7,-2.1],
      [sign*6.3,15.7,-2.3]],.51,.045);
    branch([[sign*6.6,12.4+rise,-.9],[sign*8,12.35+rise,-2],[sign*10.9,13.6,-3.3]],.32,.045);
  }
  const cylinder = (top, bottom, height, sides=32) => new T.CylinderGeometry(top,bottom,height,sides);
  const ball = () => new T.SphereGeometry(1,16,10);
  const box = (x,y,z) => new T.BoxGeometry(x,y,z);
  const frameAt = treeEnclosure(world, mesh, branch, growthCue, chalk);
  addObservatory(world, mesh, growthCue, chalk);
  // Swept walkway with separate edge strips; its centerline also guides the camera.
  function walkway(curve, width, material, start) {
    const vertices=[], indices=[], edges=[[],[]];
    for(let i=0;i<=36;i++){
      const t=i/36, center=curve.getPoint(t), tangent=curve.getTangent(t);
      const across=new T.Vector3(-tangent.z,0,tangent.x).normalize().multiplyScalar(width/2);
      for(const [side,sign] of [[0,-1],[1,1]]){
        const edge=center.clone().addScaledVector(across,sign);
        vertices.push(edge.x,edge.y,edge.z);
        edges[side].push(edge);
      }
      if(i){const n=i*2; indices.push(n-2,n-1,n,n,n-1,n+1);}
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    grow(mesh(geometry,material,[0,0,0]),start,1.45);
    for(const edge of edges) grow(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge),36,.035,6,false),chalk,[0,.02,0]),start,1.45);
    if(curve instanceof T.QuadraticBezierCurve3){
      // A single outside rail lets the player still look into the crown.
      const rail=edges[0].slice(4,-4).map(p=>p.clone().addScaledVector(up,.53));
      grow(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rail),32,.025,6,false),chalk,[0,0,0]),start+.35,1.25);
      for(let j=4;j<=32;j+=7){
        const p=edges[0][j];
        const post=mesh(new T.CylinderGeometry(.022,.031,.53,7),chalk,p.toArray());
        growthCue(start+.35+j/36,.3,t=>{
          post.visible=t>0;post.scale.y=t;post.position.y=p.y+.265*t;
        });
      }
    }
  }
  const pathStone=new T.MeshStandardMaterial({ color:0xffffff, side:T.DoubleSide });
  walkway(new T.CatmullRomCurve3([[.6,.055,11.34],[-1.3,.055,9.65],[-1.2,.055,7.5],[0,.055,5]].map(vec)),2.35,pathStone,5.5);
  const anchors = [];
  for (const stand of layout.stands) {
    const group = new T.Group();
    group.position.fromArray(stand.position);
    world.add(group);
    const opening = 7.6 + stand.position[1]*.36;
    const baseTime = opening - .85;
    const part = (shape, at, mat=chalk) => mesh(shape,mat,at,group);
    const foot = part(cylinder(.72,.83,.15),[0,.075,0],chalk);
    spread(foot,baseTime,.55);
    const stem = part(cylinder(.44,.55,.72,8),[0,.5,0]);
    growthCue(baseTime+.2,.65,p=>{
      stem.visible=p>0;
      stem.scale.y=p;
      stem.position.y=.14+.36*p;
    });
    spread(part(cylinder(.65,.55,.09),[0,.9,0],chalk),opening,.55);
    const propStart=group.children.length;
    switch (stand.id) {
      case "tarot":
        for (const i of [-1,0,1]) {
          const card = part(box(.32,.54,.055),[i*.21,1.21,.06-Math.abs(i)*.08]);
          card.rotation.z = -i*.23;
        }
        break;
      case "orb": part(ball(),[0,1.31,0]).scale.setScalar(.36); break;
      case "bagua": {
        const disk = part(cylinder(.45,.45,.12,8),[0,1.37,0]);
        disk.rotation.x = Math.PI/2;
        part(ball(),[0,1.37,.08],chalk).scale.set(.18,.18,.04);
        break;
      }
      case "angel":
        part(new T.ConeGeometry(.24,.63,8),[0,1.3,0]);
        part(ball(),[0,1.68,0]).scale.setScalar(.14);
        for (const sign of [-1,1]) {
          const wing = part(new T.OctahedronGeometry(1),[sign*.24,1.46,0]);
          wing.scale.set(.14,.37,.09); wing.rotation.z = -sign*.54;
        }
        break;
      case "runes":
        for (const [x,z] of [[-.25,.12],[.2,.15],[0,-.2]]) {
          part(new T.DodecahedronGeometry(.21),[x,1.09,z],chalk);
          part(box(.035,.18,.035),[x,1.12,z+.18],chalk).rotation.z=.22;
        }
        break;
      case "mirror":
        part(ball(),[0,1.45,0],chalk).scale.set(.39,.55,.09);
        part(ball(),[0,1.45,.055]).scale.set(.32,.47,.06);
        break;
      case "ibis": {
        const bird=new T.Group();
        world.add(bird);
        bird.name='引路的朱鹭';
        mesh(ball(),chalk,[0,1.25,0],bird).scale.set(.32,.21,.18);
        mesh(limb([[.1,1.3,0],[.15,1.59,0],[.25,1.7,0],[.47,1.61,0],[.52,1.5,0]],.09,.025),chalk,[0,0,0],bird);
        for (const z of [-.08,.08]) mesh(cylinder(.018,.02,.22,6),chalk,[0,1.05,z],bird);
        const wings=[-1,1].map(side=>{
          const joint=new T.Group();
          joint.position.set(0,1.32,side*.1);
          bird.add(joint);
          mesh(new T.OctahedronGeometry(1),chalk,[0,0,side*.36],joint).scale.set(.22,.06,.47);
          return joint;
        });
        const perch = group.position.clone();
        const bank = new T.CatmullRomCurve3([[3.5,4.6,8],[1.8,2.8,6],[-.65,.35,3.8],[0,-.96,1]].map(vec));
        const climb = new T.CatmullRomCurve3([
          bank.getPoint(1),vec([-1,1.3,1.9]),vec([1.5,3.8,1.75]),vec([2.4,6.3,.8]),
          vec([.2,8.35,1.6]),perch.clone().add(vec([-1.15,.85,.7])),perch
        ]);
        // Two beats: a low swoop and pause, then follow the growing trunk to the perch.
        cue(0,15.8,p=>{
          const time=p*15.8;
          const landing=time<=touchDown;
          const ascent=T.MathUtils.smoothstep(time,touchDown+.45,15.8);
          const along=landing ? T.MathUtils.smoothstep(time,0,touchDown) : ascent;
          const curve=landing ? bank : climb;
          curve.getPointAt(along,bird.position);
          const tangent=curve.getTangentAt(along);
          const settle=T.MathUtils.smoothstep(time,14.4,15.8);
          bird.rotation.y=Math.atan2(-tangent.z,tangent.x)*(1-settle);
          const energy=landing ? 1-along : Math.sin(ascent*Math.PI);
          wings.forEach((wing,i)=>{
            wing.rotation.x=(i===0?-1:1)*(.95*Math.sin(time*8)*energy+1.16*(1-energy));
          });
        }, true);

      }
        break;
    }
    const exhibits=group.children.slice(propStart);
    growthCue(opening+.5,.4,p=>{ for(const object of exhibits) object.visible=p>0; });
    anchors.push({kind:"stand",name:stand.name,position:group.position.clone().add(new T.Vector3(0,1.96,0))});
  }
  const platforms = layout.stops.map(stop => vec(stop.position));
  const routes = [];
  platforms.forEach((p,i) => {
    const deck = mesh(cylinder(i===4 ? 1.75 : 1.45,1.12,.32),chalk,[p.x,p.y-.16,p.z]);
    deck.scale.x = i===4 ? 1.4 : 1.15;
    spread(deck,6.2+i*.55,1.25);
    if (i) {
      branch([[0,p.y-1.7,0],[p.x*.5,p.y-.45,p.z*.5],[p.x,p.y-.22,p.z]],.48,.18);
      const prev=platforms[i-1];
      const route=new T.QuadraticBezierCurve3(prev,vec(layout.routeBends[i-1]),p);
      routes.push(route);
      walkway(route,1.08,pathStone,8.4+i*.52);
    }
    anchors.push({kind:"stop",index:i,name:stopLabel(i),position:p.clone().addScaledVector(up,.42)});
  });
  function stopLabel(i) { return layout.stops[i].name; }
  // Support the exhibits on branches that join their nearest viewing platform.
  for (const {position:[x,y,z]} of layout.stands.filter(stand => stand.position[1]>0)) {
    const p = platforms.find(stop => stop.y===y);
    branch([[p.x,y-.32,p.z],[x,y-.38,(p.z+z)/2],[x,y-.12,z]],.34,.23);
    spread(mesh(cylinder(.92,.57,.24),chalk,[x,y-.12,z]),6.1+y*.36,.8);
  }
  const snakeCurve = new T.CatmullRomCurve3(layout.snakePath.map(vec));
  grow(mesh(new T.TubeGeometry(snakeCurve,60,.045,7,false),chalk,[0,0,0]),10.8,1.35);
  const snake = new T.Group();
  const burrow=new T.Group();
  world.add(burrow);
  burrow.add(snake);
  cue(.4,2.8,p=>{
    burrow.visible=p>0;
    burrow.position.set(-3.1*(1-p),-.44*(1-p),3.6*(1-p));
  });
  mesh(ball(),chalk,[0,0,0],snake).scale.set(.19,.28,.16);
  mesh(limb([[0,-.1,0],[-.12,-.3,0],[-.05,-.5,0],[.12,-.61,0]],.115,.025),chalk,[0,0,0],snake);
  const snakeAnchor = {kind:"snake",name:"蛇",position:new T.Vector3()};
  anchors.push(snakeAnchor);
  world.background = new T.Color(0xe6e6e6);
  return { anchors, platforms, routes, assemble(seconds) {
    for(const {start,duration,apply,linear} of cues) {
      const p=T.MathUtils.clamp((seconds-start)/duration,0,1);
      apply(linear ? p : T.MathUtils.smoothstep(p,0,1));
    }
  }, frameAt, snakeAt(t) {
    snakeCurve.getPointAt(t,snake.position);
    snake.quaternion.setFromUnitVectors(up,snakeCurve.getTangentAt(t));
    snakeAnchor.position.copy(snake.position).z += .25;
  } };
}
