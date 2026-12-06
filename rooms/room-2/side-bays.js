import * as T from "three";

const p=(x,y,z)=>new T.Vector3(x,y,z);

// Build the reveal from the same boundary samples as the wall it replaces.
export function lakeRecess(plan,first,last,shell,material,low,high){
  const perimeter=[];
  for(let i=first;i<=last;i++) perimeter.push([(i-first)/(last-first),0]);
  for(let i=1;i<=12;i++) perimeter.push([1,i/12]);
  for(let i=last-1;i>=first;i--) perimeter.push([(i-first)/(last-first),1]);
  for(let i=11;i>0;i--) perimeter.push([0,i/12]);
  const vertices=[],indices=[];
  function wallPoint(u,v,depth){
    const t=first+(last-first)*u,i=Math.min(Math.floor(t),plan.length-2);
    const a=plan[i],b=plan[i+1],pt=a.clone().lerp(b,t-i);
    const tangent=b.clone().sub(a).normalize();
    return p(pt.x+tangent.y*depth,low+v*(high-low),pt.y-tangent.x*depth);
  }
  for(const [ring,depth] of [[0,0],[1,0],[2,.15],[3,1.8]]){
    for(const [u,v] of perimeter){
      const angle=Math.atan2(2*v-1,2*u-1);
      const w=ring===0?u:.5+(.475-(ring===2?.014:0))*Math.cos(angle);
      const h=ring===0?v:.5+(.44-(ring===2?.036:0))*Math.sin(angle)*(1+.12*Math.cos(angle));
      vertices.push(...wallPoint(w,h,depth).toArray());
    }
  }
  const n=perimeter.length;
  for(let r=0;r<3;r++) for(let i=0;i<n;i++){
    const a=r*n+i,b=r*n+(i+1)%n;
    indices.push(a,b,b+n,a,b+n,a+n);
  }
  const center=vertices.length/3;
  vertices.push(...wallPoint(.5,.5,1.92).toArray());
  for(let i=0;i<n;i++) indices.push(3*n+i,3*n+(i+1)%n,center);
  const geom=new T.BufferGeometry();
  geom.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geom.setIndex(indices);geom.computeVertexNormals();
  shell.add(new T.Mesh(geom,material));
  // Three overlapping, solid reliefs give the lake a changing shoreline as one walks.
  const peaks=[[0,.18],[.16,.45],[.29,.34],[.48,.76],[.60,.53],[.76,.64],[1,.25]];
  for(let row=0;row<3;row++){
    const positions=[],faces=[];
    peaks.forEach(([u,v],i)=>{
      const h=row===0?v:row===1?.29+.12*Math.sin(i*2):.16+.04*Math.cos(i*1.7);
      const x=.08+.84*u,depth=1.48-.45*row;
      positions.push(...wallPoint(x,.10,depth).toArray(),...wallPoint(x,h,depth).toArray(),...wallPoint(x,h+.014,depth+.12).toArray());
      if(i){const a=3*i-3;faces.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5);}
    });
    const land=new T.BufferGeometry();
    land.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    land.setIndex(faces);land.computeVertexNormals();
    shell.add(new T.Mesh(land,material));
  }
}

export function sidePieces(shell,material){
  const sphere=new T.SphereGeometry(1,28,16);
  function bay(x,z,yaw){
    const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;shell.add(g);return g;
  }
  function oval(g,x,y,z,w,h,d){
    const m=new T.Mesh(sphere,material);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
  }
  function tube(g,points,r){
    const curve=new T.CatmullRomCurve3(points.map(q=>p(...q)));
    g.add(new T.Mesh(new T.TubeGeometry(curve,48,r,8,false),material));
  }
  // Standing leaf fans spread out from a single root behind the sofa.
  const leaves=bay(-6.60,.15,Math.PI/2);
  oval(leaves,0,.24,0,1.85,.30,.62);
  for(const [i,tip] of [[-2,2.1],[-1,3.05],[0,3.82],[1,3.35],[2,2.46]]){
    const positions=[],indices=[],rows=25;
    for(let n=0;n<=rows;n++){
      const t=n/rows,w=.39*Math.pow(Math.sin(t*Math.PI),.8);
      const x=i*(.18+.65*t*t),y=.26+tip*t,z=.10+.32*Math.sin(Math.PI*t)+.18*Math.cos(i)*t;
      positions.push(x-w,y,z,x,y,z+.16*Math.sin(Math.PI*t),x+w,y,z);
      if(n){const a=(n-1)*3;indices.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    leaves.add(new T.Mesh(geo,material));
  }
  // A folded snake puzzle on a low ledge, beside the route to the window table.
  const toy=bay(5.14,.56,-1.30);
  oval(toy,0,.32,0,1.54,.34,.50);
  oval(toy,0,.63,.03,1.67,.13,.54);
  const route=[[-1.12,.78,.08],[-.65,1.08,.12],[-.38,1.63,.02],[.13,1.76,-.07],[.39,2.28,-.04],[.92,2.43,.05],[1.22,2.06,.08]];
  for(let i=1;i<route.length;i++){
    const a=p(...route[i-1]),b=p(...route[i]),dir=b.clone().sub(a);
    const joint=new T.Mesh(new T.BoxGeometry(.30,dir.length()*.95,.30),material);
    joint.position.copy(a).lerp(b,.5);
    joint.quaternion.setFromUnitVectors(p(0,1,0),dir.normalize());joint.rotateY(i*Math.PI/4);toy.add(joint);
    oval(toy,a.x,a.y,a.z,.14,.14,.14);
  }
  tube(toy,[[.68,.73,-.12],[.72,1.24,-.15],[.85,1.9,-.15],[.92,2.38,-.09]],.043);

}

