import * as T from "three";
export function wallGarden(shell,material,{point:site,openings}){
  const strokes=[],blooms=[];
  const smooth=T.MathUtils.smootherstep;
  function guide(points){
    return new T.CatmullRomCurve3(points.map(([s,y])=>new T.Vector3(s,y,0)));
  }
  function ribbon(path,width,from,to){
    const rows=Math.max(24,Math.ceil(path.getLength()*6)),pos=[],idx=[];
    for(let i=0;i<=rows;i++){
      const u=i/rows,c=path.getPointAt(u),t=path.getTangentAt(u);
      const w=width*(.12+.88*Math.pow(Math.sin(Math.PI*u),.65));
      for(let j=0;j<5;j++){
        const a=(j-2)/2;
        pos.push(...site(c.x-a*w*t.y,c.y+a*w*t.x,.065+.65*w*(1-a*a)).toArray());
      }
      if(i)for(let k=0;k<4;k++){
        const a=(i-1)*5+k;idx.push(a,a+1,a+5,a+1,a+6,a+5);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);shell.add(mesh);
    strokes.push({mesh,rows,from,to});
  }
  const petalGeo=new T.SphereGeometry(1,18,12);
  function blossom(s,y,size,petals,when,spin){
    const root=new T.Group();
    root.position.copy(site(s,y,.16));
    root.lookAt(site(s,y,1.16));root.rotateZ(spin);
    for(let i=0;i<petals;i++){
      const a=i*Math.PI*2/petals;
      const petal=new T.Mesh(petalGeo,material);
      petal.position.set(Math.sin(a)*size*.57,Math.cos(a)*size*.57,0);
      petal.scale.set(size*.32,size*.56,size*.17);petal.rotation.z=-a;petal.rotateX(.27);
      root.add(petal);
    }
    const heart=new T.Mesh(petalGeo,material);heart.scale.setScalar(size*.21);
    heart.position.z=.09;root.add(heart);shell.add(root);blooms.push({root,when});
  }
  openings.forEach(([s,y,rx,ry],i)=>{
    const begin=.30*(i/openings.length),sign=i%2?1:-1;
    const arc=(t,r=1.13)=>{
      const a=sign*(i%3*.65-.82+t*2.85);
      return [s+r*rx*Math.cos(a),y+r*ry*Math.sin(a)];
    };
    const contour=guide(Array.from({length:18},(_,j)=>arc(j/17)));
    ribbon(contour,rx>1.45?.10:.047,begin,begin+.42);
    const [tx,ty]=arc(.64);
    if(i%3!==1){
      blossom(tx,ty,rx>1.4?.40:.24,i%2?5:4,begin+.36,i*.58);
      const [x0,y0]=arc(.87);
      blossom(x0,y0,.19,4,begin+.43,i);
    }
    for(const f of [.28,.48,.80]){
      const root=arc(f),tip=arc(f+.11,1.32);
      ribbon(guide([root,arc(f+.07,1.19),tip]),rx>.95?.12:.07,begin+.18*f,begin+.46+.09*f);
    }
  });
  return progress=>{
    for(const {mesh,rows,from,to} of strokes){
      const built=Math.floor(rows*T.MathUtils.clamp((progress-from)/(to-from),0,1));
      mesh.visible=built>0;mesh.geometry.setDrawRange(0,24*built);
    }
    for(const {root,when} of blooms){
      root.visible=progress>when;root.scale.setScalar(smooth(progress,when,Math.min(1,when+.08)));
    }
  };
}

