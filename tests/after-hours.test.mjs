import test from 'node:test';
import assert from 'node:assert/strict';
import {waypoint,interactCommand,checkpointKey} from '../src/operator.js';
import {sequence} from '../src/score.js';
import {buildLevel} from '../src/game/level.js';
import {Simulation} from '../src/game/simulation.js';
import {updateProjectiles} from '../src/game/weapons.js';

test('compass chooses the next actual portal in both directions',()=>{
  for(let i=0;i<7;i++){
    const map=buildLevel(i);
    const middle=z=>[(z.from+z.to)/2,0,25];
    for(const [k,z] of map.zones.entries()){
      const p=middle(z);
      assert.equal(waypoint(map,p,p),p);
      if(!k)continue;
      const door=[z.from,map.op.doors?.[k-1]||0,25];
      assert.deepEqual(waypoint(map,middle(map.zones[k-1]),map.extract),door);
      assert.deepEqual(waypoint(map,p,map.spawn),door);
      assert.equal(waypoint(map,door,map.spawn),map.spawn);
    }
  }
});

function relay(){
  const g=new Simulation(buildLevel(2),null);
  g.enemies=[];g.stage=3;
  const [x,y]=g.map.relay[0];g.player.origin=[x-60,y,25];
  return g;
}

test('one short tap produces 120 ordinary interaction commands, then releases',()=>{
  const g=relay(),mirror=relay(),controls={press:true};
  const key=checkpointKey(g);
  for(let i=0;i<120;i++){
    const input={interact:interactCommand(g,controls,false,true)};
    assert(input.interact);
    g.step(input);mirror.step({interact:true});
  }
  assert.equal(g.digest(),mirror.digest());assert(g.relays[0]);
  assert(!interactCommand(g,controls,false,true));
  assert.notEqual(key,checkpointKey(g));
  const next=checkpointKey(g);g.wave++;assert.notEqual(next,checkpointKey(g));
});

test('second tap, range loss and loss of sight cancel the interaction',()=>{
  const g=relay(),controls={};
  const sample=(held,tap=true)=>interactCommand(g,controls,held,tap);
  assert(sample(true));assert(sample(true));assert(sample(false));
  assert(!sample(true));assert(!sample(false));
  assert(sample(true));const start=g.player.origin;
  g.player.origin=g.map.spawn;assert(!sample(false));
  g.player.origin=start;assert(!sample(false));assert(sample(true));
  g.world.lineClear=()=>false;assert(!sample(false));
  g.world.lineClear=()=>true;assert(!sample(false));
  assert(sample(true,false));assert(!sample(false,false));
});

test('incoming direction follows the shot even if its source moved away',()=>{
  const g=new Simulation(buildLevel(),null);
  g.projectiles=[{owner:2,velocity:[-600,0,0],origin:[195,0,30],until:60,damage:8}];
  updateProjectiles(g);
  const hit=g.events.find(e=>e.type==='damage');
  assert(hit);assert(Math.abs(hit.bearing)<.00001);
  const digest=g.digest();g.events.length=0;assert.equal(g.digest(),digest);
});

test('seven distinct scores have matched, finite, repeatable layers',()=>{
  const lengths=new Set();
  for(let i=0;i<7;i++){
    const [a,b]=sequence(i,8000);
    assert.equal(a.length,b.length);lengths.add(a.length);
    assert(a.some(v=>v>.05)&&b.some(v=>v>.05));
    assert(a.every(v=>Math.abs(v)<=1.1)&&b.every(v=>Math.abs(v)<=1.1));
    assert.deepEqual(sequence(i,8000),[a,b]);
  }
  assert.equal(lengths.size,7);
});
