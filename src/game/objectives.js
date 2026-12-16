import {activePad,carrying,returning,shiftGoal,shiftTarget,updateShift} from './shift.js';
import { v3 } from '../engine/math.js';
import { ENEMIES } from './enemies.js';
export const OBJECTIVES = [
  'CLEAR TELEMETRY INTAKE', 'RECOVER SHITPOSTER FIRMWARE',
  'BREAK THE CORPORATE AMBUSH', 'ISOLATE BOTH MIDDLEWARE RELAYS',
  'DISABLE THE BLOAT CORE', 'SURVIVE THE RESTRUCTURING', 'TERMINATE THE SOLUTIONS ARCHITECT', 'REACH EXTRACTION',
];
export const BOSS_ENCOUNTER=7, BOSS_ADDS=8;
export function goal(g){
  const custom=shiftGoal(g);if(custom)return custom;
  if(g.stage===0)return 'CLEAR '+g.map.zones[1].name;
  if(g.stage===3){
    if(g.relays.every(Boolean))return 'CLEAR RELAY SECURITY';
    if(g.map.index===2)return 'TRIP SWITCH '+(1+g.relays.indexOf(false))+' OF 3';
    return 'ISOLATE RELAYS  '+g.relays.filter(Boolean).length+' / '+g.relays.length;
  }
  if(g.stage===4 && g.alive)return 'CLEAR CORE SECURITY';
  if(g.stage===4 && g.map.index===3 && g.driveCount<2)return 'RECOVER TWO AUDIT DRIVES';
  if(g.stage===5 && g.map.index===1 && g.upload<360)return 'HOLD CORE RING  '+Math.floor(g.upload/3.6)+'%';
  if(g.stage===5&&!g.alive&&g.wave<g.map.op.waves)return 'NEXT WAVE  '+(g.wave+1)+' / '+g.map.op.waves;
  if(g.stage===5)return 'SURVIVE WAVE  '+Math.max(1,g.wave)+' / '+g.map.op.waves;
  if(g.stage===6)return g.enemies.some(e=>!e.dead&&ENEMIES[e.kind].boss)?'DEFEAT '+ENEMIES[g.map.op.boss].name:'CLEAR THE ESCORT';
  return OBJECTIVES[g.stage];
}
export function objectiveTarget(g) {
  const custom=shiftTarget(g);if(custom)return custom;
  const {core:CORE,extract:EXTRACT,power:POWERUP}=g.map;
  const enemy=g.enemies.find(e=>!e.dead)?.origin;
  if(g.stage===0||(g.stage===4&&enemy)||(g.stage===3&&g.relays.every(Boolean)))return enemy||CORE;
  if(g.stage===4&&g.map.index===3&&g.driveCount<2){
    const p=g.player.origin;
    return g.map.drives.filter((_,i)=>!(g.drives&(1<<i))).sort((a,b)=>v3.dist2(a,p)-v3.dist2(b,p))[0];
  }
  if(g.stage===5&&g.map.index===1&&g.upload<360)return CORE;

  if(g.stage===1) return POWERUP;
  if(g.stage===2||g.stage===5||g.stage===6) return g.enemies.find(e=>!e.dead)?.origin||CORE;
  if(g.stage===3) return g.map.relay[g.relays.indexOf(false)];
  return g.stage===4?CORE:EXTRACT;
}
export function interactTarget(g) {
  const {relay:RELAYS,core:CORE}=g.map;
  if(g.map.cargo&&!carrying(g)&&g.stage===3)return null;
  if(g.stage===3) {for(let i=0;i<RELAYS.length;i++) if(!g.relays[i]&&(g.map.index!==2||i===g.relays.indexOf(false))&&v3.dist(g.player.origin,RELAYS[i])<90) return {kind:'relay',index:i,origin:RELAYS[i]};}
  if(g.stage===4 && g.alive===0 && (g.map.index!==3||g.driveCount>=2) && v3.dist(g.player.origin,CORE)<100) return {kind:'core',index:0,origin:CORE};
  return null;
}
export function updateObjectives(g,input) {
  const p=g.player,{power:POWERUP,extract:EXTRACT,core:CORE,op,bossIndex}=g.map;
  if(g.stage===0 && g.alive===0) {g.stage=1;g.emit('objective',{text:'RECOVER THE FIRMWARE / AMBER BEACON'});}
  if(g.stage===1 && v3.dist(p.origin,POWERUP)<65) {
    p.unlocked=true;p.charge=100;g.stage=2;g.spawnEncounter(1);
    g.emit('unlock',{text:'FIRMWARE INSTALLED. PRESS YOUR ABILITY KEY TO STUN THE AMBUSH.'});
  }
  if(g.stage===2 && g.alive===0) {g.stage=3;g.spawnEncounter(2);g.emit('objective',{text:g.map.cargo?'PICK UP THE GREEN PARCELS / ONE PER RELAY':'ISOLATE THE MARKED RELAYS'});}
  if(g.shift)updateShift(g);
  if(g.status!=='playing')return;
  const target=interactTarget(g);
  if(input.interact && target && g.world.lineClear(g.eye(p),target.origin)) {
    const id=target.kind+target.index;
    if(g.interactId!==id) {g.interactId=id;g.interactTicks=0;}
    g.interactTicks++;
    if(g.interactTicks>=120) {
      g.interactTicks=0;g.interactId='';
      if(target.kind==='relay') {if(g.map.cargo)g.shift.parcel=-1;g.relays[target.index]=true;p.charge=Math.min(100,p.charge+35);g.emit('objective',{text:'RELAY ISOLATED. MANAGEMENT HAS BEEN NOTIFIED.'});}
      else {g.stage=5;g.wave=0;g.waveAt=g.tick+120;g.emit('core',{text:'CORE OFFLINE. SURVIVE '+op.waves+' RESTRUCTURING WAVES.'});}
    }
  } else {g.interactTicks=0;g.interactId='';}
  if(g.stage===3 && g.relays.every(Boolean) && g.alive===0) {g.stage=4;g.spawnEncounter(3);g.emit('objective',{text:'CLEAR CORE SECURITY. REACH THE CONTROL DESK.'});}
  if(g.stage===5&&g.map.index===1&&g.upload<360&&Math.hypot(p.origin[0]-CORE[0],p.origin[1]-CORE[1])<=242&&g.world.lineClear(g.eye(p),CORE))g.upload++;
  if(g.stage===5 && g.alive===0 && g.tick>=g.waveAt) {
    if(g.wave<op.waves) {g.spawnEncounter(4+g.wave);g.wave++;g.waveAt=g.tick+240;g.emit('objective',{text:'RESTRUCTURING WAVE '+g.wave+' / '+op.waves});}
    else if(!activePad(g)&&(g.map.index!==1||g.upload>=360)){g.stage=6;g.spawnEncounter(bossIndex);g.emit('boss',{text:ENEMIES[op.boss].name+' HAS JOINED THE CALL.'});}
  }
  if(g.stage===6) {
    // Each boss escalates exactly once and calls the local escort.
    const boss=g.enemies.find(e=>e.kind===op.boss);
    if(boss&&!boss.dead&&!boss.phase2&&boss.health<=boss.maxHealth/2){boss.phase2=true;g.spawnEncounter(bossIndex+1);g.emit('phase',{text:'RE-ORG IN PROGRESS. '+ENEMIES[op.boss].name+' IS ESCALATING.'});}
    if(g.alive===0){g.stage=7;g.emit('objective',{text:op.returnTrip?'LIQUIDATION COMPLETE / COLLECT YOUR VAULT PASS':'ARCHITECTURE REVIEW FAILED. REACH EXTRACTION.'});}
  }
  if(g.stage===7 && (op.returnTrip?returning(g)&&v3.dist(p.origin,g.map.spawn)<95:v3.dist(p.origin,EXTRACT)<95)) {g.status='victory';g.emit('victory',{text:'YOUR DEPENDENCIES HAVE BEEN TERMINATED.'});}
}
