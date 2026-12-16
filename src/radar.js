// Both displays use the live map and gate state. No separate minimap layout.
export function radar(c,g,target,w,h,margin,expanded,pad){
  const {zones,op,drives,rifle}=g.map;
  const width=expanded?Math.min(1160,w-56):206;
  const scale=width/zones.at(-1).to, height=expanded?Math.min(h-98,Math.max(180,width*.296)):89;
  const ox=expanded?(w-width)/2:w-width-margin-9,oy=expanded?h/2:margin+96;
  const sy=expanded?Math.min(scale,height/1600):.049;
  const pos=([x,y])=>[ox+x*scale,oy-y*sy];
  const mark=(p,r,color)=>{const [x,y]=pos(p);c.fillStyle=color;c.fillRect(x-r,y-r,2*r,2*r);};
  c.save();c.lineWidth=1;c.textAlign='left';c.font='bold 11px monospace';
  c.fillStyle=expanded?'rgba(6,12,20,.97)':'rgba(6,12,20,.85)';
  c.fillRect(ox-10,oy-height/2-30,width+20,height+65);
  c.fillStyle=op.accent;c.fillText(expanded?op.name.toUpperCase()+'   /   SECTOR PLAN':(pad?'VIEW':'TAB')+'  /  SECTOR PLAN',ox,oy-height/2-10);
  for(const [i,z] of zones.entries()){
    const [x,y]=pos([z.from,z.half]),a=(z.to-z.from)*scale,b=z.half*sy*2;
    c.fillStyle='#243341';c.fillRect(x,y,a,b);
    c.strokeStyle='#617083';c.strokeRect(x,y,a,b);
    if(expanded){c.fillStyle='#d2dfeb';c.fillText('0'+(i+1)+'  '+z.name,x+3,oy+height/2+8,a-6);}
  }
  if(expanded){
    for(const b of g.world.brushes){
      if(b.mins[2]>38||b.maxs[2]<15)continue;
      const [x,y]=pos(b.mins),[u,v]=pos(b.maxs);
      c.fillStyle='#637787';c.fillRect(x,y,u-x,v-y);
    }
    for(const s of g.supplies)if(!s.used)mark(s.origin,3,'#83fa99');
    if(!g.player.hasRifle)mark(rifle,4,'#fdc366');
  }
  if(g.map.cargo&&g.stage===3)g.map.cargo.forEach((o,i)=>{if(!(g.shift.collected&(1<<i)))mark(o,expanded?6:3,op.accent);});
  if(g.map.pads&&g.stage===5)for(const o of g.map.pads)mark(o,expanded?6:3,op.accent);
  if(g.shift?.mark)mark(g.shift.mark.origin,expanded?7:3,'#ff4d35');
  for(const gate of g.world.movers)if(gate.solid){
    const [x,y]=pos(gate.origin);c.fillStyle='#ff6348';c.fillRect(x-1.5,y-88*sy,3,176*sy);
  }
  for(const [i,d] of drives.entries())if(!(g.drives&(1<<i)))mark(d,expanded?5:2,'#38e4fa');
  for(const e of g.enemies)if(!e.dead)mark(e.origin,expanded?4:2,'#ff654e');
  const [tx,ty]=pos(target);c.strokeStyle='#ffd04e';c.lineWidth=2;
  c.beginPath();c.arc(tx,ty,expanded?10:5,0,Math.PI*2);c.stroke();
  c.fillStyle='#eff7ff';c.fillText(expanded?'▲ YOU    ○ GOAL    RED / HOSTILES & LOCKS    CYAN / DRIVES    GREEN / SUPPLIES':
    (drives.length?'DRIVES '+g.driveCount+'/3   ':'')+'○ OBJECTIVE',ox,oy+height/2+25,width);
  if(expanded){
    const special=g.map.index?g.driveCount+'/3 DRIVES':g.stats.stuns+'/5 STUNS';
    c.fillStyle=op.accent;
    c.fillText('MEDALS    '+special+'    /    '+g.stats.damageTaken+' DAMAGE  '+(g.stats.damageTaken<75?'(UNDER 75)':'(MISSED)'),ox,oy+height/2+43,width);
  }
  c.translate(...pos(g.player.origin));c.rotate(-g.player.angles[1]*Math.PI/180);
  c.beginPath();c.moveTo(8,0);c.lineTo(-5,-5);c.lineTo(-3,0);c.lineTo(-5,5);c.closePath();c.fill();
  c.restore();
}
