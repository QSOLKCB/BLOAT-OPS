// One module works both as a task entry point (including a packed data URL)
// and as the local fallback. No simulation or WebGL state crosses the boundary.
import {buildLevel} from './game/level.js';
import {bakeLightmaps,visibleFaces} from './engine/lightmap.js';
import {sequence,SCORE_RATE} from './score.js';

export async function prepare(map,progress){
  const bake=await bakeLightmaps(map.world,visibleFaces(map.world),map,progress);
  // Exclude cycles from faces back to all the brushes in the world.
  bake.faces=bake.faces.map(({f,s,t,lmuv})=>({
    f:{n:f.n,verts:f.verts,tex:f.tex,plane:{texScale:f.plane.texScale},
      brush:{contents:f.brush.contents,opts:{texScale:f.brush.opts.texScale}}},
    s,t,lmuv
  }));
  return {bake,pcm:sequence(map.index,SCORE_RATE)};
}

if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=async({data:{id,index}})=>{
    try{
      const result=await prepare(buildLevel(index),progress=>self.postMessage({id,progress}));
      self.postMessage({id,result},[result.bake.atlas.buffer,...result.pcm.map(layer=>layer.buffer)]);
    }catch(e){self.postMessage({id,error:String(e)});}
  };
}

// Operation selection is serialized by the shell. Maintain at most one
// outstanding job, release an idle worker and ignore late replies.
export class Preparation {
  constructor(){this.id=0;this.mode='idle';}
  release(){
    clearTimeout(this.idle);
    this.worker?.terminate();this.worker=null;
  }
  async run(map,progress){
    if(this.busy)throw Error('Preparation in progress');
    this.busy=true;
    const id=++this.id;
    clearTimeout(this.idle);
    try{
      if(!this.local){
        try{
          const worker=this.worker??=new Worker(globalThis.BLOAT_PREPARE||import.meta.url,{type:'module',name:'bloat-stage'});
          const result=await new Promise((resolve,reject)=>{
            this.timeout=setTimeout(()=>reject(Error('Preparation timeout')),45000);
            worker.onerror=e=>{e.preventDefault();reject(Error(e.message));};
            worker.onmessageerror=()=>reject(Error('Unreadable result'));
            worker.onmessage=({data})=>{
              if(data.id!==id||worker!==this.worker)return;
              if(data.error)reject(Error(data.error));
              else if(data.result)resolve(data.result);
              else progress(data.progress);
            };
            worker.postMessage({id,index:map.index});
          });
          worker.onmessage=worker.onerror=worker.onmessageerror=null;
          this.mode='worker';
          this.idle=setTimeout(()=>this.release(),30000);
          return result;
        }catch(e){
          this.release();this.local=true;this.reason=String(e);
        }finally{clearTimeout(this.timeout);}
      }
      this.mode='local';
      return await prepare(map,progress);
    }finally{this.busy=false;}
  }
}
