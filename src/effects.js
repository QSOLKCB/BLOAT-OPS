// Slots retain their position and velocity arrays. No per-particle allocation
// on bursts, expiry or uploads. Expired entries leave the active prefix.
import {Random} from './game/random.js';
const LIMIT=600;
function compact(items,dt){
  let n=0;
  for(const item of items)if((item.life-=dt)>0)items[n++]=item;
  items.length=n;
}
export class Effects {
  constructor(){
    this.random=new Random(7);this.points=[];this.lines=[];this.labels=[];
    this.pool=Array.from({length:LIMIT},()=>({p:[0,0,0],v:[0,0,0]}));
    this.data=new Float32Array(LIMIT*8);this.lineData=new Float32Array(128*14);
    this.pulse=0;this.hazards=[];this.killUntil=0;this.chain=0;this.chainUntil=0;
  }
  burst(p,color,n=16){
    for(let i=0;i<n&&this.pool.length;i++){
      const slot=this.pool.pop();
      for(let j=0;j<3;j++)slot.p[j]=p[j];
      slot.v[0]=(this.random.next()-.5)*140;
      slot.v[1]=(this.random.next()-.5)*140;
      slot.v[2]=this.random.next()*160;
      slot.life=.25+this.random.next()*.4;
      slot.color=color;
      this.points.push(slot);
    }
  }
  update(dt){
    this.pulse=Math.max(0,this.pulse-dt);
    let n=0;
    for(const p of this.points){
      p.life-=dt;
      if(p.life<=0){this.pool.push(p);continue;}
      for(let j=0;j<3;j++)p.p[j]+=p.v[j]*dt;
      p.v[2]-=150*dt;
      this.points[n++]=p;
    }
    this.points.length=n;
    compact(this.lines,dt);compact(this.labels,dt);
  }
  draw(r){
    let i=0;
    for(const p of this.points){
      this.data.set(p.p,i);this.data.set(p.color,i+3);
      this.data[i+6]=Math.min(1,p.life*3);this.data[i+7]=2.2;i+=8;
    }
    r.drawParticles(this.data,this.points.length);
    i=0;
    for(const l of this.lines){
      if(i>=this.lineData.length)break;
      this.lineData.set(l.a,i);this.lineData.set(l.color,i+3);this.lineData[i+6]=1;
      this.lineData.set(l.b,i+7);this.lineData.set(l.color,i+10);this.lineData[i+13]=1;i+=14;
    }
    r.drawLines(this.lineData,i/7);
  }
}
