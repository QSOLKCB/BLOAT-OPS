// Accessibility options produce ordinary tick commands. Replays therefore
// don't need to store settings, keyboard state or a controller latch.
import {PAD_TICKS} from './game/shift.js';
import {interactTarget} from './game/objectives.js';

export function interactCommand(g,controls,held,tap){
  const edge=controls.press||(held&&!controls.held);
  controls.held=held;
  controls.press=false;
  if(!tap){controls.id=null;return held;}
  const target=interactTarget(g);
  const id=target&&g.world.lineClear(g.eye(g.player),target.origin)?target.kind+target.index:null;
  if(controls.id!==id)controls.id=null;
  if(edge)controls.id=controls.id?null:id;
  return !!controls.id;
}

// A direct bearing to a distant target can point straight into a wall.
// Route the compass through each offset portal, including backtracking.
export function waypoint(map,origin,target){
  const sector=x=>map.zones.findIndex(z=>x<z.to);
  const from=sector(origin[0]),to=sector(target[0]);
  if(from===to||from<0||to<0)return target;
  const gate=from<to?from+1:from;
  const x=map.zones[gate].from,y=map.op.doors?.[gate-1]??0;
  if(Math.abs(origin[0]-x)<42&&Math.abs(origin[1]-y)<60)return target;
  return [x,y,25];
}

export function checkpointKey(g){
  return [g.stage,g.wave,g.relays.filter(Boolean).length,g.shift?.collected,g.shift?.pass,
    g.map.pads?Math.floor(g.upload/PAD_TICKS):0].join('/');
}
