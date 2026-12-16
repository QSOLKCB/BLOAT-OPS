// Local canvas materials and retained, purely decorative architecture.
// Art is attached to ceilings, solid surfaces and terminal footprints.
import {boxBrush} from './engine/world.js';
import {buildDistrict} from './district.js';
import {buildPlant} from './plant.js';
import {Random} from './game/random.js';

function canvas(w,h) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d');
}
function sheet(r,type,op){
  const c=canvas(512,512),rng=new Random(616),a=op.accent;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const floor=type==='floor',server=type==='server',roof=type==='ceiling';
  rect(0,0,512,512,'#10161c');
  const w=roof?128:floor?256:512,h=server?64:256;
  for(let x=0;x<512;x+=w)for(let y=0;y<512;y+=h){
    const grad=c.createLinearGradient(x,y,x+w*.25,y+h);
    grad.addColorStop(0,server?'#566779':floor?'#818a90':roof?'#454f55':'#8493a2');
    grad.addColorStop(1,server?'#243344':floor?'#515960':roof?'#232732':'#394453');
    rect(x+2,y+2,w-4,h-4,grad);rect(x+3,y+3,w-6,2,'#a2aab4');
    if(server){
      for(let j=0;j<30;j++)rect(20+10*j,y+14,5,36,'#13202a');
      for(let j=0;j<9;j++)rect(340+16*j,y+28,9,7,rng.next()<.35?a:'#1a272c');
    }else if(roof){
      for(let i=0;i<8;i++)rect(x+18,y+28+i*26,92,17,'#121922');
    }else{
      for(let i=0;i<4;i++){
        const u=x+(i%2?w-18:18),v=y+(i<2?16:h-16);
        rect(u-4,v-4,8,8,'#212932');rect(u-2,v-3,4,4,'#a5a5a1');
      }
      if(!floor){
        rect(42,y+28,428,176,'#273444');rect(46,y+32,420,168,grad);
        for(let j=0;j<14;j++)rect(66+10*j,y+116,5,62,'#1b252d');
        rect(356,y+50,80,34,'#1e2c36');rect(363,y+54,4,25,a);
        c.fillStyle='#c6d1d8';c.font='bold 17px monospace';c.fillText(type==='wall'?'OPS  //':'BX-70',375,y+72);
        rect(0,y+215,512,21,'#242932');rect(0,y+218,512,4,a);
      }else{
        rect(x+80,y+13,96,10,'#242932');rect(x+86,y+16,84,6,'#78828b');
        for(let i=0;i<5;i++)rect(x+196+i*6,y+216,3,15,'#303944');
      }
    }
  }
  const pixels=c.getImageData(0,0,512,512);
  for(let i=0;i<pixels.data.length;i+=4){
    const n=(rng.next()-.5)*13;
    for(let j=0;j<3;j++)pixels.data[i+j]+=n;
  }
  c.putImageData(pixels,0,0);
  const tex=r.textureFromImage(c.canvas);tex.w=tex.h=floor?164:230;
  return tex;
}
function display(r,op){
  const c=canvas(1024,512),rand=new Random(219);
  const sky=c.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#0c172b');sky.addColorStop(1,op.accent);
  c.fillStyle=sky;c.fillRect(0,0,1024,512);
  for(let k=0;k<3;k++)for(let x=-30;x<1024;){
    const w=45+Math.floor(rand.next()*118),y=25+k*95+Math.floor(rand.next()*260);
    c.fillStyle=['#384354','#1d293d','#0c1825'][k];c.fillRect(x,y,w,512);
    c.fillRect(x+w*.44,y-33,3,33);
    for(let j=x+6;j<x+w-8;j+=11)for(let i=y+10;i<510;i+=16){
      c.fillStyle=rand.next()<.5?'#ffffff27':rand.next()<.25?'#fcde93':op.accent;
      c.fillRect(j,i,6,8);
    }
    x+=w+5;
  }
  for(let x=0;x<1024;x+=256){c.fillStyle='#131920';c.fillRect(x,0,10,512);}
  return r.textureFromImage(c.canvas);
}
function plaque(r,zone,i,op){
  const c=canvas(1024,192);
  c.fillStyle='#101924';c.fillRect(0,0,1024,192);c.fillStyle=op.accent;c.fillRect(4,4,180,184);
  c.fillRect(206,157,790,5);c.font='bold 72px sans-serif';c.fillText(zone.name,211,126,774);
  c.font='bold 26px monospace';c.fillStyle='#bacfd7';c.fillText(op.name.toUpperCase()+'   /   ACCESS CONTROL',214,49);
  c.fillStyle='#0f1418';c.font='bold 113px monospace';c.fillText('0'+(i+1),21,134);
  return r.textureFromImage(c.canvas);
}
function quad(r,tex,points){
  const verts=[];
  points.forEach(([x,y,z],i)=>verts.push(x,y,z,+(i===1||i===2),+(i<2),0,0,0,0,0));
  return {...r.makeGroupVAO({verts,idx:[0,1,2,0,2,3]}),tex};
}
export function industrial(r,map,assets){
  const {op,zones,index}=map;
  const textures=new Map(),glows=[],boxes=[],screens=[];
  const solid=(name,color)=>textures.set(name,r.makeTexture(new Uint8Array([...color.map(x=>Math.round(x*255)),255]),1,1,false));
  for(const name of ['floor','wall','ceiling','steel','server'])textures.set(name,sheet(r,name,op));
  solid('trim',op.rgb);solid('whiteStrip',[.78,.91,1]);solid('black',[.065,.092,.12]);solid('alloy',[.28,.36,.44]);
  const tex=n=>textures.get(n)||assets.tex(n);
  const block=(x,y,z,w,d,h,t)=>boxes.push(boxBrush([x-w/2,y-d/2,z-h/2],[x+w/2,y+d/2,z+h/2],t));
  const plant=buildPlant(r,map,tex,block);
  textures.set('concrete',tex('wall'));
  // Front and rear access panels are part of the moving gate.
  const lock=canvas(512,448);
  lock.fillStyle='#162331';lock.fillRect(0,0,512,448);
  for(const x of [0,268]){
    lock.fillStyle='#405266';lock.fillRect(x,0,244,448);
    lock.fillStyle='#263545';lock.fillRect(x+11,12,222,424);
    for(let k=0;k<9;k++){
      lock.fillStyle='#101a29';lock.fillRect(x+16,26+48*k,212,23);
      lock.fillStyle='#596c7b';lock.fillRect(x+16,26+48*k,212,3);
    }
  }
  lock.fillStyle='#ff6535';
  for(let i=0;i<13;i++)for(const y of [47,365]){
    lock.beginPath();lock.moveTo(i*40,y);lock.lineTo(i*40+20,y);
    lock.lineTo(i*40+38,y+33);lock.lineTo(i*40+18,y+33);lock.fill();
  }
  lock.fillRect(77,159,358,130);lock.fillStyle='#0e141c';lock.fillRect(81,163,350,122);
  lock.fillStyle='#ff794f';lock.font='bold 66px monospace';lock.fillText('LOCKED',136,236);
  lock.font='bold 16px monospace';lock.fillText('COMPLETE CURRENT OBJECTIVE',130,268);
  const gateTex=r.textureFromImage(lock.canvas);
  const gates=map.gates.map(g=>{
    const model=r.buildBrushModel(g.brushes,tex);
    for(const s of [-1,1]){
      const x=s*10.1,y=s*87;
      model.groups.push(quad(r,gateTex,[[x,-y,2],[x,y,2],[x,y,158],[x,-y,158]]));
    }
    return model;
  });
  const city=display(r,op);
  const tubes={verts:[],idx:[],tex:tex('alloy')};
  function tube(a,b,y,z,radius){
    for(let i=0;i<12;i++){
      const p=i*Math.PI/6,q=(i+1)*Math.PI/6,j=tubes.verts.length/10;
      for(const [x,t] of [[a,p],[a,q],[b,q],[b,p]])tubes.verts.push(x,y+radius*Math.cos(t),z+radius*Math.sin(t),0,0,0,0,0,Math.cos(t),Math.sin(t));
      tubes.idx.push(j,j+1,j+2,j,j+2,j+3);
    }
  }
  // Surface-mounted details identify each operation even with the HUD off.
  const terminal=canvas(256,256);
  terminal.fillStyle='#07131c';terminal.fillRect(0,0,256,256);
  terminal.fillStyle=op.accent;terminal.font='bold 32px monospace';
  terminal.fillText('QSOL / OS',12,39);terminal.fillRect(12,53,232,3);
  terminal.font='bold 18px monospace';
  for(let j=0;j<7;j++){
    terminal.fillText('0'+j+' >',12,84+21*j);
    terminal.fillRect(76,74+21*j,30+(j*53)%135,9);
  }
  terminal.fillText('NO UPDATE FOUND',12,239);
  const monitor=r.textureFromImage(terminal.canvas);
  if(!index)for(const x of [300,470]){
    const y=-246.5;
    screens.push(quad(r,monitor,[[x+65,y,58],[x+20,y,58],[x+20,y,100],[x+65,y,100]]));
  }
  for(const [i,z] of zones.entries()){
    const {from:a,to:b,half:w,height:h}=z;
    const door=op.doors?.[i-1]||0;
    if(i){
      const x=a-15;
      for(const s of [-1,1]){
        block(x,door+s*98,82,6,18,164,'black');
        block(x-4,door+s*93,79,2,6,156,'trim');
        block(a+14,door+s*94,78,3,8,156,'trim');
        glows.push([x-7,door+s*95,142]);
      }
      block(x-1,door,161,5,208,5,'whiteStrip');
      screens.push(quad(r,plaque(r,z,i,op),[[x,door+154,170],[x,door-154,170],[x,door-154,228],[x,door+154,228]]));
    }
    for(const s of [-1,1]){
      const y=s*Math.min(190,w*.51);
      tube(a+18,b-18,y,h-40,16);tube(a+18,b-18,y+s*31,h-36,9);
      block((a+b)/2,s*(w-1),22,b-a-28,3,4,'trim');
      block((a+b)/2,s*(w-1),31,b-a-28,3,9,'black');
      for(let x=a+130;x<b-55;x+=260){
        block(x,y,h-32,21,82,64,'black');block(x,y,h-65,18,75,3,'trim');
        block(x,s*(w-17),86,8,3,124,'trim');
        block(x,s*82,h-24,158,16,14,'black');
        block(x,s*82,h-32,149,10,4,'whiteStrip');
        glows.push([x,s*82,h-40]);
        if((index===3||i===0||i===4)&&x+241<b){
          const off=s*(w-2),base=index===0?112:65;
          const l=s===1?x+15:x+243,rr=s===1?x+243:x+15;
          screens.push(quad(r,city,[[l,off,base],[rr,off,base],[rr,off,base+114],[l,off,base+114]]));
        }
      }
    }
    for(let x=a+75;x<b-42;x+=80)for(const s of [-1,1]){
      block(x,s*(w-70),.6,53,3,.35,'trim');
    }
    if(i<4)for(const s of [-1,1]){
      const dy=op.doors?.[i]||0;
      for(let k=0;k<4;k++)block(b-30-k*21,dy+s*74,.82,11,15,.25,'whiteStrip');
    }
    if(index===2&&i!==2){
      for(const y of [-w*.5,w*.5]){
        block((a+b)/2,y,.23,b-a-50,132,.4,'black');
        for(let x=a+50;x<b-40;x+=46)block(x,y,.53,12,128,.4,'alloy');
        for(const s of [-1,1]){
          block((a+b)/2,y+s*46,.91,b-a-48,10,.4,'steel');
          block((a+b)/2,y+s*46,1.17,b-a-48,2,.12,'trim');
        }
      }
    }
    if(index===1){
      for(const s of [-1,1]){
        block((a+b)/2,s*(w-29),.47,b-a-45,36,.55,'black');
        block((a+b)/2,s*(w-29),.86,b-a-45,24,.2,'trim');
        for(let x=a+48;x<b-40;x+=26)block(x,s*(w-29),1.1,5,34,.2,'alloy');
      }
    }
    if(index===3){
      for(const s of [-1,1])for(let j=0;j<3;j++){
        block((a+b)/2,s*(w-128+j*7),.48,b-a-44,2,.42,j===1?'whiteStrip':'trim');
      }
    }
    if(i===3){
      const [x,y]=map.core,front=x+(index?48:36);
      for(let j=0;j<8;j++)block(front,y,68+j*19,3,130,j%3?5:9,'trim');
      for(const s of [-1,1])block(front-1,y+s*71,118,5,6,222,'whiteStrip');
      for(const dz of [66,130,188])glows.push([front-7,y,dz]);
    }
    for(const [dx,y,bw,bd,bh] of op.cover?.[i]||[]){
      block(a+dx,y,bh-10,bw+1,bd+1,4,'trim');
      block(a+dx,y,bh-22,bw+1,bd+1,13,'black');
    }
  }
  if(index===1){
    const [x,y]=map.core;
    for(let i=0;i<96;i++){
      const theta=i*Math.PI/48;
      block(x+242*Math.cos(theta),y+242*Math.sin(theta),.9,11,11,.3,'trim');
    }
  }
  const district=buildDistrict(r,map,tex,block,quad,screens);
  const scenery=r.buildBrushModel(boxes,tex);
  scenery.groups.push({...r.makeGroupVAO(tubes),tex:tubes.tex},...screens);
  const c=canvas(96,96),fade=c.createRadialGradient(48,48,0,48,48,47);
  fade.addColorStop(0,'#ffffffff');fade.addColorStop(.23,'#ffffff73');fade.addColorStop(1,'#ffffff00');
  c.fillStyle=fade;c.fillRect(0,0,96,96);
  const glow=r.textureFromImage(c.canvas);
  const dial=canvas(512,512);
  dial.translate(256,256);
  for(let j=0;j<3;j++){
    dial.strokeStyle=j===2?'#ffffff':op.accent;
    dial.lineWidth=[6,2,4][j];dial.setLineDash([[40,12],[4,6],[85,340]][j]);
    dial.beginPath();dial.arc(0,0,[218,242,193][j],0,Math.PI*2);dial.stroke();
  }
  dial.fillStyle=op.accent;
  for(let j=0;j<4;j++){
    dial.rotate(Math.PI/2);dial.fillRect(-4,-250,8,53);
  }
  const halo=r.textureFromImage(dial.canvas);
  return {tex,plant,scenery,glows,glow,halo,gates,district};
}
