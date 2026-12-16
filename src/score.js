// Two phase-aligned 32-step loops per scene, synthesized locally. Both play
// on the audio clock so a slow render frame never queues a burst of notes.
export const SCORE_RATE=44100;
const patterns=[
  [0,0,12,0,3,0,7,3,0,0,12,0,10,7,3,-2],
  [0,7,12,15,14,7,10,5,0,3,7,10,12,3,7,5],
  [0,0,3,0,6,0,3,0,0,0,3,7,6,0,10,7],
  [0,12,7,3,0,10,5,2,0,12,7,3,-2,10,5,2],
  [0,3,7,12,7,3,0,10,0,3,7,12,15,12,10,7],
  [12,0,7,3,10,5,7,2,12,0,7,3,10,5,2,-2],
  [0,0,10,12,0,3,6,7,0,12,10,7,6,3,0,-2],
];
export function sequence(index,rate){
  const n=Math.round(rate*15/[108,100,132,116,124,96,140][index]);
  const base=new Float32Array(32*n),rush=new Float32Array(base.length);
  let seed=24;
  for(let k=0;k<32;k++){
    const f=[55,49,46.25,61.74,51.91,43.65,58.27][index]*2**((patterns[index][k%16]+(k>23?-5:0))/12);
    for(let i=0;i<n;i++){
      const j=k*n+i,t=i/rate,q=i/n,p=2*Math.PI*t*f;
      const env=Math.min(1,t*150)*(1-q)**2;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      const kick=Math.sin(2*Math.PI*(48*t+1.6*(1-Math.exp(-33*t))))*(1-q)**3;
      base[j]=env*(.46*Math.sin(p)+.14*Math.sin(2*p))*(k%2?.24:1)+(k%8===0?.45*kick:0);
      rush[j]=env*(.17*Math.sin(4*p+.82*Math.sin(8*p))+.09*noise)+
        (k%4===0?.49*kick:0)+(k%8===4?.3*noise*(1-q)**4:0);
    }
  }
  return [base,rush];
}

export class Score {
  start(ctx,master,index,pcm){
    this.stop();
    if(!ctx)return;
    if(this.index!==index||this.ctx!==ctx){
      this.index=index;this.ctx=ctx;
      this.buffers=pcm.map(samples=>{
        const buffer=ctx.createBuffer(1,samples.length,SCORE_RATE);
        buffer.copyToChannel(samples,0);
        return buffer;
      });
    }
    this.voices=this.buffers.map((buffer,i)=>{
      const src=ctx.createBufferSource(),gain=ctx.createGain();
      src.buffer=buffer;
      gain.gain.value=i?0:.16;
      src.loop=true;src.connect(gain);gain.connect(master);
      return {src,gain};
    });
    const at=ctx.currentTime+.025;
    for(const v of this.voices)v.src.start(at);
  }
  mix(g){
    if(!this.voices)return;
    const level=g.stage===6?.25:g.stage===5?.19:g.enemies.some(e=>e.awake&&!e.dead)?.12:0;
    if(level===this.level)return;
    this.level=level;
    const bus=this.voices[1].gain;
    bus.gain.setTargetAtTime(level,bus.context.currentTime,.22);
  }
  stop(){
    for(const v of this.voices||[]){v.src.stop();v.src.disconnect();v.gain.disconnect();}
    this.voices=null;this.level=0;
  }
}
