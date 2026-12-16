// Geometry in the YZ plane. The radial profile is shared by every fan in a
// facility. All moving parts sit against the solid shoulders of a portal.
function machine(r,tex,index,moving){
  const parts=new Map();
  function band(material,inner,outer,x0,x1,start=0,end=2*Math.PI,twist=0,n=64){
    if(!parts.has(material))parts.set(material,{verts:[],idx:[]});
    const {verts,idx}=parts.get(material);
    const base=verts.length/10;
    for(let i=0;i<=n;i++){
      const a=start+(end-start)*i/n;
      for(const [x,radius,b] of [[x0,inner,a],[x1,outer,a+twist]]){
        const y=radius*Math.cos(b),z=radius*Math.sin(b);
        verts.push(x,y,z,y/100,z/100,0,0,-1,Math.cos(b)*.55,Math.sin(b)*.8);
      }
      if(i<n){
        const k=base+2*i;
        idx.push(k,k+1,k+2,k+2,k+1,k+3,k,k+2,k+1,k+2,k+3,k+1);
      }
    }
  }
  if(!moving){
    band('black',0,84,0,0);
    band('alloy',61,70,0,-6);
    band('trim',70,72,-6,-6);
    band('steel',72,82,-6,-4);
    band('black',82,84,-4,0);
    for(let j=0;j<40;j++){
      const a=j*Math.PI/20;
      band(j%5?'black':'whiteStrip',75,79,-6,-6,a,a+.067,0,2);
      if(j%5)band('trim',40,60,-.6,-.6,a,a+.105,.1,3);
    }
  }else{
    const blades=[8,12,6,4,9,14,5][index];
    for(let j=0;j<blades;j++){
      const a=j*2*Math.PI/blades;
      band('alloy',12,60,-6,-2,a,a+4/blades,.44,8);
      band('steel',14,58,-6.3,-2.3,a,a+1/blades,.44,4);
      band('trim',53,57,-3.3,-3,a+.39,a+.39+3.9/blades,.02,6);
    }
    band('black',0,21,-10,-5);
    band('whiteStrip',16,18,-9,-9);
    band('trim',0,11,-11,-10);
    band('black',0,6,-12,-12);
  }
  return {groups:[...parts].map(([name,mesh])=>({...r.makeGroupVAO(mesh),tex:tex(name)}))};
}

export function buildPlant(r,map,tex,block){
  const frame=machine(r,tex,map.index,false),rotor=machine(r,tex,map.index,true),fans=[];
  for(let i=1;i<map.zones.length;i++){
    const z=map.zones[i],door=map.op.doors?.[i-1]??0;
    const x=z.from-12.3;
    for(const side of [-1,1]){
      const room=map.zones[i-1].half-door*side;
      if(room<282)continue;
      const y=door+side*202;
      fans.push([x,y,94]);
      for(const d of [-1,1]){
        block(x-1,y+d*85,84,3,6,168,'black');
        block(x-2.7,y+d*85,86,1,2,112,'trim');
      }
      // Keep the lamps outside the central 308-unit sector sign.
      const rail=y+side*18;
      block(x-1,rail,193,3,120,22,'black');
      for(let k=0;k<10;k++)block(x-3,rail-54+12*k,193,1,8,10,k%3?'alloy':'trim');
    }
  }
  return {frame,rotor,fans};
}

export function drawPlant(r,art,time,glow,rgb){
  for(const pt of art.plant.fans){
    const dx=pt[0]-r.eye[0];
    if(dx<-15||dx>2100||!r.sphereVisible(pt,153))continue;
    r.drawBrushModel(art.plant.frame,pt,[1,1,1]);
    r.drawBrushModel(art.plant.rotor,pt,[1,1,1],[0,0,time*(pt[1]>0?54:-42)]);
    glow([pt[0]-15,pt[1],pt[2]],193,rgb,.22);
  }
}
