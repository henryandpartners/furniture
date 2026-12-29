import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {architecture, furnishing, furnitureTransform, catalog, materials, initial, newItem, width, depth, X, Z} from './model.js';

const icons={
  cube:'M12 2 3.4 7v10l8.6 5 8.6-5V7L12 2ZM3.4 7 12 12l8.6-5M12 12v10M7.7 4.5l8.6 5',
  folder:'M3 7V5h6l2 2h10v12H3V7Z',
  chevron:'m7 10 5 5 5-5',
  plan:'M3 3h18v18H3zM11 3v10M3 13h8m0 0h4m3 0h3m-6 0v8',
  undo:'M9 6 4 11l5 5M4 11h10a5 5 0 0 1 5 5v1',
  redo:'m15 6 5 5-5 5m5-5H10a5 5 0 0 0-5 5v1',
  fit:'M9 4H4v5m11-5h5v5m-5 11h5v-5m-11 5H4v-5',
  hand:'M7 13V5a1.3 1.3 0 0 1 2.6 0v5-7a1.3 1.3 0 0 1 2.6 0v7-6a1.3 1.3 0 0 1 2.6 0v7-5a1.3 1.3 0 0 1 2.6 0v9c0 4-2.5 6-5.5 6-2.6 0-4-1.6-5.3-3.5L4 13a1.3 1.3 0 0 1 2-1.6L7 13Z',
  sofa:'M4 12V8c0-2 1-3 3-3h10c2 0 3 1 3 3v4M5 19v2m14-2v2M4 12a2 2 0 0 1 2 2v1h12v-1a2 2 0 1 1 4 0v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2ZM12 6v6',
  chair:'M7 12V6c0-1 1-2 2-2h6c1 0 2 1 2 2v6M6 19v2m12-2v2M6 12a2 2 0 0 1 2 2v1h8v-1a2 2 0 1 1 4 0v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-4a2 2 0 0 1 2-2Z',
  table:'M4 9h16l2 4H2l2-4Zm1 4v6m14-6v6',
  rug:'M4 6h16v12H4zM7 6V4m4 2V4m5 2V4m2 14v2m-5-2v2m-5-2v2M7 9h10v6H7z',
  console:'M3 7h18v11H3zM5 18v2m14-2v2M12 7v11m-5-6h2m6 0h2',
  bed:'M3 20v-4a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v4M5 13V6h14v7M3 17h18M7 13v-2h4v2m2 0v-2h4v2',
  wardrobe:'M5 3h14v17H5zM7 20v2m10-2v2M12 3v17m-2-9v3m4-3v3',
  round:'M3 9a9 3 0 1 0 18 0 9 3 0 1 0-18 0Zm9 3v8m-5 0h10',
  plant:'M7 14h10l-1 7H8l-1-7Zm5 0V8M12 10C6 10 5 7 5 4c4 0 7 2 7 6Zm0 1c0-4 3-6 7-6 0 4-3 6-7 6Z',
  shelf:'M5 3v18M19 3v18M5 6h14M5 11h14M5 16h14M5 20h14',
  bookshelf:'M4 3h16v18H4zM4 9h16M4 15h16M8 5v4m3-4v4m4-4 1 4M7 11v4m3-4v4',
  shoe:'M4 5h16v13H4zM6 18v3m12-3v3M4 11.5h16M10 8h4m-4 6.5h4',
  lounge:'M6 5l3 10h10M8 15l-2 5m11-5 2 5M10 11h7',
  swivel:'M6 12V8a6 6 0 0 1 12 0v4M5 12h14v2a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-2Zm7 5v4m-4 0h8',
  lsofa:'M3 6h18v6h-7v7H3V6Zm0 6h11m0-6v6',
  modular:'M3 10c0-2 1-3 3-3h12c2 0 3 1 3 3v8H3v-8Zm4-3v7m5-7v7m5-7v7M3 14h18',
};
const icon=(name,size=15)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const $=id=>document.getElementById(id);
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));

const swatches=[
  ['Sage','#8f9789'],['Sand','#d8ccba'],['Warm oak','#b78e66'],['Walnut','#8a6246'],
  ['Terracotta','#b87654'],['Slate','#6d7d8a'],['Cream','#ebe4d6'],['Charcoal','#3c3f3e'],
];
const storageKey='apartment-36-layout-v1';
const clone=data=>JSON.parse(JSON.stringify(data));
const cleanAngle=n=>((Math.round(n)%360)+360)%360;
let items=clone(initial), selected=null;
let undoStack=[],redoStack=[],storageFailed=false;
let category='All', mode='3d', drag=null;
const groups=new Map();

function readLayout(data) {
  if (data?.version!==1 || !Array.isArray(data.items) || data.items.length>500) throw Error('This file is not an Apartment 36 layout.');
  const ids=new Set();
  return data.items.map(item=>{
    if (!item || !Object.hasOwn(catalog,item.type) || typeof item.id!=='string' || ids.has(item.id) ||
        typeof item.name!=='string' || ![item.x,item.z,item.rotation].every(Number.isFinite) ||
        Math.abs(item.x)>12 || Math.abs(item.z)>12 ||
        !Array.isArray(item.size) || item.size.length!==3 || !item.size.every(n=>Number.isFinite(n)&&n>=.01&&n<=6) ||
        typeof item.color!=='string' || !/^#[0-9a-f]{6}$/i.test(item.color) ||
        (item.material!==undefined && (typeof item.material!=='string' || !Object.hasOwn(materials,item.material)))) throw Error('The layout contains invalid furniture data.');
    ids.add(item.id);
    return {...newItem(item.type,item.id,item.x,item.z,cleanAngle(item.rotation)),name:item.name.slice(0,60)||catalog[item.type].name,size:item.size,color:item.color,material:item.material??catalog[item.type].material};
  });
}
try {
  const saved=localStorage.getItem(storageKey);
  if (saved) items=readLayout(JSON.parse(saved));
} catch {
  storageFailed=true;
}
function save() {
  try {
    localStorage.setItem(storageKey,JSON.stringify({version:1,items}));
    storageFailed=false;
  } catch {storageFailed=true}
  $('saved').innerHTML=storageFailed?'Use Download layout':'<i></i>Saved locally';
}

const scene=new T.Scene();
scene.background=new T.Color(0xeae7de);
const root=architecture();
scene.add(root.shell);
const furnitureRoot=new T.Group(); furnitureRoot.name='Movable furniture'; scene.add(furnitureRoot);
const ground=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:0xe8e3d7,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-.238;ground.receiveShadow=true;scene.add(ground);
const hemi=new T.HemisphereLight(0xfff8ec,0xc5beb1,2.3); scene.add(hemi);
const sun=new T.DirectionalLight(0xfff5df,2.55);
sun.position.set(-5,10,-4);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:24});
sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=3;
scene.add(sun);

const viewport=$('viewport');
let renderer;
try {
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
} catch {
  viewport.textContent='The 3D view needs WebGL. Open this file in a browser with hardware acceleration enabled.';
  throw Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate=false;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
viewport.append(renderer.domElement);
const camera=new T.OrthographicCamera(-4,4,4,-4,.1,150);
const controls=new OrbitControls(camera,viewport);
controls.enableDamping=false;
controls.enablePan=true;
controls.maxPolarAngle=Math.PI*.48;
controls.minPolarAngle=.10;
controls.minZoom=.45; controls.maxZoom=3.6;
const cursor=new T.Vector2(), ray=new T.Raycaster();
const floorPlane=new T.Plane(new T.Vector3(0,1,0),-.025);
const pointerFloor=new T.Vector3();
const selectOutline=new T.LineLoop(
  new T.BufferGeometry().setFromPoints([
    new T.Vector3(-.5,0,-.5),new T.Vector3(.5,0,-.5),new T.Vector3(.5,0,.5),new T.Vector3(-.5,0,.5),
  ]),new T.LineBasicMaterial({color:0x405940,depthTest:false}));
selectOutline.renderOrder=99;selectOutline.visible=false;scene.add(selectOutline);
const roomLabels=[
  ['Living',576,460],['Bedroom',774,557],['Kitchen / entry',497,572],['Bathroom',738,681],['Balcony',767,173],
].map(([name,x,z])=>{
  const label=document.createElement('span');label.textContent=name;$('room-labels').append(label);
  return {label,p:new T.Vector3(X(x),.04,Z(z))};
});

let renderPending=false;
function draw() {
  if (renderPending) return;
  renderPending=true;
  requestAnimationFrame(()=>{
    renderPending=false;
    renderer.render(scene,camera);
    if(mode==='plan') {
      for(const {p,label} of roomLabels){
        const v=p.clone().project(camera);
        label.style.left=`${(v.x+1)*50}%`;label.style.top=`${(1-v.y)*50}%`;
      }
    }
  });
}

function wallDisplay() {
  const style=$('walls').value, full=mode==='3d'&&style==='full';
  for (const {mesh,height} of root.wallMeshes) {
    const outside=Math.abs(mesh.position.x)>2.39 || Math.abs(mesh.position.z)>2.85;
    const far=mesh.position.x*(camera.position.x-controls.target.x)+mesh.position.z*(camera.position.z-controls.target.z)<-2;
    const cropped=mode==='plan'?.08:style==='low'?.32:outside&&far?1.27:.44;
    const h=full?height:Math.min(height,cropped);
    if (mesh.scale.y!==h) renderer.shadowMap.needsUpdate=true;
    mesh.scale.y=h;mesh.position.y=h/2;
  }
  root.glazing.visible=mode==='3d'&&style!=='low';
  root.glazing.scale.y=full?1:.52;
  root.leaves.visible=full;
  root.headers.visible=full;
  sun.castShadow=mode==='3d';
  root.swings.visible=!full;
  renderer.shadowMap.needsUpdate=true;
}
function sizeView(){
  const w=viewport.clientWidth,h=viewport.clientHeight;
  if (!w||!h) return;
  const aspect=w/h, span=mode==='plan'?Math.max(7.9,6.85/aspect):Math.max(8.7,8.7/aspect);
  camera.left=-span*aspect/2;camera.right=span*aspect/2;
  camera.top=span/2;camera.bottom=-span/2;
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);draw();
}
function resetCamera(){
  controls.target.set(0,mode==='plan'?0:.22,0);
  if (mode==='plan') camera.position.set(0,16,.001);
  else camera.position.set(7.7,10.4,11.7);
  camera.zoom=1;camera.updateProjectionMatrix();
  controls.enableRotate=mode==='3d';
  controls.minPolarAngle=mode==='plan'?0:.10;
  controls.maxPolarAngle=mode==='plan'?.0001:Math.PI*.48;
  controls.mouseButtons.LEFT=mode==='plan'?T.MOUSE.PAN:T.MOUSE.ROTATE;
  controls.touches.ONE=mode==='plan'?T.TOUCH.PAN:T.TOUCH.ROTATE;
  controls.update();
  wallDisplay();sizeView();draw();
}
controls.addEventListener('change',()=>{
  if (mode==='3d'&&$('walls').value==='cutaway') wallDisplay();
  draw();
});
new ResizeObserver(sizeView).observe(viewport);

function updateOutline() {
  const item=items.find(i=>i.id===selected);
  selectOutline.visible=!!item;
  if(!item)return;
  selectOutline.position.set(item.x,.042,item.z);
  selectOutline.rotation.y=T.MathUtils.degToRad(-item.rotation);
  selectOutline.scale.set(item.size[0]+.09,1,item.size[2]+.09);
}
const appearance=item=>`${item.type}|${item.color}|${item.material||catalog[item.type].material}`;
function rebuild(){
  const active=new Map(items.map(item=>[item.id,item]));
  for(const [id,group] of groups) {
    const item=active.get(id);
    if (!item||group.userData.appearance!==appearance(item)) {
      group.removeFromParent();group.userData.dispose();groups.delete(id);
    }
  }
  for(const item of items) {
    let group=groups.get(item.id);
    if (!group) {
      group=furnishing(item);group.userData.appearance=appearance(item);
      groups.set(item.id,group);furnitureRoot.add(group);
    }
    furnitureTransform(group,item);
  }
  updateOutline();
  renderer.shadowMap.needsUpdate=true;
  draw();
}
function historyButtons(){
  $('undo').disabled=!undoStack.length;
  $('redo').disabled=!redoStack.length;
}
function record(before){
  undoStack.push(before);if(undoStack.length>70)undoStack.shift();
  redoStack=[];
  save();historyButtons();
}
function change(mutator){
  const before=clone(items);
  mutator();
  if (JSON.stringify(before)!==JSON.stringify(items)) record(before);
  rebuild();renderInspector();
}
function undo(from,to) {
  if(!from.length)return;
  to.push(clone(items));items=from.pop();drag=null;
  if (!items.some(i=>i.id===selected)) selected=null;
  save();historyButtons();rebuild();renderInspector();
}
function setSelection(id) {
  if (selected===id)return;
  selected=id;updateOutline();renderInspector();draw();
}
let toastTimer;
function toast(message){
  clearTimeout(toastTimer);
  $('toast').textContent=message;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3000);
}

function intersects(item,block){
  const angle=T.MathUtils.degToRad(item.rotation), blockAngle=block.angle;
  const axes=a=>[[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]];
  const a=axes(angle), b=axes(blockAngle), distance=[item.x-block.x,item.z-block.z];
  const dot=(v,w)=>v[0]*w[0]+v[1]*w[1];
  return [...a,...b].every(axis=>{
    const left=(Math.abs(dot(axis,a[0]))*item.size[0]+Math.abs(dot(axis,a[1]))*item.size[2])/2;
    const right=(Math.abs(dot(axis,b[0]))*block.width+Math.abs(dot(axis,b[1]))*block.depth)/2;
    return Math.abs(dot(distance,axis))<left+right-.008;
  });
}
const blockers=root.wallMeshes.filter(w=>w.height>.18).map(({mesh})=>({
  x:mesh.position.x,z:mesh.position.z,angle:-mesh.rotation.y,width:mesh.scale.x,depth:mesh.scale.z,
}));
blockers.push({x:X(422),z:Z(691),angle:0,width:.60,depth:1.70},
  {x:X(661),z:Z(722),angle:0,width:.35,depth:.61},{x:X(754),z:Z(744),angle:0,width:.58,depth:.46});
for (const [x1,z1,x2,z2] of [[386,522,633,522],[634,225,892,225],[799,641,799,715]]) {
  blockers.push({x:(X(x1)+X(x2))/2,z:(Z(z1)+Z(z2))/2,angle:Math.atan2(Z(z2)-Z(z1),X(x2)-X(x1)),width:Math.hypot(X(x2)-X(x1),Z(z2)-Z(z1)),depth:.06});
}
function fitWarning(item){
  const bounds=halfBounds(item);
  if(Math.abs(item.x)+bounds.x>width/2+.009 || Math.abs(item.z)+bounds.z>depth/2+.009) return 'This piece extends beyond the floor.';
  if(blockers.some(b=>intersects(item,b))) return 'This piece overlaps a wall or fixed fixture.';
  if(item.type!=='rug'&&items.some(other=>other!==item&&other.type!=='rug'&&intersects(item,{
    x:other.x,z:other.z,angle:T.MathUtils.degToRad(other.rotation),width:other.size[0],depth:other.size[2],
  }))) return 'This piece overlaps another piece of furniture.';
  return '';
}
function halfBounds(item){
  const a=T.MathUtils.degToRad(item.rotation),c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  return {x:(c*item.size[0]+s*item.size[2])/2,z:(s*item.size[0]+c*item.size[2])/2};
}
function position(item,x,z,snap=true){
  const bounds=halfBounds(item);
  const maxX=Math.max(0,width/2-bounds.x),maxZ=Math.max(0,depth/2-bounds.z);
  const grid=(n,step)=>snap?Math.round(n/step)*step:n;
  item.x=T.MathUtils.clamp(grid(x,.025),-maxX,maxX);
  item.z=T.MathUtils.clamp(grid(z,.025),-maxZ,maxZ);
}
function suggest(item,points) {
  for (const [x,z] of points) {
    position(item,x,z);
    if(!fitWarning(item))return;
  }
  position(item,...points[0]);
}
function add(type){
  const item=newItem(type,globalThis.crypto?.randomUUID?.() ?? String(Date.now()+Math.random()));
  if (['sofa','lsofa','modularsofa','desk'].includes(type)) item.rotation=270;
  change(()=>{
    const points=[[X(537),Z(443)],[X(504),Z(234)],[X(720),Z(528)],[X(497),Z(616)],[X(798),Z(170)]];
    for(let z=-2;z<=2.25;z+=.35)for(let x=-2;x<=2;x+=.35)points.push([x,z]);
    suggest(item,points);items.push(item);selected=item.id;
  });
  toast(`Added ${item.name.toLowerCase()}`);
}
function duplicate() {
  const source=items.find(i=>i.id===selected);
  if(!source)return;
  const copy={...clone(source),id:globalThis.crypto?.randomUUID?.()??String(Date.now()+Math.random())};
  change(()=>{
    const b=halfBounds(source),{x,z}=source;
    suggest(copy,[[x+.22,z+.22],[x+2*b.x+.06,z],[x-2*b.x-.06,z],[x,z+2*b.z+.06],[x,z-2*b.z-.06]]);
    items.push(copy);selected=copy.id;
  });
}
function remove(){
  if(!selected)return;
  change(()=>{items=items.filter(item=>item.id!==selected);selected=null});
}
function rotate(amount=15){
  const item=items.find(i=>i.id===selected);
  if(item)change(()=>{item.rotation=cleanAngle(item.rotation+amount);position(item,item.x,item.z,false)});
}

function renderCatalog(){
  const categories=['All',...new Set(Object.values(catalog).map(i=>i.category))];
  $('filters').replaceChildren(...categories.map(name=>{
    const el=document.createElement('button');el.textContent=name;el.setAttribute('aria-pressed',String(category===name));
    el.onclick=()=>{category=name;renderCatalog();[...$('filters').children].find(b=>b.textContent===name)?.focus()};
    return el;
  }));
  $('catalog').replaceChildren(...Object.entries(catalog).filter(([,def])=>category==='All'||def.category===category).map(([type,def])=>{
    const el=document.createElement('button');el.className='add-button';el.title=`Add ${def.name.toLowerCase()}`;
    el.setAttribute('aria-label',el.title);
    el.innerHTML=`<span class="plus" aria-hidden="true">+</span><span class="picto">${icon(def.icon,28)}</span><strong>${def.name}</strong><small>${def.size[0].toFixed(2)} × ${def.size[2].toFixed(2)} m</small>`;
    el.onclick=()=>add(type);return el;
  }));
}
function field(parent,label,value,onChange,settings={}){
  const wrap=document.createElement('label');wrap.className='field';wrap.textContent=label;
  const input=document.createElement('input');
  Object.assign(input,settings);
  input.value=value;wrap.append(input);parent.append(wrap);
  input.onchange=()=>{
    const newValue=input.type==='number'?input.valueAsNumber:input.value;
    if (input.type==='number'&&(!Number.isFinite(newValue)||!input.checkValidity())) {
      input.value=value;toast(`Enter a valid value for ${label.toLowerCase()}.`);return;
    }
    onChange(newValue);
    [...$('inspector').querySelectorAll('input')].find(field=>field.name===input.name)?.focus({preventScroll:true});
  };
}
function renderInspector(){
  const item=items.find(i=>i.id===selected), panel=$('inspector');
  $('inspector-title').textContent=item?.name||'Your layout';
  $('deselect').hidden=!item;
  panel.replaceChildren();
  if(!item) {
    const tip=document.createElement('p');tip.className='tip';
    tip.textContent=items.length?'Select a piece to edit its dimensions, angle, color, or material.':'Add furniture from the library to begin.';
    panel.append(tip);
    const list=document.createElement('ul');list.className='furniture-list';
    for(const piece of items) {
      const row=document.createElement('li'),b=document.createElement('button');
      const swatch=document.createElement('span');swatch.className='swatch';swatch.style.background=piece.color;
      const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent='›';
      b.append(swatch,document.createTextNode(piece.name),arrow);b.onclick=()=>setSelection(piece.id);
      row.append(b);list.append(row);
    }
    if(items.length)panel.append(list);
    return;
  }
  field(panel,'Name',item.name,value=>change(()=>{item.name=value.trim().slice(0,60)||catalog[item.type].name}),{name:'name',maxLength:60});
  const dimensions=document.createElement('p');dimensions.textContent='Dimensions in meters';panel.append(dimensions);
  const grid=document.createElement('div');grid.className='edit-grid';panel.append(grid);
  ['Width','Height','Depth'].forEach((label,i)=>field(grid,label,item.size[i].toFixed(2),
    v=>change(()=>{item.size[i]=v;position(item,item.x,item.z,false)}),
    {type:'number',name:label,min:'.01',max:'6',step:'.01'}));
  field(panel,'Rotation (°)',cleanAngle(item.rotation),v=>change(()=>{item.rotation=cleanAngle(v);position(item,item.x,item.z,false)}),
    {type:'number',name:'rotation',step:'1'});
  const matWrap=document.createElement('label');matWrap.className='field';matWrap.textContent='Material';
  const matSelect=document.createElement('select');matSelect.name='material';
  for(const [key,spec] of Object.entries(materials)) {
    const option=document.createElement('option');option.value=key;option.textContent=spec.name;
    matSelect.append(option);
  }
  matSelect.value=item.material||catalog[item.type].material;
  matSelect.onchange=()=>{
    const next=matSelect.value;
    change(()=>{item.material=next});
    $('inspector').querySelector('select[name="material"]')?.focus({preventScroll:true});
  };
  matWrap.append(matSelect);panel.append(matWrap);
  field(panel,'Color',item.color,v=>change(()=>{item.color=v}),{type:'color',name:'color'});
  const swatchRow=document.createElement('div');swatchRow.className='swatches';swatchRow.setAttribute('aria-label','Color swatches');
  for(const [label,hex] of swatches) {
    const b=document.createElement('button');b.type='button';b.style.background=hex;b.title=label;b.setAttribute('aria-label',`${label} (${hex})`);
    b.setAttribute('aria-pressed',String(item.color.toLowerCase()===hex.toLowerCase()));
    b.onclick=()=>change(()=>{item.color=hex});
    swatchRow.append(b);
  }
  panel.append(swatchRow);
  const warning=document.createElement('p');warning.className='warning';warning.textContent=fitWarning(item);warning.hidden=!warning.textContent;panel.append(warning);
  const actions=document.createElement('div');actions.className='edit-actions';
  for(const [label,fn] of [['Rotate 15°',()=>rotate()],['Duplicate',duplicate],['Remove',remove]]) {
    const b=document.createElement('button');b.className='button';b.textContent=label;b.onclick=fn;actions.append(b);
  }
  panel.append(actions);
  const tip=document.createElement('p');tip.textContent='Use arrow keys to nudge 1 cm. Hold Shift for 10 cm.';panel.append(tip);
}

function pointer(event){
  const rect=viewport.getBoundingClientRect();
  cursor.set(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
  ray.setFromCamera(cursor,camera);
}
function pick(){
  for(const hit of ray.intersectObjects(furnitureRoot.children,true)){
    let object=hit.object;
    while(object&&!object.userData.furnitureId)object=object.parent;
    if(object)return object.userData.furnitureId;
  }
  return null;
}
let emptyDown=null;
viewport.addEventListener('pointerdown',event=>{
  if(event.button!==0||drag||!event.isPrimary)return;
  pointer(event);
  const id=pick(), item=items.find(i=>i.id===id);
  if (!item||!ray.ray.intersectPlane(floorPlane,pointerFloor)) {
    emptyDown={x:event.clientX,y:event.clientY};return;
  }
  event.stopImmediatePropagation();event.preventDefault();
  viewport.focus({preventScroll:true});viewport.setPointerCapture(event.pointerId);
  setSelection(id);
  drag={id:event.pointerId, item,before:clone(items),dx:item.x-pointerFloor.x,dz:item.z-pointerFloor.z,
    startX:event.clientX,startY:event.clientY,changed:false};
  viewport.classList.add('moving');
},{capture:true});
viewport.addEventListener('pointermove',event=>{
  if(drag&&drag.id===event.pointerId) {
    if(!drag.changed&&Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<3)return;
    pointer(event);
    if(ray.ray.intersectPlane(floorPlane,pointerFloor)) {
      drag.changed=true;
      position(drag.item,pointerFloor.x+drag.dx,pointerFloor.z+drag.dz,!event.altKey);
      const group=groups.get(drag.item.id);
      group.position.x=drag.item.x;group.position.z=drag.item.z;
      renderer.shadowMap.needsUpdate=true;
      updateOutline();draw();
    }
  } else if (event.pointerType==='mouse'&&event.buttons===0) {
    pointer(event);
    viewport.classList.toggle('hover-item',!!pick());
  }
});
function endDrag(event){
  if(drag?.id===event.pointerId) {
    if(drag.changed && JSON.stringify(drag.before)!==JSON.stringify(items)) record(drag.before);
    drag=null;viewport.classList.remove('moving');renderInspector();
  } else if(emptyDown&&event.type==='pointerup'&&Math.hypot(event.clientX-emptyDown.x,event.clientY-emptyDown.y)<4) {
    setSelection(null);
  }
  emptyDown=null;
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(name,endDrag);

document.addEventListener('keydown',event=>{
  if (event.target.closest('input,select,textarea,[contenteditable]')) return;
  const key=event.key.toLowerCase(), modifier=event.metaKey||event.ctrlKey;
  if(modifier&&key==='z') {
    event.preventDefault();
    if(event.shiftKey)undo(redoStack,undoStack);else undo(undoStack,redoStack);
  }
  if(modifier&&key==='y'){event.preventDefault();undo(redoStack,undoStack)}
  if(key==='escape')setSelection(null);
  const item=items.find(i=>i.id===selected);
  if(!item||drag)return;
  if(key==='delete'||key==='backspace'){event.preventDefault();remove()}
  if(key==='r'&&!modifier){event.preventDefault();rotate(event.shiftKey?-15:15)}
  if(modifier&&key==='d'){event.preventDefault();duplicate()}
  const movement={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}[key];
  if(movement) {
    event.preventDefault();
    const step=event.shiftKey?.1:.01;
    change(()=>position(item,item.x+movement[0]*step,item.z+movement[1]*step,false));
  }
});

function setMode(value){
  mode=value;
  $('view-3d').setAttribute('aria-pressed',String(mode==='3d'));
  $('view-plan').setAttribute('aria-pressed',String(mode==='plan'));
  $('room-labels').hidden=mode!=='plan';
  $('walls').hidden=mode==='plan';
  $('view-help').textContent=mode==='plan'?'Drag furniture to move · Drag empty space to pan · Scroll to zoom':'Drag furniture to move · Drag empty space to orbit · Scroll to zoom';
  resetCamera();
}
function zoom(amount){
  camera.zoom=T.MathUtils.clamp(camera.zoom*amount,controls.minZoom,controls.maxZoom);
  camera.updateProjectionMatrix();draw();
}
function download(data,name){
  const url=URL.createObjectURL(data),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const layoutAction=fn=>()=>{ $('project').open=false;fn() };
$('save-layout').onclick=layoutAction(()=>download(new Blob([JSON.stringify({version:1,items},null,2)],{type:'application/json'}),'Apartment 36 Layout.json'));
$('open-layout').onclick=layoutAction(()=>$('layout-file').click());
$('layout-file').onchange=async event=>{
  const file=event.target.files[0];
  event.target.value='';
  if(!file)return;
  try {
    const loaded=readLayout(JSON.parse(await file.text()));
    change(()=>{items=loaded;selected=null});toast('Opened saved layout');
  } catch(error){toast(error instanceof SyntaxError?'This file could not be read as a layout.':error.message)}
};
$('export-model').onclick=layoutAction(async ()=>{
  toast('Preparing 3D model…');
  try {
    const current=architecture(), output=new T.Scene();output.name='Apartment 36';
    current.swings.removeFromParent();
    output.add(current.shell);
    const movable=new T.Group();movable.name='Movable furniture';output.add(movable);
    for(const item of items)movable.add(furnishing(item));
    const glb=await new GLTFExporter().parseAsync(output,{binary:true,maxTextureSize:2048});
    download(new Blob([glb],{type:'model/gltf-binary'}),'Apartment 36.glb');
    toast('3D model exported');
  } catch(error) {
    console.error(error);toast('3D export failed. Download your layout to save your edits.');
  }
});
$('starter').onclick=layoutAction(()=>{change(()=>{items=clone(initial);selected=null});toast('Restored starter furniture')});
$('clear').onclick=layoutAction(()=>{change(()=>{items=[];selected=null});toast('Cleared furniture. Undo to restore it.')});
document.addEventListener('click',event=>{if(!$('project').contains(event.target))$('project').open=false});
$('view-3d').onclick=()=>setMode('3d');
$('view-plan').onclick=()=>setMode('plan');
$('walls').onchange=()=>{wallDisplay();draw()};
$('zoom-in').onclick=()=>zoom(1.18);
$('zoom-out').onclick=()=>zoom(1/1.18);
$('fit').onclick=resetCamera;
$('undo').onclick=()=>undo(undoStack,redoStack);
$('redo').onclick=()=>undo(redoStack,undoStack);
$('deselect').onclick=()=>setSelection(null);

save();historyButtons();renderCatalog();rebuild();renderInspector();setMode('3d');
