import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLevel} from '../src/game/level.js';
import {Simulation,decodeState,encodeState} from '../src/game/simulation.js';
import {goal,objectiveTarget,interactTarget,updateObjectives} from '../src/game/objectives.js';
import {PAD_TICKS,activePad,updateShift} from '../src/game/shift.js';
import {checkpointKey} from '../src/operator.js';
import {FILES,fileDrives,countFiles,restoreInbox} from '../src/inbox.js';
import {Effects} from '../src/effects.js';
import {levelId} from '../src/game/replay.js';

const scene=(i,stage)=>{
  const g=new Simulation(buildLevel(i),null);
  g.stage=stage;g.enemies=[];return g;
};
const restore=g=>Simulation.fromSnapshot(g.map,null,decodeState(encodeState(g.snapshot())));

test('dispatch accepts either parcel first and consumes exactly one per relay',()=>{
  const g=scene(4,3),{cargo,relay}=g.map;
  const visit=([x,y])=>{g.player.origin=[x-58,y,24];};
  visit(relay[1]);assert.equal(interactTarget(g),null);
  const key=checkpointKey(g);
  g.player.origin=cargo[1];updateObjectives(g,{});
  assert.equal(g.shift.collected,2);assert.notEqual(checkpointKey(g),key);
  assert.match(goal(g),/DELIVER/);
  g.player.origin=cargo[0];updateObjectives(g,{});assert.equal(g.shift.collected,2);
  const backup=restore(g);
  visit(relay[1]);
  for(let k=0;k<120;k++)updateObjectives(g,{interact:true});
  assert.deepEqual(g.relays,[false,true]);assert.equal(g.shift.parcel,-1);
  assert.equal(backup.shift.parcel,1);assert.equal(objectiveTarget(g),cargo[0]);
  g.player.origin=cargo[1];updateObjectives(g,{});assert.equal(g.shift.parcel,-1);
  g.player.origin=cargo[0];updateObjectives(g,{});visit(relay[0]);
  for(let k=0;k<120;k++)updateObjectives(g,{interact:true});
  assert.equal(g.stage,4);assert.equal(g.shift.collected,3);
});

test('the active cold pad retains partial time, advances once and gates the boss',()=>{
  const g=scene(5,5);g.wave=g.map.op.waves;
  g.player.origin=g.map.pads[2];updateObjectives(g,{});assert.equal(g.upload,0);
  for(const pad of g.map.pads){
    assert.equal(activePad(g),pad);
    const key=checkpointKey(g);
    g.player.origin=pad;
    for(let k=0;k<PAD_TICKS-1;k++)updateObjectives(g,{});
    g.player.origin=g.map.spawn;updateObjectives(g,{});
    assert.equal(g.stage,5);assert.equal(g.upload%PAD_TICKS,PAD_TICKS-1);
    assert.equal(key,checkpointKey(g));assert.equal(g.digest(),restore(g).digest());
    g.player.origin=pad;updateObjectives(g,{});assert.notEqual(key,checkpointKey(g));
  }
  assert.equal(g.stage,6);assert.equal(g.enemies[0].kind,'archivist');
});

test('vault pass redirects extraction and spawns the return patrol only once',()=>{
  const g=scene(6,7);
  updateObjectives(g,{});assert.equal(g.status,'playing');
  assert.equal(objectiveTarget(g),g.map.extract);
  g.player.origin=g.map.extract;updateObjectives(g,{});
  assert.equal(objectiveTarget(g),g.map.spawn);assert.equal(g.alive,4);
  updateObjectives(g,{});assert.equal(g.alive,4);
  const copy=restore(g);assert.equal(copy.digest(),g.digest());
  copy.player.origin=g.map.spawn;updateObjectives(copy,{});assert.equal(copy.status,'victory');
});

test('a boss warning is fixed, dodgeable, interrupted by stun and checkpointed',()=>{
  const g=scene(4,6);g.spawnEncounter(g.map.bossIndex);
  const b=g.enemies[0];b.origin=[350,0,25];g.tick=30;
  updateShift(g);const marker=g.shift.mark;assert(marker);
  const backup=restore(g);
  g.player.origin=[300,0,25];g.tick=marker.until;updateShift(g);
  assert.equal(g.player.health,125);assert.equal(g.shift.mark,null);
  backup.tick=marker.until;updateShift(backup);assert.equal(backup.player.health,111);
  g.tick=g.shift.next;updateShift(g);assert(g.shift.mark);
  b.stunUntil=g.tick+30;updateShift(g);assert.equal(g.shift.mark,null);
});

test('new objective positions are part of replay identity',()=>{
  for(const [i,key] of [[4,'cargo'],[5,'pads']]){
    const map=buildLevel(i),before=levelId(map);
    map[key][0][1]++;assert.notEqual(levelId(map),before);
  }
});

test('audit inbox imports earlier collection medals and only unlocks unique drives',()=>{
  const old=[{marks:7},{marks:3},null,{marks:1}];
  let bits=restoreInbox(-1,old);assert.equal(countFiles(bits),3);
  bits=fileDrives(bits,6,4);assert.equal(countFiles(bits),4);
  assert.equal(fileDrives(bits,6,4),bits);assert.equal(fileDrives(bits,0,7),bits);
  for(let i=1;i<=6;i++)bits=fileDrives(bits,i,7);
  assert.equal(countFiles(bits),18);assert.equal(new Set(FILES.flat().map(x=>x[0])).size,18);
});

test('recycling 600 visual slots resets every particle and preserves active order',()=>{
  const f=new Effects(),slots=new Set(f.pool);
  for(let i=0;i<20;i++){
    f.burst([i,3,4],[1,0,0],765);
    assert.equal(f.points.length,600);assert(f.points.every(p=>slots.has(p)&&p.p[0]===i));
    f.update(.33);
    assert.equal(f.pool.length+f.points.length,600);
    assert.equal(new Set([...f.pool,...f.points]).size,600);
    f.update(1);assert.equal(f.points.length,0);
  }
});
