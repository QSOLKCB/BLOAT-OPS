import test from 'node:test';
import assert from 'node:assert/strict';
import {buildLevel} from '../src/game/level.js';
import {NavMesh} from '../src/engine/nav.js';
import {Simulation,encodeState,decodeState} from '../src/game/simulation.js';
import {ARC,cycleSlot,arcCharge,MAX_PROJECTILES,fireWeapon,updateProjectiles} from '../src/game/weapons.js';
import {levelId,REPLAY_FORMAT,REPLAY_VERSION,validateReplay,verifyReplay} from '../src/game/replay.js';

const map=buildLevel(),nav=new NavMesh(map.world,{seeds:[map.spawn]});
const make=()=>new Simulation(map,nav,413);

test('slot cycling skips the locked Remover in both directions and honours manual selection at pickup',()=>{
  for(const dir of [-1,1]){
    assert.equal(cycleSlot(0,false,dir),ARC);
    assert.equal(cycleSlot(ARC,false,dir),0);
  }
  assert.deepEqual([0,1,ARC].map(s=>cycleSlot(s,true)),[1,ARC,0]);
  assert.deepEqual([0,1,ARC].map(s=>cycleSlot(s,true,-1)),[ARC,0,1]);
  const g=make();
  g.player.origin=map.rifle.slice();g.stage=1;
  g.step({weapon:ARC});
  assert.equal(g.player.hasRifle,true);
  assert.equal(g.player.weapon,ARC);
  g.step({weapon:1});
  assert.equal(g.player.weapon,1);
});

test('FORK-3 has a 54-tick recharge independent of switches and all ammo reserves',()=>{
  const g=make(),p=g.player;
  p.ammo=[0,0,5];p.hasRifle=true;
  assert.equal(arcCharge(p,0),1);
  g.step({weapon:ARC,firePresses:8,altPresses:1});
  assert.equal(arcCharge(p,g.tick),0);
  assert.equal(g.stats.shots,1);
  assert.equal(p.arcReady,55);
  g.step({weapon:1});
  while(g.tick<54)g.step({weapon:ARC,firePresses:1});
  assert.equal(g.stats.shots,1);
  g.step({fire:true});
  assert.equal(g.stats.shots,2);
  for(let i=0;i<60;i++)g.step({fire:true});
  assert.equal(g.stats.shots,2);
  assert.deepEqual(p.ammo,[0,0,5]);
  assert.equal(arcCharge(p,g.tick),1);
  g.projectiles=Array(MAX_PROJECTILES).fill(null);
  assert.equal(fireWeapon(g,ARC),false);
  assert.equal(arcCharge(p,g.tick),1);
});

function shot(x,targets){
  const g=make();
  g.player.origin=[x,0,25];
  g.enemies=targets.map(([x,y],i)=>({...g.enemies[0],id:i+1,origin:[x,y,25],health:200}));
  assert(fireWeapon(g,ARC));
  updateProjectiles(g);
  assert.equal(g.projectiles.length,1,'bolt travels across ticks');
  for(let i=0;i<24&&g.projectiles.length;i++)updateProjectiles(g);
  assert.equal(g.projectiles.length,0);
  assert.equal(g.events.filter(e=>e.type==='arcImpact').length,1);
  return g.enemies.map(e=>e.health);
}

test('a direct hit forks at most once, to the nearest living target with stable ties',()=>{
  assert.deepEqual(shot(820,[[1000,0],[1000,112],[1000,72],[1000,-72]]),[104,200,162,200]);
  assert.deepEqual(shot(820,[[1000,0],[1220,20]]),[104,200]);
});

test('closed intake gate blocks both the original bolt and a secondary link',()=>{
  assert.deepEqual(shot(1310,[[1610,0]]),[200]);
  assert.deepEqual(shot(1310,[[1480,0],[1610,0]]),[104,200]);
});

test('an in-flight checkpoint, recharge state and slot-3 command replay agree tick for tick',()=>{
  const g=make(),inputs=[{weapon:ARC,firePresses:1,angles:[0,0,0]}];
  assert(!Object.hasOwn(g.snapshot().player,'arcReady'),'preserve old snapshots');
  g.step(inputs[0]);
  const other=Simulation.fromSnapshot(map,nav,decodeState(encodeState(g.snapshot())));
  assert.equal(other.projectiles[0].arc,true);
  for(let i=0;i<80;i++){
    const input={firePresses:i===53?1:0};
    inputs.push(input);g.step(input);other.step(input);
    assert.equal(encodeState(other.snapshot()),encodeState(g.snapshot()));
  }
  const level=levelId(map),file={format:REPLAY_FORMAT,version:REPLAY_VERSION,level,seed:g.seed,
    inputs,ticks:g.tick,truncated:false,digest:g.digest()};
  assert(validateReplay(file,level).ok);
  assert(verifyReplay(map,nav,file).match);
  inputs[0].weapon=3;
  assert(!validateReplay(file,level).ok);
});

test('a FORK-3 kill still awards eight PATCH-9 rounds before the Remover pickup',()=>{
  const g=make();
  g.player.origin=[820,0,25];
  g.player.ammo=[115,0,0];
  g.enemies.length=1;
  Object.assign(g.enemies[0],{origin:[1000,0,25],health:60});
  g.step({weapon:ARC,firePresses:1});
  assert.deepEqual(g.player.ammo,[115,0,0]);
  for(let i=0;i<15&&!g.stats.kills;i++)g.step({});
  assert.equal(g.stats.kills,1);
  assert.deepEqual(g.player.ammo,[123,0,0]);
});
