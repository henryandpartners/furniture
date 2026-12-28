import * as T from 'three';

export const width = 5.64;
export const depth = 36 / width;
export const ceiling = 2.55;
export const X = p => (p - 644) * width / 580;
export const Z = p => (p - 451.5) * depth / 659;
const m = (color, options = {}) => new T.MeshStandardMaterial({color, roughness: .85, ...options});
const plaster = m(0xf1ede3), edge = m(0xe1d9c9), frame = m(0x282c2b);
const oak = m(0xbe976a), darkOak = m(0x8a674d), door = m(0xc8b49b);
const stone = m(0xddd4c5), tile = m(0xbdb6a8), porcelain = m(0xf4f0e9);
const glass = m(0x9abcb9, {transparent:true, opacity:.23, depthWrite:false, side:T.DoubleSide});
const chrome = m(0x555b59, {metalness:.54, roughness:.37});
const unit = new T.BoxGeometry(1,1,1);
const rounded = new Map(), cylinders = new Map();
const planterShape = new T.CylinderGeometry(.145,.101,.245,28);
const leafShape = new T.SphereGeometry(1,16,10);

export function box(parent, name, x,y,z,w,h,d,material) {
  const mesh = new T.Mesh(unit, material);
  mesh.name = name;
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
function soft(parent, name, x,y,z,w,h,d,material,r=.05) {
  const radius = Math.min(r,w*.48,h*.48,d*.48);
  const key = [w,h,d,radius].join(',');
  if (!rounded.has(key)) {
    const s = new T.Shape(), a=w/2, b=h/2;
    s.moveTo(-a+radius,-b);
    s.lineTo(a-radius,-b); s.quadraticCurveTo(a,-b,a,-b+radius);
    s.lineTo(a,b-radius); s.quadraticCurveTo(a,b,a-radius,b);
    s.lineTo(-a+radius,b); s.quadraticCurveTo(-a,b,-a,b-radius);
    s.lineTo(-a,-b+radius); s.quadraticCurveTo(-a,-b,-a+radius,-b);
    const bevel = radius*.36;
    const g = new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:4});
    g.center(); g.computeBoundingBox();
    const size = g.boundingBox.getSize(new T.Vector3());
    g.scale(w/size.x,h/size.y,d/size.z);
    rounded.set(key,g);
  }
  const body = new T.Mesh(rounded.get(key),material);
  body.name=name; body.position.set(x,y,z);
  body.castShadow=true; body.receiveShadow=true; parent.add(body);
  return body;
}
function cyl(parent,name,x,y,z,r,h,material,ratio=1) {
  const key = [r,h].join(',');
  if (!cylinders.has(key)) cylinders.set(key,new T.CylinderGeometry(r,r,h,32));
  const mesh=new T.Mesh(cylinders.get(key),material);
  mesh.name=name; mesh.position.set(x,y,z); mesh.scale.z=ratio;
  mesh.castShadow=true; mesh.receiveShadow=true; parent.add(mesh);
  return mesh;
}

function floorTexture() {
  const c = document.createElement('canvas');
  c.width=1024; c.height=1160;
  const ctx=c.getContext('2d'), pixels=ctx.createImageData(c.width,c.height);
  const hash=(a,b) => ((Math.imul(a,374761393)^Math.imul(b,668265263))>>>0)%997 / 997;
  for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++) {
    const u=(x+y)/38, v=(y-x)/38;
    const i=Math.floor(u), j=Math.floor(v), t=((i-j)%8+8)%8;
    const across=t<4?v:u, along=t<4?u:v;
    const ox=t<4?i-t:i, oy=t<4?j:j-(7-t);
    const local=across-Math.floor(across);
    const joint=local<.022 || (t==0 && u-i<.023) || (t==7 && v-j<.023);
    const grain=Math.sin(across*78+Math.sin(along*3)*.7)*1.55 + Math.sin(across*245+along*1.5);
    const shade=(hash(ox,oy)-.5)*24 + grain - (joint?14:0);
    const p=4*(y*c.width+x);
    pixels.data[p]=197+shade; pixels.data[p+1]=165+shade; pixels.data[p+2]=126+shade; pixels.data[p+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new T.CanvasTexture(c); map.colorSpace=T.SRGBColorSpace; map.anisotropy=8;
  return map;
}

export function architecture() {
  const shell = new T.Group(), detail = new T.Group(), wallMeshes=[];
  shell.name='Apartment shell'; detail.name='Fixed fixtures and glazing'; shell.add(detail);
  const solid = new T.Group(); solid.name='Walls and columns'; shell.add(solid);
  const floor=box(shell,'Floor slab',0,-.115,0,width,.23,depth,m(0xeee5d2));
  floor.material=Array(6).fill(floor.material); floor.material[2]=m(0xffffff,{map:floorTexture()});

  function slab(name,x1,z1,x2,z2,mat) {
    return box(shell,name,(X(x1)+X(x2))/2,.002,(Z(z1)+Z(z2))/2,X(x2)-X(x1),.012,Z(z2)-Z(z1),mat);
  }
  slab('Balcony tile',633,128,903,226,tile);
  slab('Bathroom tile',614,593,913,777,stone);
  slab('Shower pan',800,602,892,719,tile);
  function segment(parent,name,x1,z1,x2,z2,t,bottom,h,mat) {
    const dx=X(x2)-X(x1), dz=Z(z2)-Z(z1);
    const block=box(parent,name,(X(x1)+X(x2))/2,bottom+h/2,(Z(z1)+Z(z2))/2,Math.hypot(dx,dz),h,t,mat);
    block.rotation.y=-Math.atan2(dz,dx);
    return block;
  }
  function wall(name,x1,z1,x2,z2,t=.12,h=ceiling,foot=true) {
    const mesh = segment(solid,name,x1,z1,x2,z2,t,0,h,plaster);
    wallMeshes.push({mesh,height:h});
    if (foot) segment(detail,'Oak baseboard',x1,z1,x2,z2,t+.022,0,.055,oak);
  }
  wall('West wall',361,128,361,307,.15);
  wall('West structural wall',370,307,373,777,.30);
  wall('East wall',912,228,913,600,.15);
  wall('Balcony column',910,129,910,238,.39);
  wall('Service column',912,616,912,777,.36);
  wall('Entry wall, west of door',370,777,477,777,.16);
  wall('Entry wall, east of door',568,777,901,777,.16);
  wall('Living window return',361,128,416,128,.13);
  wall('Living window return',608,128,631,128,.13);
  wall('Living and bedroom divider',632,224,633,417,.102);
  wall('Living and bedroom divider at entry',634,496,634,592,.102);
  wall('Kitchen and bathroom divider',615,594,615,777,.105);
  wall('Bedroom and bathroom divider',615,594,713,594,.108);
  wall('Bedroom and shower divider',793,592,912,592,.108);
  wall('Balcony partition return',632,128,632,147,.105);
  wall('Balcony partition return',632,216,632,227,.105);
  wall('Service ledge',801,748,896,748,.58,.20,false);

  const glazing = new T.Group(); glazing.name='Glazing above cutaway'; detail.add(glazing);
  function window(name,x1,z1,x2,z2,bottom,height,count,glassColor=glass) {
    const xm=(x1+x2)/2, zm=(z1+z2)/2;
    const line=(a,b,y,h,mat,thick=.047,parent=glazing) => segment(parent,name,x1+(x2-x1)*a,z1+(z2-z1)*a,x1+(x2-x1)*b,z1+(z2-z1)*b,thick,y,h,mat);
    line(0,1,bottom,height,glassColor,.012);
    line(0,1,bottom,.04,frame,.061,detail);
    line(0,1,bottom+height-.04,.04,frame,.061);
    if (bottom>.08) {
      const base=segment(solid,name+' sill wall',x1,z1,x2,z2,.13,0,bottom,plaster);
      wallMeshes.push({mesh:base,height:bottom});
    }
    const horizontal = Math.abs(x2-x1)>Math.abs(z2-z1);
    for(let i=0;i<=count;i++) {
      const x=X(x1+(x2-x1)*i/count), z=Z(z1+(z2-z1)*i/count);
      box(glazing,name+' mullion',x,bottom+height/2,z,horizontal?.045:.061,height,horizontal?.061:.045,frame);
    }
    return [X(xm),Z(zm)];
  }
  window('Black-framed living window',416,128,608,128,.15,2.13,2);
  window('Black-framed balcony sliders',634,225,892,225,.015,2.28,3);
  window('Black-framed kitchen sliders',386,522,633,522,.014,2.27,3);
  window('Balcony balustrade',634,130,892,130,.05,1.05,3);
  window('Shower screen',799,641,799,715,.025,1.92,1);
  const headers=new T.Group(); headers.name='Door and window headers'; solid.add(headers);
  for (const [name,x1,z1,x2,z2,top,t] of [
    ['Entry',477,777,568,777,2.09,.16],
    ['Bedroom',633,417,634,496,2.09,.102],
    ['Bathroom',713,594,793,592,2.09,.108],
    ['Living window',416,128,608,128,2.28,.13],
    ['Kitchen sliders',386,522,633,522,2.284,.105],
    ['Balcony sliders',634,225,892,225,2.295,.13],
    ['Living to balcony',632,147,632,216,2.10,.105],
  ]) segment(headers,name+' header',x1,z1,x2,z2,t,top,ceiling-top,plaster);
  // Full-height door leaves appear in the full-wall view. Swing guides stay on the floor.
  const leaves=new T.Group(); leaves.name='Open door leaves'; detail.add(leaves);
  const swings=new T.Group(); swings.name='Door swing guides'; shell.add(swings);
  function hinged(name,x,z,closedAngle,openAngle,size,mat) {
    const pivot=new T.Group(); pivot.name=name; pivot.position.set(X(x),0,Z(z));
    pivot.rotation.y=-openAngle; leaves.add(pivot);
    box(pivot,name,size/2,1.035,0,size,2.07,.044,mat);
    box(pivot,'Lever handle',size-.11,1.02,.032,.10,.022,.037,chrome);
    const points=[new T.Vector3(X(x),.022,Z(z))];
    for(let i=0;i<=22;i++) {
      const a=T.MathUtils.lerp(closedAngle,openAngle,i/22);
      points.push(new T.Vector3(X(x)+size*Math.cos(a),.022,Z(z)+size*Math.sin(a)));
    }
    points.push(points[0]);
    const guide=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x99785b,transparent:true,opacity:.75}));
    guide.name=name+' swing'; swings.add(guide);
  }
  hinged('Entry door',568,777,Math.PI,1.5*Math.PI,.87,door);
  hinged('Bedroom door',634,496,-Math.PI/2,0,.78,door);
  hinged('Bathroom door',793,594,Math.PI,Math.PI*.65,.76,door);
  hinged('Living to balcony door',632,148,Math.PI/2,.12,.67,glass);
  hinged('Shower door',799,602,Math.PI/2,Math.PI/4,.48,glass);

  const kitchen=new T.Group(); kitchen.name='Built-in kitchenette'; detail.add(kitchen);
  box(kitchen,'Base cabinets',X(422),.43,Z(691),.56,.86,1.68,darkOak);
  box(kitchen,'Worktop',X(422),.88,Z(691),.60,.052,1.70,stone);
  for (const p of [630,680,730,764]) box(kitchen,'Cabinet pull',X(453),.75,Z(p),.025,.025,.15,chrome);
  box(kitchen,'Sink rim',X(422),.909,Z(631),.40,.012,.43,chrome);
  box(kitchen,'Sink interior',X(422),.917,Z(631),.32,.007,.35,m(0x363d3a));
  cyl(kitchen,'Tap',X(404),.98,Z(624),.016,.16,chrome);
  box(kitchen,'Tap spout',X(409),1.049,Z(624),.119,.026,.027,chrome);
  box(kitchen,'Two-zone hob',X(423),.914,Z(745),.27,.021,.49,frame);
  for (const z of [732,752]) {
    const burner=cyl(kitchen,'Burner ring',X(423),.927,Z(z),.086,.008,chrome);
    cyl(kitchen,'Burner',burner.position.x,.933,burner.position.z,.067,.008,frame);
  }
  const bath=new T.Group(); bath.name='Bathroom fixtures'; detail.add(bath);
  wall('WC privacy divider',709,647,709,777,.065,1.95,false);
  soft(bath,'WC pedestal',X(661),.20,Z(721),.33,.39,.51,porcelain);
  cyl(bath,'WC seat',X(661),.404,Z(716),.18,.048,porcelain,1.29);
  cyl(bath,'Bowl opening',X(661),.429,Z(710),.124,.007,tile,1.28);
  soft(bath,'Cistern',X(661),.55,Z(746),.37,.38,.17,porcelain,.025);
  box(bath,'Vanity cabinet',X(754),.415,Z(744),.56,.78,.43,oak);
  soft(bath,'Vanity basin',X(754),.825,Z(743),.58,.115,.46,porcelain,.045);
  soft(bath,'Basin recess',X(754),.883,Z(737),.35,.012,.24,tile,.021);
  cyl(bath,'Vanity tap',X(754),.95,Z(758),.014,.13,chrome);
  box(bath,'Shower riser',X(850),1.24,Z(713),.025,1.41,.025,chrome);
  box(bath,'Shower arm',X(850),1.94,Z(703),.025,.025,.20,chrome);
  cyl(bath,'Rain head',X(850),1.92,Z(694),.102,.027,chrome);
  return {shell,wallMeshes,glazing,leaves,headers,swings};
}

export const catalog = {
  sofa: {name:'Sofa', category:'Living', size:[1.85,.85,.84], color:'#a6aa91', icon:'sofa'},
  chair: {name:'Armchair', category:'Living', size:[.72,.83,.76], color:'#c99574', icon:'chair'},
  coffee: {name:'Coffee table', category:'Living', size:[.77,.36,.55], color:'#97694d', icon:'table'},
  rug: {name:'Rug', category:'Living', size:[1.65,.025,1.22], color:'#e5d9bf', icon:'rug'},
  console: {name:'Media console', category:'Living', size:[1.20,.53,.32], color:'#ad7b54', icon:'console'},
  bed: {name:'Queen bed', category:'Bedroom', size:[1.60,.92,2.08], color:'#b38b75', icon:'bed'},
  night: {name:'Nightstand', category:'Bedroom', size:[.40,.51,.39], color:'#ba916b', icon:'console'},
  wardrobe: {name:'Wardrobe', category:'Bedroom', size:[1.00,2.12,.58], color:'#d4c2aa', icon:'wardrobe'},
  desk: {name:'Desk', category:'Work & dining', size:[1.05,.75,.48], color:'#ab805f', icon:'table'},
  dining: {name:'Dining table', category:'Work & dining', size:[.80,.74,.80], color:'#c59b6c', icon:'round'},
  stool: {name:'Dining chair', category:'Work & dining', size:[.44,.79,.47], color:'#aa7d5b', icon:'chair'},
  plant: {name:'Potted plant', category:'Accents', size:[.42,.84,.42], color:'#768a5e', icon:'plant'},
};
export const initial = [
  ['sofa',429,338,-90], ['coffee',514,337,90], ['rug',505,339,90],
  ['console',605,324,90], ['plant',585,164,0],
  ['bed',800,337,0], ['night',691,260,0], ['wardrobe',875,509,90],
].map(([type,x,z,rotation],i)=>newItem(type,String(i+1),X(x),Z(z),rotation));

export function newItem(type,id,x=0,z=0,rotation=0) {
  const def=catalog[type];
  return {id,type,name:def.name,x,z,rotation,size:[...def.size],color:def.color};
}

export function furnishing(item) {
  const def=catalog[item.type], parent=new T.Group();
  parent.name=item.name;
  parent.userData.furnitureId=item.id;
  const materials=[];
  const owned=color=>{const material=m(color);materials.push(material);return material};
  parent.userData.dispose=()=>materials.forEach(material=>material.dispose());
  const paint=owned(item.color), textile=owned(0xede4d2), trim=owned(0x35332e), white=owned(0xf6f0e6);
  const b=(name,x,y,z,w,h,d,mat=paint,r=.04)=>soft(parent,name,x,y,z,w,h,d,mat,r);
  const legs=(w,d,y,r=.031,material=trim)=> {
    for(const signX of [-1,1]) for(const signZ of [-1,1])
      cyl(parent,'Leg',signX*w,y/2,signZ*d,r,y,material);
  };
  switch(item.type) {
    case 'sofa':
    case 'chair': {
      const w=def.size[0], d=def.size[2], count=item.type==='sofa'?2:1;
      legs(w*.39,d*.37,.13,.024,darkOak);
      b('Upholstered base',0,.23,0,w,.25,d);
      b('Backrest',0,.60,-d*.396,w,.50,d*.205,paint,.095);
      for(const s of [-1,1]) b('Armrest',s*(w/2-.082),.452,.025,.164,.32,d-.06,paint,.075);
      for(let i=0;i<count;i++) {
        const place=((i+.5)/count-.5)*(w-.33);
        b('Seat cushion',place,.374,.069,(w-.341)/count,.13,d*.68,paint,.083);
        b('Back cushion',place,.609,-d*.282,(w-.346)/count,.39,.18,paint,.065).rotation.x=.10;
      }
      if (count===2) b('Throw pillow',-.62,.58,-.138,.31,.29,.13,textile,.08).rotation.z=.24;
      break;
    }
    case 'bed':
      legs(.68,.88,.14,.035,darkOak);
      b('Bed frame',0,.195,0,1.60,.23,2.08,paint);
      b('Headboard',0,.53,-.984,1.60,.78,.112,paint,.053);
      b('Mattress',0,.402,.042,1.49,.22,1.96,white,.078);
      b('Duvet',0,.52,.287,1.52,.100,1.48,textile,.06);
      b('Bed runner',0,.579,.777,1.52,.025,.40,paint,.015);
      for(const x of [-.36,.36]) b('Pillow',x,.568,-.66,.62,.14,.40,white,.065);
      break;
    case 'rug':
      b('Woven rug',0,.0125,0,1.65,.025,1.22,paint,.03);
      for(const s of [-1,1]) b('Woven stripe',0,.026,s*.537,1.58,.004,.025,textile,.001);
      break;
    case 'coffee':
      cyl(parent,'Oval top',0,.332,0,.385,.056,paint,.55/.77);
      cyl(parent,'Pedestal',0,.167,0,.107,.33,paint,.91);
      cyl(parent,'Foot',0,.026,0,.225,.052,paint,.88);
      break;
    case 'dining':
      cyl(parent,'Round top',0,.715,0,.40,.05,paint);
      cyl(parent,'Pedestal',0,.36,0,.075,.70,darkOak);
      cyl(parent,'Foot',0,.028,0,.25,.056,paint);
      break;
    case 'desk':
      legs(.45,.174,.72,.027,paint);
      b('Work surface',0,.727,0,1.05,.046,.48,paint,.025);
      b('Desk drawer',.31,.651,0,.32,.113,.43,paint,.018);
      break;
    case 'stool':
      legs(.151,.166,.455,.022,paint);
      b('Seat',0,.455,.023,.44,.068,.414,textile,.038);
      b('Back post',0,.625,-.192,.27,.31,.048,paint,.02);
      b('Backrest',0,.742,-.192,.44,.096,.07,paint,.028);
      break;
    case 'night':
    case 'console':
    case 'wardrobe': {
      const [w,h,d]=def.size;
      const isTall=item.type==='wardrobe', base=isTall?.04:.115;
      if (!isTall) legs(w*.36,d*.33,base,.022,trim);
      b('Cabinet',0,(h+base)/2,0,w,h-base,d-.03,paint,.019);
      const divisions=item.type==='console'?3:2;
      for(let i=0;i<divisions;i++) {
        const x=((i+.5)/divisions-.5)*w;
        if (item.type==='night') {
          const y=base+(i+.5)*(h-base)/2;
          b('Drawer',0,y,d/2-.014,w-.028,(h-base)/2-.022,.026,paint,.009);
          b('Drawer pull',0,y,d/2+.006,.089,.014,.018,trim,.005);
        } else {
          b('Cabinet door',x,(h+base)/2,d/2-.014,w/divisions-.017,h-base-.034,.026,paint,.009);
          b('Cabinet pull',x,isTall?1.05:.355,d/2+.006,isTall?.014:.087,isTall?.18:.014,.018,trim,.005);
        }
      }
      break;
    }
    case 'plant': {
      const pot = new T.Mesh(planterShape,owned(0xb47556));
      pot.name='Terracotta planter'; pot.position.y=.1225; pot.castShadow=true; parent.add(pot);
      cyl(parent,'Soil',0,.244,0,.128,.008,darkOak);
      const accent=owned(0x8c9e61);
      for(let i=0;i<9;i++) {
        const angle=i*2.39996, out=i<3?.073:.127;
        const y=.56+(i%3)*.062-i*.011;
        const x=Math.cos(angle)*out,z=Math.sin(angle)*out;
        const start=new T.Vector3(0,.23,0), end=new T.Vector3(x,y,z);
        const v=end.clone().sub(start);
        const trunk=cyl(parent,'Stem',x/2,(y+.23)/2,z/2,.008,v.length(),paint);
        trunk.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
        const leaf=new T.Mesh(leafShape,i%2?paint:accent);
        leaf.name='Leaf'; leaf.position.copy(end); leaf.scale.set(.069,.118,.023);
        leaf.rotateY(angle+Math.PI/2); leaf.rotateZ(i%2?.73:-.72);
        leaf.castShadow=true; parent.add(leaf);
      }
      break;
    }
  }
  furnitureTransform(parent,item);
  return parent;
}

export function furnitureTransform(parent,item) {
  const def=catalog[item.type];
  parent.name=item.name;
  parent.position.set(item.x,item.type==='rug'?.006:.025,item.z);
  parent.rotation.y=T.MathUtils.degToRad(-item.rotation);
  parent.scale.set(...item.size.map((v,i)=>v/def.size[i]));
}
