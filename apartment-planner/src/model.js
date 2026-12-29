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
const rounded = new Map(), cylinders = new Map(), arcs = new Map(), surfaceMaps = new Map();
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
function arcWall(parent,name,outerR,innerR,height,startAngle,endAngle,yBottom,material) {
  const key = [outerR,innerR,height,startAngle,endAngle].join(',');
  if (!arcs.has(key)) {
    const s = new T.Shape();
    s.absarc(0,0,outerR,startAngle,endAngle,false);
    s.absarc(0,0,innerR,endAngle,startAngle,true);
    s.closePath();
    const g = new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelThickness:.014,bevelSize:.012,bevelSegments:2,curveSegments:24});
    g.rotateX(-Math.PI/2);
    g.computeBoundingBox();
    const size = g.boundingBox.getSize(new T.Vector3());
    g.translate(0,-g.boundingBox.min.y,0);
    g.scale(1,height/size.y,1);
    arcs.set(key,g);
  }
  const mesh = new T.Mesh(arcs.get(key),material);
  mesh.name=name; mesh.position.y=yBottom;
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

function surfaceTexture(kind) {
  if (!kind || typeof document === 'undefined') return null;
  if (surfaceMaps.has(kind)) return surfaceMaps.get(kind);
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d'), pixels = ctx.createImageData(c.width, c.height);
  const hash = (a, b) => (((Math.imul(a, 374761393) ^ Math.imul(b, 668265263)) >>> 0) % 997) / 997;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    let v = 240;
    if (kind === 'fabric') {
      const warp = Math.sin(x * .85) * 7;
      const weft = Math.sin(y * .85) * 7;
      const weave = ((x >> 1) + (y >> 1)) % 2 ? 3 : -3;
      v = 236 + warp * .55 + weft * .55 + weave + (hash(x, y) - .5) * 10;
    } else if (kind === 'boucle') {
      const n1 = Math.sin(x * .38 + Math.sin(y * .21) * 1.4) * Math.cos(y * .42 + Math.sin(x * .19) * 1.2) * 11;
      const n2 = (hash(x >> 1, y >> 1) - .5) * 18;
      const n3 = (hash(x, y) - .5) * 8;
      v = 234 + n1 + n2 + n3;
    } else if (kind === 'leather') {
      const cell = (hash(x >> 2, y >> 2) - .5) * 10;
      const grain = Math.sin(x * .62 + Math.sin(y * .45)) * Math.sin(y * .58) * 5;
      const fine = (hash(x, y) - .5) * 6;
      v = 240 + cell + grain + fine;
    } else if (kind === 'wood') {
      const ring = Math.sin(y * .55 + Math.sin(x * .06) * 2.2) * 10;
      const fiber = Math.sin(y * 1.9 + x * .04) * 3.5;
      const streak = (hash(x >> 3, y) - .5) * 10;
      v = 236 + ring + fiber + streak;
    } else if (kind === 'metal') {
      const brush = (hash(x >> 5, y) - .5) * 16 + Math.sin(y * 1.7) * 4;
      const fine = (hash(x >> 2, y) - .5) * 6;
      v = 238 + brush + fine;
    } else if (kind === 'stone') {
      const vein = Math.sin((x + y * 1.4) * .045 + Math.sin(x * .03) * 2.5) * 9;
      const speck = (hash(x, y) - .5) * 12 + (hash(x >> 1, y >> 1) - .5) * 8;
      v = 238 + vein + speck;
    }
    const g = Math.max(212, Math.min(253, Math.round(v)));
    const p = 4 * (y * c.width + x);
    pixels.data[p] = g; pixels.data[p + 1] = g; pixels.data[p + 2] = g; pixels.data[p + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(c);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  surfaceMaps.set(kind, map);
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

export const materials = {
  fabric: {name:'Woven fabric', roughness:.92, metalness:0, map:'fabric'},
  boucle: {name:'Bouclé', roughness:.96, metalness:0, map:'boucle'},
  leather: {name:'Leather', roughness:.42, metalness:.05, map:'leather'},
  wood: {name:'Wood grain', roughness:.68, metalness:0, map:'wood'},
  matte: {name:'Matte finish', roughness:.72, metalness:.02, map:null},
  metal: {name:'Brushed metal', roughness:.34, metalness:.72, map:'metal'},
  stone: {name:'Stone', roughness:.48, metalness:.04, map:'stone'},
};

export const catalog = {
  sofa: {name:'Sofa', category:'Living', size:[1.85,.85,.84], color:'#a6aa91', icon:'sofa', material:'fabric'},
  lsofa: {name:'L-shaped sofa', category:'Living', size:[2.20,.82,1.48], color:'#8f9789', icon:'lsofa', material:'fabric'},
  modularsofa: {name:'Modular sofa', category:'Living', size:[1.96,.76,.92], color:'#c8baa4', icon:'modular', material:'boucle'},
  chair: {name:'Armchair', category:'Living', size:[.72,.83,.76], color:'#c99574', icon:'chair', material:'fabric'},
  lounge: {name:'Lounge chair', category:'Living', size:[.78,.76,.84], color:'#b88462', icon:'lounge', material:'leather'},
  accentchair: {name:'Swivel lounge', category:'Living', size:[.80,.78,.78], color:'#7f8d7b', icon:'swivel', material:'boucle'},
  coffee: {name:'Coffee table', category:'Living', size:[.77,.36,.55], color:'#97694d', icon:'table', material:'wood'},
  rug: {name:'Rug', category:'Living', size:[1.65,.025,1.22], color:'#e5d9bf', icon:'rug', material:'fabric'},
  console: {name:'Media console', category:'Living', size:[1.20,.53,.32], color:'#ad7b54', icon:'console', material:'wood'},
  shelf: {name:'Shelf', category:'Storage', size:[.90,1.50,.36], color:'#b78e66', icon:'shelf', material:'wood'},
  bookshelf: {name:'Bookshelf', category:'Storage', size:[.84,1.92,.32], color:'#9e7351', icon:'bookshelf', material:'wood'},
  shoecabinet: {name:'Shoe cabinet', category:'Storage', size:[.72,.92,.26], color:'#d8ccba', icon:'shoe', material:'matte'},
  bed: {name:'Queen bed', category:'Bedroom', size:[1.60,.92,2.08], color:'#b38b75', icon:'bed', material:'fabric'},
  night: {name:'Nightstand', category:'Bedroom', size:[.40,.51,.39], color:'#ba916b', icon:'console', material:'wood'},
  wardrobe: {name:'Wardrobe', category:'Bedroom', size:[1.00,2.12,.58], color:'#d4c2aa', icon:'wardrobe', material:'matte'},
  desk: {name:'Desk', category:'Work & dining', size:[1.05,.75,.48], color:'#ab805f', icon:'table', material:'wood'},
  dining: {name:'Dining table', category:'Work & dining', size:[.80,.74,.80], color:'#c59b6c', icon:'round', material:'wood'},
  stool: {name:'Dining chair', category:'Work & dining', size:[.44,.79,.47], color:'#aa7d5b', icon:'chair', material:'wood'},
  plant: {name:'Potted plant', category:'Accents', size:[.42,.84,.42], color:'#768a5e', icon:'plant', material:'matte'},
};
export const initial = [
  ['sofa',429,338,-90], ['coffee',514,337,90], ['rug',505,339,90],
  ['console',605,324,90], ['plant',585,164,0],
  ['bed',800,337,0], ['night',691,260,0], ['wardrobe',875,509,90],
].map(([type,x,z,rotation],i)=>newItem(type,String(i+1),X(x),Z(z),rotation));

export function newItem(type,id,x=0,z=0,rotation=0) {
  const def=catalog[type];
  return {id,type,name:def.name,x,z,rotation,size:[...def.size],color:def.color,material:def.material};
}

export function furnishing(item) {
  const def=catalog[item.type], parent=new T.Group();
  parent.name=item.name;
  parent.userData.furnitureId=item.id;
  const ownedMaterials=[];
  const owned=(color,options={})=>{const material=m(color,options);ownedMaterials.push(material);return material};
  parent.userData.dispose=()=>ownedMaterials.forEach(material=>material.dispose());
  const matKey=Object.hasOwn(materials,item.material)?item.material:def.material;
  const spec=materials[matKey];
  const map=surfaceTexture(spec.map);
  const paint=owned(item.color,{roughness:spec.roughness,metalness:spec.metalness,...(map?{map}:{})});
  const textile=owned(0xede4d2), trim=owned(0x35332e), white=owned(0xf6f0e6);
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
    case 'lsofa': {
      const [w,h,d]=def.size, dMain=.86, wChaise=.84, zMain=-d/2+dMain/2;
      for(const [lx,lz] of [
        [-(w/2-.12),-d/2+.10],[w/2-.12,-d/2+.10],
        [-(w/2-.12),zMain+dMain/2-.10],[w/2-.12,zMain+dMain/2-.10],
        [w/2-wChaise+.10,d/2-.10],[w/2-.10,d/2-.10],
      ]) cyl(parent,'Leg',lx,.05,lz,.022,.10,darkOak);
      b('Sofa base',0,.21,zMain,w,.22,dMain,paint,.04);
      const chaiseExtD=d-dMain;
      b('Chaise base',w/2-wChaise/2,.21,d/2-chaiseExtD/2-.02,wChaise,.22,chaiseExtD+.04,paint,.04);
      b('Backrest',0,.55,-d/2+.10,w,.48,.20,paint,.075);
      b('Left armrest',-w/2+.08,.43,zMain+.02,.16,.30,dMain-.05,paint,.065);
      b('Right armrest',w/2-.08,.43,zMain+.08,.16,.30,dMain+.08,paint,.065);
      const seatSpan=w-.16-wChaise;
      for(let i=0;i<2;i++) {
        const px=-w/2+.16+(i+.5)*seatSpan/2;
        b('Seat cushion',px,.365,zMain+.07,seatSpan/2-.015,.13,dMain-.22,paint,.06);
      }
      b('Chaise cushion',w/2-.16-(wChaise-.16)/2,.365,.08,wChaise-.17,.13,d-.24,paint,.06);
      for(let i=0;i<3;i++) {
        const px=((i+.5)/3-.5)*(w-.34);
        b('Back cushion',px,.575,-d/2+.24,(w-.34)/3-.02,.38,.17,paint,.06).rotation.x=.10;
      }
      b('Throw pillow',-w/2+.30,.55,zMain-.06,.30,.28,.12,textile,.07).rotation.z=.22;
      b('Accent pillow',w/2-.30,.55,zMain-.06,.30,.28,.12,owned(0xc99574),.07).rotation.z=-.20;
      break;
    }
    case 'modularsofa': {
      const [w,h,d]=def.size;
      b('Plinth',0,.03,0,w-.10,.06,d-.10,trim,.015);
      b('Modular base',0,.17,0,w,.22,d,paint,.065);
      for(const s of [-1,1]) b('Wide armrest',s*(w/2-.12),.38,.02,.24,.28,d-.06,paint,.09);
      b('Low backrest',0,.51,-d/2+.125,w,.46,.25,paint,.095);
      const innerW=w-.49;
      for(let i=0;i<3;i++) {
        const px=((i+.5)/3-.5)*innerW;
        b('Seat cushion',px,.33,.08,innerW/3-.012,.14,d*.66,paint,.07);
        b('Back cushion',px,.52,-d*.25,innerW/3-.015,.33,.19,paint,.075).rotation.x=.14;
      }
      b('Throw pillow',-w/2+.36,.49,-d*.10,.28,.26,.12,textile,.07).rotation.z=.20;
      b('Accent pillow',w/2-.36,.49,-d*.10,.28,.26,.12,owned(0x8c7662),.07).rotation.z=-.18;
      break;
    }
    case 'lounge': {
      const [w,h,d]=def.size;
      for(const s of [-1,1]) {
        const sx=s*(w/2-.032);
        b('Front leg',sx,.27,d*.31,.038,.54,.042,oak,.01).rotation.x=-.08;
        b('Rear leg',sx,.25,-d*.32,.038,.50,.042,oak,.01).rotation.x=.14;
        b('Wood arm',sx,.53,0,.054,.034,d*.74,oak,.014);
        b('Side rail',sx,.24,0,.032,.040,d*.64,oak,.01).rotation.x=.10;
      }
      b('Front rail',0,.27,d*.22,w-.10,.034,.038,darkOak,.008);
      b('Rear rail',0,.21,-d*.22,w-.10,.034,.038,darkOak,.008);
      b('Lounge seat',0,.33,.05,w-.12,.13,d*.60,paint,.055).rotation.x=-.10;
      b('Lounge back',0,.55,-d*.23,w-.13,.40,.13,paint,.055).rotation.x=-.26;
      b('Lumbar pillow',0,.45,-d*.12,w-.30,.15,.09,textile,.04).rotation.x=-.20;
      break;
    }
    case 'accentchair': {
      cyl(parent,'Swivel foot',0,.018,0,.26,.036,trim);
      cyl(parent,'Swivel stem',0,.11,0,.04,.18,chrome);
      cyl(parent,'Barrel base',0,.24,.01,.36,.14,paint,.96);
      cyl(parent,'Seat cushion',0,.355,.02,.34,.10,paint,.95);
      arcWall(parent,'Curved backrest',.395,.285,.56,-.15*Math.PI,1.15*Math.PI,.21,paint);
      b('Accent pillow',0,.50,-.14,.34,.26,.11,textile,.055).rotation.x=-.14;
      break;
    }
    case 'shelf': {
      const [w,h,d]=def.size;
      for(const sx of [-1,1]) for(const sz of [-1,1])
        b('Upright',sx*(w/2-.015),h/2,sz*(d/2-.015),.024,h,.024,trim,.005);
      for(const sx of [-1,1]) for(const y of [.06,h-.03])
        b('Side rail',sx*(w/2-.015),y,0,.016,.018,d-.03,trim,.004);
      b('Back brace',0,h*.55,-d/2+.015,w-.03,.018,.014,trim,.003);
      for(const y of [.14,.57,1.00,1.44])
        b('Shelf deck',0,y,0,w-.018,.028,d-.018,paint,.007);
      break;
    }
    case 'bookshelf': {
      const [w,h,d]=def.size, t=.026, plinth=.08;
      b('Plinth',0,plinth/2,-.01,w-.01,plinth,d-.02,paint,.006);
      for(const sx of [-1,1]) b('Side panel',sx*(w/2-t/2),h/2,0,t,h,d,paint,.007);
      b('Back panel',0,(h+plinth)/2,-d/2+.01,w-t*1.5,h-plinth-.02,.018,paint,.003);
      b('Top cap',0,h-t/2,0,w,t,d,paint,.007);
      const shelfYs=[.093,.46,.82,1.18,1.54];
      for(const y of shelfYs) b('Bookcase shelf',0,y,.006,w-2*t,.022,d-.026,paint,.005);
      const bookMats=[owned(0x6f7f6d),owned(0xb58668),owned(0x637380),textile,owned(0x8c564b)];
      const rows=[
        [shelfYs[1],-.33,[ [.036,.23,0],[.032,.20,1],[.040,.25,2],[.030,.21,3],[.034,.22,4],[.038,.24,0],[.028,.19,2] ]],
        [shelfYs[2],-.10,[ [.034,.22,2],[.042,.24,3],[.030,.20,0],[.036,.23,4],[.032,.21,1],[.038,.22,2] ]],
        [shelfYs[3],-.32,[ [.038,.24,4],[.032,.21,3],[.028,.19,0],[.040,.23,1],[.034,.22,2] ]],
      ];
      rows.forEach(([sy,startX,specs],ri)=>{
        let cursorX=startX;
        specs.forEach(([bw,bh,mi],bi)=>{
          const mesh=b('Book',cursorX+bw/2,sy+.011+bh/2,.01,bw,bh,d*.60,bookMats[mi],.004);
          if(ri===2&&bi===specs.length-1) {mesh.position.x+=.028;mesh.rotation.z=-.20;}
          cursorX+=bw+.006;
        });
      });
      break;
    }
    case 'shoecabinet': {
      const [w,h,d]=def.size, base=.11, topT=.024, bodyH=h-base-topT;
      legs(w*.40,d*.34,base,.016,darkOak);
      b('Shoe cabinet body',0,base+bodyH/2,-.008,w,bodyH,d-.024,paint,.012);
      b('Top tray',0,h-topT/2,0,w,topT,d,oak,.008);
      const fh=bodyH/2-.018;
      for(let i=0;i<2;i++) {
        const y=base+(i+.5)*bodyH/2;
        b('Tilt drawer',0,y,d/2-.012,w-.024,fh,.022,paint,.007);
        b('Drawer handle',0,y+fh*.34,d/2+.004,.13,.012,.016,trim,.004);
      }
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
