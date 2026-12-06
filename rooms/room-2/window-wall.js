import * as T from "three";

// Shared inward sweep for floor, window wall, banks and ceiling.
export function wallInset(y,height){
  const round=t=>1-Math.sqrt(Math.max(0,1-t*t));
  const top=T.MathUtils.clamp((y-height+1.55)/1.55,0,1);
  const base=T.MathUtils.clamp((.62-y)/.62,0,1);
  return .185*round(top)+.059*round(base);
}

// u measures across the window elevation. The flanks turn through a quarter
// ellipse before meeting the two longitudinal walls.
export function windowSurface(span,back,height){
  function point(u,y,offset=0){
    const edge=2.0, inner=span-edge, a=Math.abs(u),sign=Math.sign(u);
    const t=T.MathUtils.clamp((a-inner)/edge,0,1)*Math.PI/2;
    const x=a<=inner?u:sign*(inner+edge*Math.sin(t));
    const bow=.52*Math.pow(Math.min(a/inner,1),2);
    const z=back+bow+2.03*(1-Math.cos(t));
    const edgeFade=1-T.MathUtils.smoothstep(a,inner,span);
    const inset=wallInset(y,height);
    const relief=.34*Math.cos(.80*u+.44*y)*Math.sin(Math.PI*y/height);
    return new T.Vector3(x*(1-inset)-sign*Math.sin(t)*offset,y,
      (z+relief*edgeFade)*(1-inset)+Math.cos(t)*offset);
  }
  return point;
}

// Give every adjoining face the same ring of vertices, including the tight
// radii at the foot and crown. The ceiling and floor use these same 96 spans.
export function elevationRows(height,windows){
  const rows=[0,.62,height*.61,height];
  for(let i=0;i<=64;i++) rows.push(height*i/64);
  for(let i=0;i<=16;i++){
    rows.push(.62*(1-Math.cos(i*Math.PI/32)));
    rows.push(height-1.55+1.55*Math.sin(i*Math.PI/32));
  }
  for(const [,cy,,ry] of windows)
    for(let i=0;i<=32;i++)rows.push(cy-ry*Math.cos(i*Math.PI/32));
  return rows.sort((a,b)=>a-b).filter((y,i,a)=>i===0 || y-a[i-1]>1e-6);
}

export function bentElevation(span,height,windows,rows,point,columns=96,depth=.18){
  const pos=[],norm=[],idx=[];
  function vertex(u,y){
    pos.push(...point(u,y).toArray());
    const du=point(u+.0002,y).sub(point(u-.0002,y));
    const dv=point(u,y+.0002).sub(point(u,y-.0002));
    const normal=du.cross(dv).normalize();
    if(y<1e-6)normal.set(0,1,0);
    if(y>height-1e-6)normal.set(0,-1,0);
    norm.push(...normal.toArray());
  }
  function limit(hole,y,side){
    const [cx,cy,rx,ry]=hole;
    return cx+side*rx*Math.sqrt(Math.max(0,1-((y-cy)/ry)**2));
  }
  for(let r=1;r<rows.length;r++){
    const a=rows[r-1],b=rows[r],mid=(a+b)/2;
    const holes=windows.filter(([,cy,,ry])=>Math.abs(mid-cy)<ry).sort((l,h)=>l[0]-h[0]);
    for(let j=0;j<=holes.length;j++){
      const left=y=>j===0?-span:limit(holes[j-1],y,1);
      const right=y=>j===holes.length?span:limit(holes[j],y,-1);
      let prev=-1;
      const start=Math.floor((Math.min(left(a),left(b))+span)*columns/(2*span));
      const end=Math.ceil((Math.max(right(a),right(b))+span)*columns/(2*span));
      for(let k=start;k<=end;k++){
        const u=(2*k/columns-1)*span,here=pos.length/3;
        vertex(T.MathUtils.clamp(u,left(a),right(a)),a);
        vertex(T.MathUtils.clamp(u,left(b),right(b)),b);
        if(prev>=0)idx.push(prev,here,prev+1,prev+1,here,here+1);
        prev=here;
      }
    }
  }
  // Reveals end inside the apertures, well behind the trim.
  for(const [cx,cy,rx,ry] of windows){
    for(let i=0;i<96;i++){
      const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
      const rim=(angle,d)=>point(cx+rx*Math.cos(angle),cy+ry*Math.sin(angle),d);
      const q=[rim(a,0),rim(b,0),rim(b,-depth),rim(a,-depth)],base=pos.length/3;
      const n=q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize();
      for(const v of q){pos.push(...v.toArray());norm.push(...n.toArray());}
      idx.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  geo.setAttribute("normal",new T.Float32BufferAttribute(norm,3));geo.setIndex(idx);
  return geo;
}

export function floweringWall(shell,material,point){
  const stems=[],flowers=[];
  const paths=[
    [[-6.64,.72],[-6.33,2.38],[-6.52,4.14],[-5.58,5.48],[-4.18,6.04],[-2.70,6.12],[-1.42,5.91]],
    [[-6.39,3.55],[-6.0,4.80],[-5.07,5.53],[-4.18,5.67],[-3.63,5.98]],
    [[-.94,.57],[-.13,.97],[.40,2.70],[1.22,3.50],[2.46,3.60],[3.32,4.31],[3.83,5.30],[5.23,5.86],[6.62,5.25]],
    [[1.14,3.47],[2.22,3.30],[3.11,3.65],[3.54,4.32]],
    [[5.83,.78],[6.59,1.35],[6.84,2.81],[6.64,4.23],[6.82,5.17]]
  ];
  for(const [i,path] of paths.entries()){
    const guide=new T.CatmullRomCurve3(path.map(([x,y])=>new T.Vector3(x,y,0)));
    const curve=new T.CatmullRomCurve3(guide.getSpacedPoints(90).map(v=>point(v.x,v.y,.16)));
    const tube=new T.Mesh(new T.TubeGeometry(curve,96,i===0||i===2?.055:.031,8,false),material);
    shell.add(tube);stems.push(tube);
  }
  const petal=new T.SphereGeometry(1,20,12);
  for(const [x,y,size,n] of [[-6.45,2.9,.34,4],[-5.56,5.48,.56,5],[-4.64,5.85,.21,5],[-3.66,6.05,.26,4],[.44,2.68,.37,5],[1.38,3.52,.30,5],[2.64,3.66,.25,5],[3.62,4.94,.49,6],[4.62,5.72,.24,5],[6.67,1.65,.33,4],[6.70,3.64,.23,5]]){
    const group=new T.Group();
    group.position.copy(point(x,y,.23));
    const tangent=point(x+.012,y,.23).sub(group.position).normalize();
    group.rotation.y=Math.atan2(-tangent.z,tangent.x);
    group.rotateZ(x*.48);
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      const lobe=new T.Mesh(petal,material);
      lobe.position.set(Math.sin(a)*size*.55,Math.cos(a)*size*.55,0);
      lobe.scale.set(size*.30,size*.59,size*.18);
      lobe.rotation.z=-a;lobe.rotateX(.21);group.add(lobe);
    }
    const center=new T.Mesh(petal,material);
    center.scale.setScalar(size*.23);center.position.z=size*.15;group.add(center);
    shell.add(group);flowers.push(group);
  }
  return time=>{
    stems.forEach((s,i)=>s.geometry.setDrawRange(0,48*Math.floor(96*T.MathUtils.smootherstep(time,9+i*.65,14.4+i*.69))));
    flowers.forEach((f,i)=>f.scale.setScalar(T.MathUtils.smootherstep(time,12.6+i*.35,13.8+i*.35)));
  };
}




