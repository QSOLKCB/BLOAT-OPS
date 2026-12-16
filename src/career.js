import {OPERATIONS} from './game/operations.js';
import {validateReplay} from './game/replay.js';
import {Simulation} from './game/simulation.js';

export const SAVE='bloat-ops.suspend.1', CAREER='bloat-ops.career.1';
export const timer=ticks=>Math.floor(ticks/3600)+':'+String(Math.floor(ticks/60)%60).padStart(2,'0');
export function records(data){
  return OPERATIONS.map((_,i)=>{
    const row=data?.[i];
    if(!Number.isSafeInteger(row?.best)||row.best<=0)return null;
    return {best:row.best,marks:Number.isInteger(row.marks)?(row.marks&7)|1:1};
  });
}
export function settle(rows,g){
  if(g.status!=='victory')return;
  const i=g.map.index,prev=rows[i];
  const special=i?g.driveCount===3:g.stats.stuns>=5;
  const earned=1|(special?2:0)|(g.stats.damageTaken<75?4:0);
  rows[i]={best:Math.min(prev?.best??Infinity,g.tick),marks:(prev?.marks||0)|earned};
  return earned;
}
// Never deserialize arbitrary local data directly as an actor or world.
// Restore from bounded input history and require an exact digest.
export function recover(map,nav,level,save){
  if(!validateReplay(save,level).ok)return null;
  const g=new Simulation(map,nav,save.seed);
  for(const input of save.inputs){
    if(g.status!=='playing')return null;
    g.step(input);
  }
  return g.status==='playing'&&g.digest()===save.digest?g:null;
}
