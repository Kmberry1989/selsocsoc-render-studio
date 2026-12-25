const {readFileSync}=require('node:fs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const html=readFileSync('index.html','utf8');
const section=html.slice(html.indexOf('function frameDistance('),html.indexOf('document.getElementById(\'studioPortraitPresets\')'));
const calls=[];
const v=(x,y,z)=>calls.push(['v',x,y,z]);const ctx={Math,ready:true,stageState:{active:false,cast:[]},camera:{aspect:1,fov:28,position:{set:v}},controls:{target:{set:v},update:()=>{}},state:{turntable:true},document:{getElementById:()=>({setAttribute(){}}),querySelectorAll:()=>[]},setBackground: x=>calls.push(['background',x]),setLighting:x=>calls.push(['light',x]),formation:()=>calls.push(['formation']),setStageBackdrop:()=>{},setStageLighting:()=>{},updateCinemaOverlay:()=>{}};
vm.createContext(ctx);vm.runInContext(section,ctx);
test('square exports and narrower previews frame wide subjects',()=>{const d=ctx.frameDistance(7,2,1,28);assert.ok(d>15);assert.equal(ctx.frameDistance(7,2,2,28),d);assert.ok(ctx.frameDistance(7,2,.5,28)>d)});
test('portrait keeps appearance data intact',()=>{ctx.state.subject='lyla';ctx.state.outfit='festival';ctx.applyPortraitPreset('identity');assert.equal(ctx.state.subject,'lyla');assert.equal(ctx.state.outfit,'festival');assert.equal(ctx.state.turntable,false);assert.ok(calls.find(x=>x[0]==='light'&&x[1]==='soft'))});
test('group camera centers and fits six cast members',()=>{ctx.stageState.active=true;ctx.stageState.cast=Array.from({length:6},(_,i)=>({id:i,x:i*1.25,z:i*.1,subject:'npc'+i}));ctx.applyGroupPreset('ensemble');assert.equal(ctx.stageState.cast.length,6);assert.equal(ctx.stageState.cast[0].subject,'npc0');assert.equal(ctx.stageState.camera,'group');assert.ok(ctx.controls.maxDistance>13);assert.ok(calls.some(x=>x[0]==='v'&&x[1]===3.125))});
test('bundled Three fallback keeps the original capsule dimensions',()=>{
  const THREE={
    Vector2: class {constructor(x,y){Object.assign(this,{x,y})}},
    LatheGeometry: class {constructor(points,sides){Object.assign(this,{points,sides})}}
  };
  const body=vm.runInNewContext(html.slice(html.indexOf('function makeRosterBody()'),html.indexOf('async function boot()'))+';makeRosterBody()', {THREE});
  assert.equal(body.sides,20);
  assert.equal(Math.max(...body.points.map(p=>p.x)),0.29);
  assert.equal(body.points.length,18);
  assert.equal(body.points[8].y,-0.27);
  assert.equal(body.points[9].y,0.27);
  assert.ok(Math.abs(body.points.at(-1).y-body.points[0].y-1.12)<1e-8);
});
test('subject choices follow named manifest faces, including later additions',()=>{
  const label={};
  const roster=html.slice(html.indexOf('let npcOrder='),html.indexOf('const NPC_MANIFEST_URL='));
  const result=vm.runInNewContext(roster+`
    syncRoster({gideon:{name:'Gideon'}, 'kyle-busker':{name:'Kyle'}});
    [npcOrder.join(','), npcNames.gideon, npcNames['kyle-busker']]`,{document:{getElementById:()=>label}});
  assert.deepEqual([...result],['gideon,kyle-busker','Gideon','Kyle']);
  assert.equal(label.textContent,'3 choices');
});
