const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const nodes={};function node(id){return nodes[id]||(nodes[id]={value:id==='layout'?'single':'',checked:['dimensions','panels'].includes(id),style:{},classList:{toggle(){},add(){},remove(){}},setAttribute(){},addEventListener(){},insertAdjacentHTML(){},closest(){return null},getContext(){return null},clientWidth:700,clientHeight:470});}
const ctx={console,assert,document:{getElementById:node,querySelectorAll:()=>[]},localStorage:{getItem(){return null},setItem(){}},ResizeObserver:class{observe(){}},requestAnimationFrame(){},setTimeout(){},devicePixelRatio:1};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8'),ctx);
vm.runInContext(`
let count=0;
function finite(){for(const p of parts){for(const v of p.v)assert(v.every(Number.isFinite));if(p.size)assert(p.size.every(v=>v>0));}assert(cuts.every(c=>c.len>0&&c.qty>0));}
function directCase(a){state.type='desk';state.desk={...defaults.desk,...a,direct:true};build();finite();const d=state.desk,base=parts.find(p=>p.name==='Lower panel'),top=parts.find(p=>p.name==='Wood top'),posts=parts.filter(p=>p.name==='Load-bearing shelf upright'),rails=parts.filter(p=>p.name.startsWith('Shelf top ')),baseRails=parts.filter(p=>p.name==='Lower base X rail'),bridges=parts.filter(p=>p.name==='Cabinet bearing bridge');assert.equal(posts.length,4);assert.equal(base.origin[2],baseRails[0].origin[2]+40);for(const post of posts){assert.equal(post.origin[2],base.origin[2]+18);assert.equal(post.origin[2]+post.size[2],top.origin[2]);assert((d.matchBase?baseRails:bridges).some(b=>Math.abs(b.origin[1]-post.origin[1])<1e-6&&post.origin[0]>=b.origin[0]&&post.origin[0]+40<=b.origin[0]+b.size[0]));}for(const r of rails)assert.equal(r.origin[2]+40,top.origin[2]);assert(!parts.some(p=>/Lift|Fixed upright|Box support riser|Box top panel|Box bottom panel/.test(p.name)));assert.equal(parts.filter(p=>p.name==='Internal shelf').length,d.boxlevels);assert.equal(base.origin[0],(d.w-base.size[0])/2);assert.equal(base.origin[1],(d.d-base.size[1])/2);assert(base.size[0]<d.w&&base.size[1]<d.d);count++;}
directCase({});const directTotal=cuts.reduce((s,c)=>s+c.len*c.qty,0);assert.equal(directTotal,9848);
for(const w of [900,1200,1800])for(const d of [900,1200,1600])for(const h of [740,900,1140])for(const t of [18,40])for(const wheel of [75,125])for(const ledge of [50,200])directCase({w,d,h,t,wheel,ledge,boxw:900,boxd:800,boxlevels:3,boxdoors:true});
for(const [boxw,boxd] of [[600,600],[700,450],[350,300],[850,750]]){directCase({matchBase:true,boxw,boxd});const b=parts.find(p=>p.name==='Lower panel');assert.equal(b.size[0],state.desk.boxw);assert.equal(b.size[1],state.desk.boxd);assert.equal(parts.filter(p=>p.name==='Cabinet bearing bridge').length,0);assert(!cuts.some(c=>c.name==='Cabinet bearing bridges'));}
directCase({matchBase:true});assert.equal(cuts.reduce((s,c)=>s+c.len*c.qty,0),7608);let savedMatch=JSON.parse(JSON.stringify(state));state=validate(savedMatch);build();assert.equal(parts.find(p=>p.name==='Lower panel').size[0],600);assert.equal(state.desk.ledge,100);state.desk.matchBase=false;build();assert.equal(parts.find(p=>p.name==='Lower panel').size[0],800);
state.desk={...defaults.desk,direct:false,electric:true,boxh:400,boxbottom:220};build();finite();assert.equal(cuts.reduce((s,c)=>s+c.len*c.qty,0),17688);assert.equal(parts.filter(p=>p.name==='Lift outer envelope').length,4);count++;
state.desk={...defaults.desk,direct:false,electric:false,boxh:400,boxbottom:220};build();finite();assert.equal(parts.filter(p=>p.name==='Fixed upright').length,4);count++;
state.type='shelf';state.shelf={...defaults.shelf};build();finite();assert.equal(cuts.reduce((s,c)=>s+c.len*c.qty,0),20648);count++;
assert.equal(validate({desk:{w:1200,electric:true}}).desk.direct,false);
state.type='desk';state.desk={...defaults.desk};build();let exports={};download=(name,text)=>exports[name.split('.').pop()]=text;$('csv').onclick();$('obj').onclick();$('scad').onclick();$('save').onclick();assert(exports.csv.includes('Shelf-supported fixed height'));assert(exports.csv.includes('Lower panel'));assert(!exports.csv.includes('Box top'));assert(exports.obj.includes('Load-bearing_shelf_upright'));assert(exports.scad.includes('cube([800,800,18])'));assert.equal(JSON.parse(exports.json).desk.direct,true);
state.desk.matchBase=true;build();$('csv').onclick();$('obj').onclick();$('scad').onclick();$('save').onclick();assert(exports.csv.includes('600\",\"600\",\"18'));assert(!exports.csv.includes('Cabinet bearing bridges'));assert(exports.scad.includes('cube([600,600,18])'));assert.equal(JSON.parse(exports.json).desk.matchBase,true);
// Tabletop view toggle preserves the cabinet panels and construction model.
state.type='desk';state.desk={...defaults.desk,matchBase:true};controls();const allCount=parts.length,woodCount=parts.filter(p=>p.kind==='wood').length;assert(isPartVisible(parts.find(p=>p.name==='Wood top')));$('hideTop').onchange({target:{checked:true}});assert.equal(state.desk.hideTop,true);assert.equal(parts.length,allCount);assert.equal(parts.filter(isPartVisible).length,allCount-1);assert.equal(parts.filter(p=>p.kind==='wood'&&isPartVisible(p)).length,woodCount-1);assert.equal(woods.find(w=>w.name==='Tabletop').qty,1);assert.equal($('baseWidthValue').textContent,'600 mm');assert.equal($('baseLengthValue').textContent,'600 mm');
let visibilitySave=validate(JSON.parse(JSON.stringify(state)));assert.equal(visibilitySave.desk.hideTop,true);$('hideTop').onchange({target:{checked:false}});assert(parts.every(isPartVisible));
state.desk.boxw=700;state.desk.boxd=450;build();assert.equal($('baseWidthValue').textContent,'700 mm');assert.equal($('baseLengthValue').textContent,'450 mm');
state.type='shelf';build();$('hideTop').checked=true;assert(parts.filter(p=>p.kind==='wood').every(isPartVisible));
// Panel dimensions, clearances and support placement at the parameter limits.
let panelCases=0;
for(const w of [900,1200,1800])for(const d of [450,600,750])for(const t of [6,18,60])for(const custom of [false,true]){
 state.type='shelf';state.shelf={...defaults.shelf,w,d,t,wheel:125,matchPanels:!custom,panelw:custom?650:1200,paneld:custom?320:600};build();finite();
 const a=state.shelf,{PW,PD,PX,PY,notchW,notchD}=shelfPanelDimensions(a),top=parts.find(p=>p.name==='Top deck');
 assert.deepEqual(top.size,[PW,PD,t]);assert.equal(top.origin[0],PX);assert.equal(top.origin[1],PY);
 assert.equal(woods.find(p=>p.name==='Lower decks').w,PW);assert.equal(woods.find(p=>p.name==='Lower decks').d,PD);assert.equal(woods.find(p=>p.name==='Lower decks').t,t);
 const supports=parts.filter(p=>p.name==='Deck depth support');assert.equal(supports.length,a.levels*3);for(const p of supports){assert(p.origin[0]>=PX);assert(p.origin[0]+p.size[0]<=PX+PW);assert(p.origin[2]>=a.wheel+20);}
 const decks=parts.filter(p=>p.kind==='wood'&&p.name!=='Top deck'),posts=parts.filter(p=>p.name==='Shelf upright');
 const expectedArea=PW*PD-(notchW&&notchD?4*notchW*notchD:0);
 assert(Math.abs(decks.reduce((n,p)=>n+p.size[0]*p.size[1]*p.size[2],0)-expectedArea*t*(a.levels-1))<1e-6);
 for(const panel of decks)for(const post of posts)assert(![0,1,2].every(i=>Math.min(panel.origin[i]+panel.size[i],post.origin[i]+post.size[i])-Math.max(panel.origin[i],post.origin[i])>1e-6),'Panel intersects an upright');
 const restored=validate(JSON.parse(JSON.stringify(state)));assert.equal(restored.shelf.panelw,PW);assert.equal(restored.shelf.paneld,PD);assert.equal(restored.shelf.t,t);assert.equal(restored.shelf.matchPanels,!custom);panelCases++;
}
state.shelf={...defaults.shelf,matchPanels:false,panelw:1000,paneld:500,t:24};build();$('csv').onclick();$('obj').onclick();$('scad').onclick();$('save').onclick();
assert(exports.csv.includes('1000\",\"500\",\"24'));assert(exports.scad.includes('cube([1000,500,24])'));assert(exports.obj.includes('Top_deck'));assert.equal(JSON.parse(exports.json).shelf.panelw,1000);
state.shelf.w=900;state.shelf.d=450;build();assert.equal(state.shelf.panelw,900);assert.equal(state.shelf.paneld,450);
state.shelf={...defaults.shelf,w:1500,d:700};controls();assert.equal(state.shelf.panelw,1500);assert.equal(state.shelf.paneld,700);assert($('controls').innerHTML.includes('Panel width (W)'));assert($('controls').innerHTML.includes('Panel height / thickness (H)'));assert($('controls').innerHTML.includes('Panel depth (D)'));
$('matchPanels').onchange({target:{checked:false}});assert.equal(state.shelf.matchPanels,false);
const legacyShelf=validate({type:'shelf',shelf:{w:1500,d:700,t:24}});assert.equal(legacyShelf.shelf.matchPanels,true);
console.log(panelCases+' shelf-panel dimension, clearance, support, persistence and export cases passed.');
console.log('Tabletop visibility, saved settings and base width/length outputs passed.');
console.log(count+' geometry and support-contact cases passed; legacy modes, import and 4 exports verified.');console.log('Default profile reduction: '+((1-directTotal/17688)*100).toFixed(1)+'%');
`,ctx);
