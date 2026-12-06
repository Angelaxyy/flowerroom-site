import * as T from "three";

const up=new T.Vector3(0,1,0);

// Local coordinates follow the wall so leaves stay readable around the bend.
export function wallVine(parent, material, mainCurve){
  const stems=[], buds=[];
  const sphere=new T.SphereGeometry(1,18,12);
  function stem(curve,radius,segments,start,end){
    const geometry=new T.TubeGeometry(curve,segments,radius,9,false);
    const positions=geometry.attributes.position,vertex=new T.Vector3();
    for(let i=0;i<=segments;i++){
      const u=i/segments,center=curve.getPointAt(u);
      for(let j=0;j<=9;j++){
        const k=i*10+j;
        vertex.fromBufferAttribute(positions,k).lerp(center,.72*u*u);
        positions.setXYZ(k,vertex.x,vertex.y,vertex.z);
      }
    }
    geometry.computeVertexNormals();
    const mesh=new T.Mesh(geometry,material);
    parent.add(mesh);
    stems.push({mesh,segments,start,end});
  }
  function frame(curve,t){
    const origin=curve.getPointAt(t),axis=curve.getTangentAt(t);
    axis.y=0;axis.normalize();
    const normal=axis.clone().cross(up);
    if(normal.dot(origin)>0)normal.negate();
    return {origin,axis,normal};
  }
  function offset({origin,axis,normal},x,y,z){
    return origin.clone().addScaledVector(axis,x).addScaledVector(up,y).addScaledVector(normal,z);
  }
  // Folded blades are anchored at the stalk; their center ridge catches the light.
  function blade(basis,side,length,start){
    const pos=[],idx=[];
    for(let i=0;i<=16;i++){
      const u=i/16,bulge=Math.sin(Math.PI*u),w=length*.22*bulge;
      for(const rib of [-1,0,1]){
        const v=offset({...basis,origin:new T.Vector3()},
          side*(length*.81*u+w*rib*.56), length*.64*u-w*rib*.82+.10*bulge,
          .16*u+.17*bulge*(rib===0?1:.24));
        pos.push(v.x,v.y,v.z);
      }
      if(i){const a=(i-1)*3;idx.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.position.copy(basis.origin);parent.add(mesh);
    buds.push({mesh,start,end:start+.075});
  }
  function flower(basis,size,start){
    const bloom=new T.Group();
    bloom.position.copy(basis.origin);
    bloom.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),basis.normal);
    parent.add(bloom);
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;
      const petal=new T.Mesh(sphere,material);
      petal.position.set(size*.48*Math.sin(a),size*.48*Math.cos(a),.04);
      petal.scale.set(size*.29,size*.50,size*.16);
      petal.rotation.z=-a;bloom.add(petal);
    }
    const heart=new T.Mesh(sphere,material);
    heart.scale.setScalar(size*.22);heart.position.z=.12;bloom.add(heart);
    buds.push({mesh:bloom,start,end:start+.08});
  }
  stem(mainCurve,.115,160,0,.81);
  // One climbing fork, a loose hanging curl and a shorter returning shoot.
  const forks=[
    [.24,[[0,0,0],[.45,.18,.12],[.82,.83,.21],[1.44,1.26,.14],[2.12,1.17,.13]]],
    [.53,[[0,0,0],[.68,.06,.12],[1.38,-.50,.24],[1.42,-1.15,.42],[.91,-1.39,.38],[.56,-1.03,.30],[.80,-.81,.26]]],
    [.77,[[0,0,0],[.52,-.04,.12],[1.04,-.48,.29],[1.66,-.52,.34],[1.94,-.20,.26]]]
  ];
  forks.forEach(([t,points],i)=>{
    const basis=frame(mainCurve,t);
    const fork=new T.CatmullRomCurve3(points.map(([x,y,z])=>offset(basis,x,y,z)));
    const start=t*.81,end=start+.21;
    stem(fork,i===1?.067:.056,60,start,end);
    for(const [u,side,length] of [[.28,-1,.64],[.55,1,.81],[.80,-1,.48]]){
      const leaf={...basis,origin:fork.getPointAt(u)};
      blade(leaf,side,length,start+(end-start)*u);
    }
    if(i!==1) flower({...basis,origin:fork.getPointAt(1)},i===2?.47:.35,end);
  });
  for(const [u,side,len] of [[.15,1,.55],[.34,-1,.76],[.41,1,.48],[.67,-1,.70],[.89,1,.53]]){
    blade(frame(mainCurve,u),side,len,.81*u);
  }
  flower(frame(mainCurve,1),.59,.88);
  return progress=>{
    for(const {mesh,segments,start,end} of stems){
      const built=Math.floor(segments*T.MathUtils.clamp((progress-start)/(end-start),0,1));
      mesh.visible=built>0;
      mesh.geometry.setDrawRange(0,built*9*6);
    }
    for(const {mesh,start,end} of buds){
      const open=T.MathUtils.smootherstep(progress,start,end);
      mesh.visible=open>0;mesh.scale.setScalar(open);
    }
  };
}
