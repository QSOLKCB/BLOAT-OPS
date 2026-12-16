// Decorative machinery stays overhead, on solid cover or on the floor.
// The data in game/shift.js is the authority for all interactive locations.
import {boxBrush} from './engine/world.js';
import {Random} from './game/random.js';
import {activePad,carrying} from './game/shift.js';

function exchange(r,op){
  const c=document.createElement('canvas');c.width=1024;c.height=256;
  const pen=c.getContext('2d'),random=new Random(73);
  pen.fillStyle='#090c1b';pen.fillRect(0,0,1024,256);
  pen.font='bold 32px monospace';pen.fillStyle=op.accent;
  pen.fillText('BLOAT   ▼ 91.7%     RENT   ▲ 403%     JOBS   ▼ 100%',18,46,988);
  pen.fillRect(0,64,1024,4);
  for(let x=8;x<1020;x+=16){
    const y=93+Math.sin(x*.017)*16+x*.1+random.next()*26;
    pen.fillStyle=random.next()<.72?op.accent:'#51edcd';
    pen.fillRect(x,y,12,25);pen.fillRect(x+5,y-11,2,47);
  }
  return r.textureFromImage(c);
}

export function buildDistrict(r,map,tex,block,quad,screens){
  if(!map.op.deck)return;
  const model=parts=>r.buildBrushModel(parts.map(([a,b,name])=>boxBrush(a,b,name)),tex);
  const rng=new Random(112);
  const parcel=model([
    [[-18,-15,-13],[18,15,13],'alloy'],[[-3,-16,-14],[3,16,14],'trim'],
    [[-19,-16,-3],[19,16,3],'trim'],[[-20,-11,5],[-18,-5,10],'whiteStrip']
  ]);
  const ticker=map.op.returnTrip&&exchange(r,map.op);
  for(const [i,z] of map.zones.entries()){
    const {from:a,to:b,half:w,height:h}=z;
    for(const side of [-1,1]){
      if(map.cargo){
        const y=side*119;
        block((a+b)/2,y,h-64,b-a-62,44,6,'black');
        block((a+b)/2,y,h-68,b-a-62,5,3,'trim');
        for(let x=a+50;x<b-35;x+=115)block(x,y,h-39,7,16,46,'alloy');
        for(let x=a+73;x<b-32;x+=52)block(x,side*(w-72),.54,32,17,.3,'trim');
      }
      if(map.pads){
        // Stepped ice formations hang above the traversable space.
        for(let x=a+40;x<b-54;x+=44){
          const n=28+rng.next()*78;
          for(let k=0;k<3;k++)block(x,side*(w-52),h-n*(k+.5)/3,42-10*k,62-k*17,n/3,k===2?'whiteStrip':k?'trim':'alloy');
        }
      }
      if(ticker){
        const y=side*(w-19),lo=side<0?1:0;
        for(let x=a+50;x+330<b;x+=358){
          const left=x+lo*330,right=x+(1-lo)*330;
          screens.push(quad(r,ticker,[[left,y,148],[right,y,148],[right,y,230],[left,y,230]]));
        }
        for(let j=0;j<3;j++)block((a+b)/2,side*(w-42-j*12),1,b-a-50,4,.2,j===0?'whiteStrip':'trim');
      }
    }
    for(const [dx,y,bw,bd,bh] of map.op.cover[i]){
      if(map.cargo){
        for(let k=-1;k<=1;k++)block(a+dx+k*bw*.31,y,bh/2,8,bd+2,bh+1,'trim');
      }else if(map.pads){
        for(let k=5;k<bh-26;k+=20)block(a+dx,y,k,bw+1,bd+1,3,'whiteStrip');
      }else{
        for(const dir of [-1,1])block(a+dx+dir*(bw/2-6),y,bh/2,4,bd+2,bh+1,'trim');
      }
    }
  }
  const danger=document.createElement('canvas');danger.width=danger.height=256;
  const c=danger.getContext('2d');
  c.translate(128,128);c.beginPath();c.arc(0,0,125,0,Math.PI*2);
  c.fillStyle='#ff240638';c.fill();c.lineWidth=5;c.strokeStyle='#ff4838';c.stroke();c.clip();
  for(let x=-260;x<200;x+=28){c.beginPath();c.moveTo(x,-128);c.lineTo(x+115,128);c.strokeStyle='#ff88485c';c.stroke();}
  return {parcel,danger:r.textureFromImage(danger)};
}

export function drawDistrict(r,map,art,g,time,decals,glow){
  if(!art.district)return;
  const {parcel,danger}=art.district;
  const disc=(p,size,tex,color,additive=true)=>decals.push({origin:[p[0],p[1],1.6],size,tex,color,additive});
  if(map.cargo){
    for(const z of map.zones){
      if(z.from>r.eye[0]+1800||z.to<r.eye[0]-1800)continue;
      const length=z.to-z.from-128;
      for(const side of [-1,1])for(let k=0;k<4;k++){
        const u=(k/4+time*76/length)%1;
        const o=[z.from+64+length*(side>0?u:1-u),side*119,z.height-84];
        if(r.sphereVisible(o,29))r.drawBrushModel(parcel,o,[1,1,1]);
      }
    }
    if(g?.stage===3)map.cargo.forEach((point,i)=>{
      if(g.shift.collected&(1<<i))return;
      const o=[point[0],point[1],point[2]+Math.sin(time*2)*5];
      r.drawBrushModel(parcel,o,[1.4,1.55,1.2],[0,time*40,0]);
      disc(point,116,art.halo,[1,1,1,carrying(g)?.25:1]);glow(o,115,map.op.rgb,.53);
    });
  }
  if(map.pads&&g?.stage===5){
    for(const o of map.pads){
      const on=activePad(g)===o;
      disc(o,246,art.halo,[1,1,1,on?1:.18]);
      if(on)glow(o,217,map.op.rgb,.68);
    }
  }
  const mark=g?.shift?.mark;
  if(mark){
    disc(mark.origin,229,danger,[1,1,1,1],false);
    glow(mark.origin,150,[1,.08,.02],.5);
  }
}
