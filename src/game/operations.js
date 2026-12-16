import {SHIFT} from './shift.js';
// Authoring coordinates within each sector are [distance from entry, lateral offset].
// The portal offsets, cover, encounter locations and routes are specific to each site.
export const OPERATIONS = [
  {name:'The Dependency Factory',accent:'#ffaf45',rgb:[1,.53,.17],boss:'architect',waves:3,
    brief:'Recover the firmware. Isolate two relays and take the factory offline.'},
  {name:'Cloud Eviction',accent:'#52e4f7',rgb:[.09,.78,1],boss:'custodian',waves:2,
    brief:'Drain the cooling stacks. Stay inside the blue core ring for six seconds during the defence.',
    names:['DOCK 09','COOLING STACKS','MIRROR ARRAY','RESERVOIR','FERRY LOCK'],
    lengths:[720,1300,1400,1600,720], widths:[340,580,580,680,360],doors:[0,260,-250,120],
    slogan:'YOUR DATA IS SOMEWHERE.',
    relays:[[380,-420],[1110,395]],core:[1170,120],
    cover:[[[340,190,180,100,92]],[[370,0,120,350,234],[760,-300,170,150,140],[870,235,110,220,205]],
      [[340,40,160,300,160],[705,270,130,245,170],[825,-230,160,160,80],[1160,-70,125,195,200]],
      [[380,100,150,255,128],[790,-265,160,180,210],[820,350,140,155,75],[1370,-315,110,210,86]],[]]},
  {name:'Release Train',accent:'#ff704d',rgb:[1,.22,.08],boss:'conductor',waves:3,
    brief:'Cross the freight yard. Trip three switches in sequence to derail the quarterly release.',
    names:['PLATFORM ZERO','FREIGHT YARD','SWITCH HOUSE','BLAST FURNACE','LAST SERVICE'],
    lengths:[770,1520,1780,1780,780],widths:[350,530,640,720,380],doors:[110,-240,285,-180],
    slogan:'SHIP FIRST. TEST NEVER.',
    relays:[[410,460],[1330,-445],[1510,405]],core:[1330,-120],
    cover:[[[350,-170,300,110,77]],[[530,215,550,120,124],[860,-160,520,120,104],[1190,240,150,110,68]],
      [[390,0,125,465,145],[840,340,345,120,115],[885,-310,335,90,76],[1290,70,120,360,180]],
      [[490,-115,420,130,144],[950,215,470,135,116],[1460,375,130,175,145],[1130,-430,380,110,68]],[]]},
  {name:'Golden Parachute',accent:'#d89cff',rgb:[.75,.29,1],boss:'chair',waves:4,
    brief:'Recover two audit drives to disable the boardroom core. Survive four waves and revoke the CEO’s access.',
    names:['SKY LOBBY','HEDGE FUND','AUDIT VAULT','BOARDROOM','HELIPAD'],
    lengths:[850,1540,1700,2010,840],widths:[440,650,670,780,420],doors:[-140,320,-320,160],
    slogan:'WE VALUE YOUR EXIT.',
    relays:[[390,-485],[1330,460]],core:[1540,0],
    cover:[[[420,150,160,170,160]],[[440,240,175,190,205],[780,-60,290,320,162],[1110,-340,140,190,102],[1210,285,155,125,89]],
      [[465,210,180,238,240],[750,-235,176,220,210],[1100,215,176,216,210],[1310,-180,142,140,85],[855,10,90,90,54]],
      [[435,200,170,180,145],[490,-380,157,156,170],[925,0,215,305,228],[1220,-365,135,192,125],[1250,398,140,160,95],[1710,430,120,110,155]],[]]},
  ...SHIFT,
];
export function site(index){
  const op=OPERATIONS[index];
  let end=0;
  const zones=op.names.map((name,i)=>({name,from:end,to:end+=op.lengths[i],half:op.widths[i],height:[280,320,340,385,280][i]}));
  const at=(room,x,y,z=25)=>[zones[room].from+x,y,z];
  const relay=op.relays.map(([x,y])=>at(2,x,y,48)), core=at(3,...op.core,55);
  const pickups=[at(0,600,240),at(1,180,-380),at(1,op.lengths[1]-130,385),at(2,190,380),
    at(2,op.lengths[2]-120,-405),at(3,165,-430),at(3,185,440),at(3,op.lengths[3]-140,-495),at(4,310,205)];
  const drives=[at(1,200,420,40),at(2,op.lengths[2]-165,125,40),at(3,670,-550,40)];
  const rooms=[1,1,2,3,3,3,3,3,3,3];
  const roster=[
    ['HHM','HAHM','MHHAH'],['AHMH','AHMHH','AMHHM'],['HMHA','HMAHM','AHMMHH'],
    ['MHHA','HAMMH','MHHAHM'],['HAHH','HHAM','AMHHH'],['HMHM','MAHM','HAMHM'],
    ['MHHA','HHAMH','AHMHM'],['HAMM','MAHM','MMHHAH'],['B','B','B'],['HH','AH','AHM']
  ];
  const kinds={H:'harvester',M:'manager',A:'auditor',B:op.boss};
  const deck=op.deck||roster.map(row=>row[index-1]);
  const encounters=deck.map((line,i)=>{
    if(!line)return [];
    const room=i===10?2:rooms[i],l=op.lengths[room], w=op.widths[room]-90;
    const positions=[[170,-245],[l-190,180],[l-220,-155],[170,275],[l*.56,w],[l*.44,-w]];
    return [...line].map((kind,j)=>{
      const [x,y]=kind==='B'?[215,0]:positions[(j+i*2)%positions.length];
      return [kinds[kind],zones[room].from+Math.round(x),y];
    });
  });
  const cargo=op.cargo?.map(([x,y])=>at(2,x,y,30));
  const pads=op.pads?.map(([x,y])=>at(3,x,y));
  return {index,op,zones,cargo,pads,spawn:[170,0,25],rifle:at(0,450,0),power:at(1,op.lengths[1]-225,-40,40),
    relay,core,extract:at(4,op.lengths[4]-145,0),pickups,drives,encounters,bossIndex:8};
}
