import * as T from "three";

import {wallGarden} from "./wall-garden.js";
import {porousBank} from "./porous-bank.js";
import {sidePieces} from "./side-bays.js";

// Looking from the entrance: the broad left bay holds the sofa, the right
// bank follows the side table, and the two banks meet behind the visitor.
export function gardenEnvelope(world, shell, white, wallSurface, width, depth, height, surfacePoint, rows) {
  const x=width/2, z=depth/2;
  const bank=new T.CurvePath();
  const point=(u,w)=>new T.Vector2(u*x,w*z);
  const joinZ=(-z+2.55)/z;
  let edge=point(.94,joinZ);
  function bend(ax,az,bx,bz,cx,cz){
    const end=point(cx,cz);
    bank.add(new T.CubicBezierCurve(edge,point(ax,az),point(bx,bz),end));
    edge=end;
  }
  bend(.94,joinZ+.10,1,-.52,.97,-.39);
  bend(.94,-.09,.77,.14,.72,.44);
  bend(.68,.77,.48,.99,.14,.99);
  bend(-.27,.99,-.48,.88,-.65,.62);
  bend(-.85,.30,-1,.29,-1,-.04);
  bend(-1,-.37,-.94,joinZ+.12,-.94,joinZ);
  const plan=bank.getSpacedPoints(128);
  wallSurface.side=T.DoubleSide;
  const sculpt=porousBank(shell,wallSurface,bank,height,rows);
  sidePieces(shell,wallSurface.clone());
  const section=new T.Plane(new T.Vector3(0,0,1),1000);
  wallSurface.clippingPlanes=[...wallSurface.clippingPlanes,section];
  function contour(y){
    const points=plan.map((_,i)=>{
      const p=sculpt.point(i*sculpt.length/(plan.length-1),y);
      return new T.Vector2(p.x,p.z);
    });
    for(let i=1;i<96;i++){
      const p=surfacePoint(.94*x*(2*i/96-1),y);
      points.push(new T.Vector2(p.x,p.z));
    }
    return points;
  }
  function cap(y,material,parent){
    const face=new T.Shape(contour(y));
    const mesh=new T.Mesh(new T.ShapeGeometry(face),material);
    mesh.rotation.x=Math.PI/2;
    mesh.position.y=y;
    parent.add(mesh);
    return mesh;
  }
  const floorMaterial=white.clone();
  floorMaterial.side=T.DoubleSide;
  cap(0,floorMaterial,world);
  const lidMaterial=floorMaterial.clone();
  const lidCut=new T.Plane(new T.Vector3(0,0,-1),-z);
  lidMaterial.clippingPlanes=[lidCut,section];
  const lid=cap(height,lidMaterial,shell);
  const growWallGarden=wallGarden(shell,wallSurface,sculpt);
  const footprint=contour(1.55);
  const inward=footprint.map((p,i)=>{
    const next=footprint[(i+1)%footprint.length];
    return new T.Vector2(p.y-next.y,next.x-p.x).normalize();
  });
  const walkEdge=footprint.map((p,i)=>{
    const bisector=inward[(i+footprint.length-1)%footprint.length].clone().add(inward[i]).normalize();
    return p.clone().addScaledVector(bisector,.33/bisector.dot(inward[i]));
  });
  function constrain(position){
    // Closest edge projection works through the inward bend at the right bay.
    let inside=false,best=Infinity,nearestX=0,nearestZ=0;
    for(let i=0;i<walkEdge.length;i++){
      const a=walkEdge[i],b=walkEdge[(i+1)%walkEdge.length],dx=b.x-a.x,dz=b.y-a.y;
      if((a.y>position.z)!==(b.y>position.z) && position.x<a.x+dx*(position.z-a.y)/dz) inside=!inside;
      const t=T.MathUtils.clamp(((position.x-a.x)*dx+(position.z-a.y)*dz)/(dx*dx+dz*dz),0,1);
      const px=a.x+dx*t,pz=a.y+dz*t;
      const d=Math.hypot(position.x-px,position.z-pz);
      if(d<best){
        best=d; nearestX=px; nearestZ=pz;

      }
    }
    if(!inside){
      position.x=nearestX; position.z=nearestZ;
    }
  }
  const towardEye=new T.Vector3();
  let roofing=0;
  function cutaway(eye,target,walking){
    const above=eye.y>=height;
    lid.visible=roofing>0 && (walking || !above);
    if(walking){section.constant=1000;return;}
    let inside=false;
    const outline=contour(Math.min(height,Math.max(0,eye.y)));
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const a=outline[i],b=outline[j];
      if((a.y>eye.z)!==(b.y>eye.z) && eye.x<a.x+(b.x-a.x)*(eye.z-a.y)/(b.y-a.y)) inside=!inside;
    }
    if(walking || (inside && !above)){
      section.constant=1000;
      return;
    }
    towardEye.subVectors(eye,target).normalize();
    section.normal.copy(towardEye).negate();
    section.constant=towardEye.dot(target)+Math.min(2.8,eye.distanceTo(target)*.40);
  }
  return {constrain,cutaway, finishRoof(progress){
    roofing=progress;
    lid.visible=progress>0;
    lidCut.constant=-z+depth*progress;
  },growRelief:growWallGarden};
}






