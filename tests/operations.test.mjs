import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLevel} from '../src/game/level.js';
import {NavMesh} from '../src/engine/nav.js';
import {bakeLightmaps,visibleFaces} from '../src/engine/lightmap.js';
import {Simulation,MAX_ENEMIES,encodeState,decodeState} from '../src/game/simulation.js';
import {MAX_PROJECTILES} from '../src/game/weapons.js';
import {levelId,verifyReplay,REPLAY_FORMAT,REPLAY_VERSION} from '../src/game/replay.js';
import {goal,interactTarget,objectiveTarget,updateObjectives} from '../src/game/objectives.js';
import {recover,records,settle} from '../src/career.js';
import {play} from './driver.mjs';

const tape=(map,g,inputs)=>({format:REPLAY_FORMAT,version:REPLAY_VERSION,operation:map.index,
  level:levelId(map),seed:g.seed,ticks:g.tick,truncated:false,inputs,digest:g.digest()});
const scene=i=>{
  const map=buildLevel(i);
  return new Simulation(map,new NavMesh(map.world,{seeds:[map.spawn]}));
};

test('seven independent collision identities, lightmap budgets and navigable pickups',async()=>{
  const ids=new Set();
  for(let i=0;i<7;i++){
    const run=scene(i),{map,nav}=run;
    assert.equal(goal(run),'CLEAR '+map.zones[1].name);
    ids.add(levelId(map));
    const start=nav.nearest(map.spawn);
    for(const point of [map.rifle,map.power,...map.pickups,...map.drives,...(map.pads||[]),...(map.cargo||[]),map.extract,...map.encounters.flat().map(([,x,y])=>[x,y,25])]){
      const end=nav.nearest(point);
      assert.ok(nav.findPath(start,end)?.length);
      assert.ok(Math.hypot(point[0]-end.p[0],point[1]-end.p[1])<85);
    }
    const bake=await bakeLightmaps(map.world,visibleFaces(map.world),map);
    assert.ok(bake.faces.length>500);
  }
  assert.equal(ids.size,7);
});

for(const i of [1,2,3,4,5,6])test('operation '+(i+1)+' clears from inputs, then reproduces the suspended and final state',()=>{
  const {map,nav,inputs,g}=play(i);
  assert.equal(g.status,'victory');
  assert.equal(g.wave,map.op.waves);
  assert.ok(g.relays.every(Boolean));
  assert.ok(g.stats.kills>=25);
  assert.ok(verifyReplay(map,nav,tape(map,g,inputs)).match);
  const run=new Simulation(map,nav,g.seed);
  let copy=null;
  const split=inputs.findIndex((_,i)=>i>inputs.length*.58);
  for(const [tick,input] of inputs.entries()){
    run.step(input);
    if(copy)copy.step(input);
    assert.ok(run.enemies.length<=MAX_ENEMIES&&run.projectiles.length<=MAX_PROJECTILES);
    if(tick===split){
      const save=JSON.parse(JSON.stringify(tape(map,run,inputs.slice(0,tick+1))));
      assert.equal(recover(map,nav,save.level,save)?.digest(),run.digest());
      assert.equal(recover(map,nav,save.level,{...save,truncated:true}),null);
      assert.equal(recover(map,nav,save.level,{...save,digest:'00000000'}),null);
      copy=Simulation.fromSnapshot(map,nav,decodeState(encodeState(run.snapshot())));
      assert.throws(()=>Simulation.fromSnapshot(buildLevel(0),nav,run.snapshot()),/another operation/);
    }
  }
  assert.deepEqual(copy.snapshot(),g.snapshot());
});

test('the reservoir only accrues while in sight and in range, and cannot be skipped',()=>{
  const g=scene(1);
  g.stage=5;g.wave=2;g.enemies=[];
  for(let i=0;i<400;i++)updateObjectives(g,{});
  assert.equal(g.stage,5);assert.equal(g.upload,0);
  g.player.origin=[g.map.core[0]-60,g.map.core[1],25];
  for(let i=0;i<359;i++)updateObjectives(g,{});
  assert.equal(g.stage,5);assert.equal(g.upload,359);
  updateObjectives(g,{});assert.equal(g.stage,6);assert.equal(g.enemies[0].kind,'custodian');
});
test('release switches reject out-of-order interaction',()=>{
  const g=scene(2);
  g.stage=3;g.enemies=[];
  const [x,y]=g.map.relay[1];g.player.origin=[x-55,y,25];
  assert.equal(interactTarget(g),null);
  for(let i=0;i<120;i++)updateObjectives(g,{interact:true});
  assert.deepEqual(g.relays,[false,false,false]);
  g.relays[0]=true;
  assert.equal(interactTarget(g).index,1);
});
test('drive credit is unique and the boardroom requires two drives',()=>{
  const g=scene(3);g.stage=4;g.enemies=[];
  const [x,y]=g.map.core;
  g.player.origin=[x-55,y,25];
  assert.equal(interactTarget(g),null);
  for(let i=0;i<2;i++){
    const [u,v]=objectiveTarget(g);
    g.player.origin=[u,v,25];g.step();g.step();
    assert.equal(g.driveCount,i+1);
  }
  g.player.origin=[x-55,y,25];assert.equal(interactTarget(g).kind,'core');
});
test('auditor repair is suppressed by a stun and never revives actors',()=>{
  const g=scene(2),a=g.enemies.find(e=>e.kind==='auditor'),h=g.enemies.find(e=>e.kind==='harvester');
  g.enemies=[a,h];a.origin=[250,0,25];h.origin=[330,0,25];a.awake=true;
  const pulse=180-a.id*17;
  h.health=20;a.stunUntil=pulse+1;g.tick=pulse-1;g.step();
  assert.equal(h.health,20);
  g.tick=pulse+179;g.step();
  assert.equal(h.health,44);assert.ok(g.events.some(e=>e.type==='repair'));
  h.dead=true;h.health=0;g.tick=pulse+359;g.step();
  assert.ok(!g.events.some(e=>e.type==='repair'));
});
test('record marks stack across victories while losses never pay',()=>{
  const rows=records([{best:-10,marks:7}]),g=scene(3);
  g.tick=400;g.drives=7;g.status='defeat';settle(rows,g);assert.ok(rows.every(x=>!x));
  g.status='victory';g.stats.damageTaken=80;settle(rows,g);
  g.tick=450;g.drives=3;g.stats.damageTaken=12;settle(rows,g);
  assert.deepEqual(rows[3],{best:400,marks:7});
  assert.deepEqual(records(JSON.parse(JSON.stringify(rows))),rows);
});
