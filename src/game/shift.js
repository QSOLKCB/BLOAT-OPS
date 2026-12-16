// The second campaign uses the same world builder and fixed-tick command set.
// Each manifest owns its encounter deck, sector geometry and extra event rules.
export const SHIFT=[
  {name:'Return to Sender',accent:'#b6f562',rgb:[.59,1,.14],boss:'postmaster',waves:2,
    brief:'Collect a green parcel for each relay. Deliver one at a time, then cancel the automated returns.',
    names:['SORTING OFFICE','LOST PROPERTY','DISPATCH','RECLAIMER','LOADING DOCK'],
    lengths:[780,1510,1860,1750,720],widths:[430,610,700,695,370],doors:[-95,225,-255,190],
    slogan:'PLEASE ALLOW 90 BUSINESS YEARS.',
    cargo:[[300,-450],[1540,445]],relays:[[490,450],[1370,-445]],core:[1280,0],
    deck:['HMAH','HAHMH','MHHAM','HHMAH','HAMHH','HMHMA',null,null,'B','AH'],
    cover:[[[335,185,235,130,95]],[[450,260,120,390,120],[710,-175,300,135,89],[1070,220,220,170,138]],
      [[430,0,310,120,120],[925,245,170,260,182],[925,-245,170,260,182],[1430,0,310,120,120]],
      [[415,300,150,320,120],[415,-300,150,320,120],[840,0,230,215,167],[1260,350,190,100,85],[1260,-290,220,155,75]],[]]},
  {name:'Cold Storage',accent:'#6ba9ff',rgb:[.2,.48,1],boss:'archivist',waves:3,
    brief:'Thaw the archive. During the defence, power all three blue pads in sequence. Each needs three seconds.',
    names:['ICE LOCK','TAPE LIBRARY','COLD AISLE','DEEP FREEZE','THAW LINE'],
    lengths:[850,1610,1540,2020,740],widths:[390,650,630,775,395],doors:[130,-200,270,-170],
    slogan:'YOUR FREE TRIAL IS FROZEN.',
    pads:[[380,-465],[940,480],[1600,-425]],relays:[[430,-430],[1130,415]],core:[1510,125],
    deck:['AHHH','MHMHH','HHAMH','MHMAH','MHHH','HAHMA','MMHHH',null,'B','HHH'],
    cover:[[[440,-165,180,170,188]],[[420,-95,150,540,176],[865,150,150,550,142],[1250,-185,125,485,172]],
      [[320,180,140,300,139],[770,-190,260,185,91],[1140,60,130,270,200]],
      [[430,110,120,460,180],[760,-225,180,155,84],[1190,220,135,325,159],[1350,-255,245,140,120],[1680,445,180,100,190]],[]]},
  {name:'Sunset Clause',accent:'#ff7098',rgb:[1,.12,.34],boss:'liquidator',waves:4,
    brief:'Shut down the exchange. Seize the exit pass beyond the boss and fight back to the street entrance.',
    names:['STREET ENTRANCE','TRADING PIT','ESCROW','CLOSING BELL','PRIVATE VAULT'],
    lengths:[815,1690,1830,2120,850],widths:[450,710,730,790,450],doors:[-165,315,-305,210],
    slogan:'EXIT FEES MAY EXCEED YOUR SALARY.',
    returnTrip:true,relays:[[400,-480],[960,485],[1420,-190]],core:[1590,70],
    deck:['HMHAH','HAHMH','HMAMH','MMHHHA','HMHHH','HMHAM','AHHMH','MHHAM','B','AHH','HMAH'],
    cover:[[[380,190,225,135,113]],[[435,-300,185,260,100],[735,180,275,265,194],[1200,-190,285,260,180],[1320,345,170,160,83]],
      [[480,145,390,120,100],[820,-230,210,310,185],[1260,220,195,280,178],[1490,-470,290,116,125]],
      [[510,320,300,130,80],[470,-240,290,165,127],[910,0,150,480,200],[1360,-390,280,195,95],[1730,420,265,160,190]],
      [[390,230,100,150,150],[390,-230,100,150,150]]]},
];

export const PAD_TICKS=180;
export const carrying=g=>g.shift?.parcel>=0;
export const activePad=g=>g.stage===5&&g.map.pads?.[Math.floor(g.upload/PAD_TICKS)];
export const returning=g=>g.stage===7&&g.shift?.pass;

export function shiftGoal(g){
  if(g.stage===3&&g.map.cargo&&!g.relays.every(Boolean))
    return (carrying(g)?'DELIVER PARCEL':'PICK UP PARCEL')+'  '+(g.relays.filter(Boolean).length+1)+' / 2';
  if(activePad(g))return 'POWER PAD '+(1+Math.floor(g.upload/PAD_TICKS))+' / 3   '+Math.floor(g.upload%PAD_TICKS*100/PAD_TICKS)+'%';
  if(g.stage===7&&g.map.op.returnTrip)return returning(g)?'RETURN TO STREET ENTRANCE':'TAKE THE VAULT PASS';
}

export function shiftTarget(g){
  if(g.stage===3&&g.map.cargo&&!carrying(g)&&!g.relays.every(Boolean))
    return g.map.cargo.find((_,i)=>!(g.shift.collected&(1<<i)));
  if(returning(g))return g.map.spawn;
  return activePad(g);
}

// Every step, including warnings and expiry, is reconstructed from recorded inputs.
export function updateShift(g){
  const {map,player:p,shift:s}=g;
  const near=(o,r)=>Math.hypot(p.origin[0]-o[0],p.origin[1]-o[1])<r&&g.world.lineClear(g.eye(p),o);
  const cue=text=>g.emit('objective',{text});
  if(map.cargo&&g.stage===3&&!carrying(g)){
    const i=map.cargo.findIndex((o,i)=>!(s.collected&(1<<i))&&near(o,58));
    if(i>=0){s.parcel=i;s.collected|=1<<i;cue('PARCEL SIGNED FOR / DELIVER TO ANY UNUSED RELAY');}
  }
  const pad=activePad(g);
  if(pad&&near(pad,105)){
    g.upload++;
    if(g.upload%PAD_TICKS===0){
      p.health=Math.min(p.maxHealth,p.health+25);
      cue(activePad(g)?'PAD ONLINE / MOVE TO THE NEXT BLUE RING':'ARCHIVE RESTORED / RECOVERY PATCH APPLIED');
    }
  }
  if(map.op.returnTrip&&g.stage===7&&!s.pass&&near(map.extract,85)){
    s.pass=true;
    g.spawnEncounter(10);
    cue('VAULT PASS GRANTED / GET BACK TO THE STREET');
  }
  // The boss marks a patch of floor. The marker stays where it was cast.
  const boss=g.stage===6&&g.enemies.find(e=>e.kind===map.op.boss&&!e.dead);
  if(!boss||boss.stunUntil>g.tick){s.mark=null;return;}
  if(s.mark&&g.tick>=s.mark.until){
    const o=s.mark.origin;
    s.mark=null;
    g.emit('explosion',{origin:o});
    if(near(o,112))g.damage(p,14,'overhead');
  }
  if(!s.mark&&g.tick>=s.next&&g.world.lineClear(g.eye(boss),g.eye(p))){
    s.mark={origin:[p.origin[0],p.origin[1],25],until:g.tick+99};
    s.next=g.tick+(boss.phase2?186:270);
    g.emit('warning',{origin:s.mark.origin});
  }
}
