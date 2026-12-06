import { BufferGeometry, Float32BufferAttribute, MathUtils, PointLight, Vector3 } from "three";

const centre = -3.85;
const doorway = -3.6;
const tread = .42;
const rise = .15;
const landing = doorway - 5 * tread;
// Distance from the threshold, half-width, spring-line height and crown rise.
const sections = [
  [0,.9,2.1,.9], [1,.9,2.48,.96], [2.1,.9,2.84,1.02],
  [2.48,1.26,2.94,1.05], [2.92,1.59,3.01,1.08],
  [3.38,1.77,3.04,1.1], [3.76,1.72,3.02,1.08],
  [4.08,1.43,2.96,1.02], [4.32,.98,2.89,.94]
];
const far = doorway - sections.at(-1)[0];

function arch([distance, width, spring, crown]) {
  const z = doorway-distance;
  const points = [[centre-width,0,z]];
  for (let j=0;j<=24;j++) {
    const a=Math.PI*j/24;
    points.push([centre-width*Math.cos(a),spring+crown*Math.sin(a),z]);
  }
  points.push([centre+width,0,z]);
  return points;
}

function surface(vertices) {
  const geometry=new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(vertices.flat(),3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildReadingGallery({parent, group, mesh, line, oval}) {
  const gallery=group(parent), rings=sections.map(arch), faces=[], deck=[];
  const ribs=[];
  for(let i=1;i<rings.length;i++) {
    const a=rings[i-1], b=rings[i];
    for(let j=1;j<b.length;j++) faces.push(a[j-1],b[j-1],a[j],a[j],b[j-1],b[j]);
    if(i>2){
      const edge=ring=>[ring[0],ring.at(-1)].map(([x,,z])=>[x,5*rise,z]);
      const [al,ar]=edge(a),[bl,br]=edge(b);
      deck.push(al,ar,bl,ar,br,bl);
    }
    const rib=line(gallery,.032,b.slice(1,-1));
    ribs.push(rib);
  }
  const vault=mesh(gallery,surface(faces));
  const platform=mesh(gallery,surface(deck));
  const end=rings.at(-1), fan=[];
  for(let i=1;i<end.length;i++)fan.push([centre,0,far],end[i-1],end[i]);
  const endWall=mesh(gallery,surface(fan));
  // Shallow relief on the last page, seen at the end of the sightline.
  const bounce=new PointLight(0xffffff,1.65,5.6);
  bounce.position.set(centre-.54,2.52,far+1.48);
  gallery.add(bounce);
  const relief=group(gallery,centre,0,far+.045);
  oval(relief,.38,2.92,0,.24,.24,.045);
  for(let i=-1;i<=1;i++) {
    const x=i*.49-.09, top=2.12+.37*Math.cos(i*2);
    line(relief,.035,[[x,.82,0],[x-.03,1.64,.015],[x+.06,top,0]]);
    for(const d of [-1,1])line(relief,.024,[[x,1.53,.014],[x+d*.16,1.87,.02],[x+d*.24,top-.12,0]]);
  }
  for(const d of [-1,1]){
    const page=[[0,.94,.13],[d*.78,1.01,.07],[d*.78,1.33,.06],[0,1.22,.13]];
    mesh(relief,surface([page[0],page[1],page[2],page[0],page[2],page[3]]));
    line(relief,.035,[[0,1.14,.08],[d*.38,1.25,.13],[d*.78,1.2,.09]]);
    line(relief,.025,[[0,1.01,.08],[d*.38,1.11,.13],[d*.78,1.07,.09]]);
  }
  function reveal(object,u) {
    const count=object.geometry.attributes.position.count;
    object.geometry.setDrawRange(0,3*Math.floor(count*u/3));
  }
  return { seek(t){
    gallery.visible=t>11.4;
    reveal(vault,MathUtils.smoothstep(t,11.4,14.45));
    reveal(platform,MathUtils.smoothstep(t,12.85,14.4));
    ribs.forEach((rib,i)=>{rib.visible=t>11.75+i*.38;});
    relief.visible=t>=14.4;
    endWall.visible=t>=14.4;
  }};
}

function widthAt(z) {
  const distance=doorway-z;
  for(let i=1;i<sections.length;i++) {
    const [a,wa]=sections[i-1], [b,wb]=sections[i];
    if(distance<=b)return MathUtils.lerp(wa,wb,MathUtils.clamp((distance-a)/(b-a),0,1));
  }
  return sections.at(-1)[1];
}

function passable(x,z) {
  const radius=.22;
  if(Math.abs(x)>6.5-radius || z>8-radius || z<far+radius)return false;
  if(z<doorway+radius && Math.abs(x-centre)>Math.min(widthAt(z-radius),widthAt(z+radius))-radius)return false;
  return Math.hypot(x+.5,z+.8)>=.55;
}

// Sweep short segments even when several touch-pad events arrive in one frame.
export function studioWalker() {
  const last=new Vector3();
  return {
    reset(position){last.copy(position);},
    constrain(position){
      const dx=position.x-last.x,dz=position.z-last.z;
      const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
      for(let i=0;i<n;i++){
        if(passable(last.x+dx/n,last.z))last.x+=dx/n;
        if(passable(last.x,last.z+dz/n))last.z+=dz/n;
      }
      const level=last.z>=doorway?0:last.z<=landing?5:Math.min(5,Math.ceil((doorway-last.z)/tread));
      position.set(last.x,1.55+rise*level,last.z);
    }
  };
}

