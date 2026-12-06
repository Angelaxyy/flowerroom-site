import * as T from "three";

// Reference-image details share the tree's growth clock and use the same clay materials.
export function addObservatory(world, mesh, cue, chalk) {
  const axis = new T.Vector3(0,1,0);
  function assembly(name,start) {
    const group=new T.Group();
    group.name=name;
    world.add(group);
    cue(start,.01,p=>{group.visible=p>0;});
    return group;
  }
  function rod(a,b,r,material,parent) {
    const from=new T.Vector3(...a), to=new T.Vector3(...b);
    const delta=to.clone().sub(from);
    const part=mesh(new T.CylinderGeometry(r,r,delta.length(),10),material,from.lerp(to,.5).toArray(),parent);
    part.quaternion.setFromUnitVectors(axis,delta.normalize());
    return part;
  }
  function ring(radius,width,position,material,parent) {
    return mesh(new T.TorusGeometry(radius,width,6,56),material,position,parent);
  }

  // A side shelf extends from the upper ibis landing, clear of the camera stop.
  const lookout=assembly("月牙观星台",10.35);
  lookout.position.set(-5.65,7.7,.8);
  const ledge=mesh(new T.CylinderGeometry(1.42,1.15,.22,36),chalk,[0,-.12,0],lookout);
  ledge.scale.x=1.28;
  rod([1.32,-.18,.4],[2.5,-.35,1.6],.18,chalk,lookout);
  for (const [x,z] of [[-.45,.26],[.45,.26],[0,-.47]]) rod([x,0,z],[0,.91,0],.042,chalk,lookout);
  rod([.58,.82,.16],[-.65,1.47,-.22],.125,chalk,lookout);
  rod([-.51,1.4,-.17],[-.72,1.51,-.24],.177,chalk,lookout);
  const moon=new T.Shape();
  moon.moveTo(.25,.97);
  moon.bezierCurveTo(-1.22,.96,-1.23,-.93,.23,-.95);
  moon.bezierCurveTo(-.58,-.52,-.58,.56,.25,.97);
  mesh(new T.ExtrudeGeometry(moon,{depth:.085,bevelEnabled:false,curveSegments:26}),chalk,[-.95,1.23,-.55],lookout);

  // The planetarium sits on the rear ledge, below the crown and above the books.
  const globe=assembly("天球仪",11);
  globe.position.set(4.85,5,-.65);
  mesh(new T.CylinderGeometry(.72,.86,.16,32),chalk,[0,-.04,0],globe);
  rod([0,.02,0],[0,.58,0],.095,chalk,globe);
  mesh(new T.SphereGeometry(.19,16,12),chalk,[0,1.08,0],globe);
  for(const [x,y,z] of [[0,0,.32],[.45,1.1,0],[1.08,.12,.3]]){
    ring(.62,.023,[0,1.08,0],chalk,globe).rotation.set(x,y,z);
  }
  rod([-.25,-.11,.1],[-1.45,-.28,.94],.14,chalk,globe);

  const pendants=[[-6.6,12.4,-.9,1.45],[-4.5,10.7,-1.15,1.1],
    [4.5,11.45,-1.15,1.65],[6.6,13.15,-.9,2.1],[8.6,13.75,-.7,1.26]];
  for(const [i,[x,y,z,length]] of pendants.entries()){
    const pendant=assembly("枝下星灯",9.25+i*.27);
    pendant.position.set(x,y,z);
    const cord=rod([0,0,0],[0,-length,0],.014,chalk,pendant);
    const gem=new T.Group();pendant.add(gem);
    mesh(new T.OctahedronGeometry(.15),chalk,[0,0,0],gem);
    for(const dx of [-.22,.22]){
      rod([0,.38,0],[dx,0,0],.019,chalk,gem);rod([dx,0,0],[0,-.38,0],.019,chalk,gem);
    }
    cue(9.25+i*.27,.85,p=>{
      cord.scale.y=p;cord.position.y=-length*p/2;
      gem.position.y=-(length+.38)*p;
    });
  }

  // Low relief on the front root, leaving the snake's route visible on its right.
  const seal=assembly("树根日轮",8.65);
  seal.position.set(-.56,.86,1.52);
  const corners=[[-.8,-.52,0],[0,.82,0],[.8,-.52,0]];
  for(let i=0;i<3;i++) rod(corners[i],corners[(i+1)%3],.038,chalk,seal);
  ring(.235,.027,[0,-.02,.02],chalk,seal);
  mesh(new T.SphereGeometry(.088,12,8),chalk,[0,-.02,.02],seal);

  // A compact leaf collar emphasizes the fork above the player.
  const leaves=assembly("冠部叶簇",10.85);
  const shape=new T.SphereGeometry(1,7,5);
  for(let i=0;i<22;i++){
    const a=i/22*Math.PI*2;
    const leaf=mesh(shape,chalk,[.48+1.18*Math.cos(a),10.45+.13*Math.cos(3*a),-.18+.57*Math.sin(a)],leaves);
    leaf.scale.set(.12,.34,.058);
    leaf.rotation.set(.63*Math.sin(a),0,-.95*Math.cos(a));
  }
}
