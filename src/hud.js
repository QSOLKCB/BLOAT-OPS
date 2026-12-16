import {v3} from './engine/math.js';
import {WEAPONS,ARC,arcCharge} from './game/weapons.js';
import {ENEMIES} from './game/enemies.js';
import {goal,OBJECTIVES,objectiveTarget,interactTarget} from './game/objectives.js';
import {activePad,PAD_TICKS,carrying} from './game/shift.js';
import {waypoint} from './operator.js';
import {radar} from './radar.js';
const PAPER='#e9e4db';
export class HUD {
  constructor(app,canvas){this.app=app;this.canvas=canvas;this.ctx=canvas.getContext('2d');}
  draw(){
    const a=this.app,g=a.sim,c=this.ctx,w=innerWidth,h=innerHeight;
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
    c.clearRect(0,0,w,h);if(!g||a.screen==='menu')return;
    const {zones:ZONES,rifle:RIFLE_PICKUP}=g.map,AMBER=g.map.op.accent;
    const shade=c.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,'#04071280');shade.addColorStop(.22,'#04071200');
    shade.addColorStop(.64,'#04071200');shade.addColorStop(1,'#040712cc');
    c.fillStyle=shade;c.fillRect(0,0,w,h);
    const p=g.player,t=g.tick/60,margin=w<800?18:35;
    const text=(s,x,y,size=11,color=PAPER,align='left')=>{c.font=`bold ${size}px "Courier New",monospace`;c.fillStyle=color;c.textAlign=align;c.shadowColor='#000';c.shadowBlur=3;c.fillText(s,x,y);c.shadowBlur=0;};
    const panel=(x,y,ww,hh)=>{c.fillStyle='rgba(12,15,16,.84)';c.fillRect(x,y,ww,hh);c.fillStyle=AMBER;c.fillRect(x,y,3,hh);};
    const zone=ZONES.find(z=>p.origin[0]>=z.from&&p.origin[0]<z.to)||ZONES[0];
    panel(margin,margin,Math.min(410,w-2*margin),70);
    text('MISSION 00'+(g.map.index+1)+' / '+zone.name,margin+17,margin+21,9,AMBER);
    text(goal(g),margin+17,margin+43,w<800?11:13);
    const boss=g.enemies.find(e=>ENEMIES[e.kind].boss&&!e.dead);
    if(boss){const bw=Math.min(520,w-2*margin),bx=(w-bw)/2,by=margin+106;text(ENEMIES[boss.kind].name+(boss.phase2?'  /  ESCALATED':''),w/2,by-8,11,boss.phase2?'#f0a38a':AMBER,'center');c.fillStyle='rgba(12,15,16,.84)';c.fillRect(bx,by,bw,7);c.fillStyle=boss.phase2?'#e2603d':AMBER;c.fillRect(bx,by,bw*boss.health/boss.maxHealth,7);c.fillStyle=PAPER;c.fillRect(bx+bw/2-1,by-2,2,11);}
    if(a.watch){const n=a.watch.replay.inputs.length;text('▶ REPLAY  '+Math.min(g.tick,n)+' / '+n+'  /  ESC OR START TO STOP',w/2,margin+83,11,AMBER,'center');}
    text(String(Math.min(OBJECTIVES.length,g.stage+1)).padStart(2,'0')+' / '+String(OBJECTIVES.length).padStart(2,'0')+'   •   '+g.alive+' HOSTILES',margin+17,margin+59,9,'#a9aca5');
    // Direction indicator is driven by the actual objective location.
    const target=objectiveTarget(g),next=waypoint(g.map,p.origin,target),d=v3.sub(next,p.origin);let bearing=Math.atan2(d[1],d[0])*180/Math.PI-p.angles[1];bearing=((bearing+540)%360)-180;
    const dir=Math.abs(bearing)<20?'▲':bearing>0?'◀':'▶';
    if(w>865){
      c.fillStyle='rgba(6,12,20,.85)';c.fillRect(w-margin-225,margin,226,22);
      text(dir+(next===target?'  OBJECTIVE  ':'  DOORWAY  ')+Math.round(v3.len(d)/40)+'m',w-margin-10,margin+15,11,PAPER,'right');
    }else text(dir+'  '+Math.round(v3.len(d)/40)+'m',w-margin-8,margin+59,11,AMBER,'right');
    const expanded=a.keys.has('Tab')||a.padState?.held?.map;
    if(w>865&&!expanded)radar(c,g,target,w,h,margin,false,a.padUsed);
    if(!expanded&&next!==target){
      const xy=a.project(v3.add(next,[0,0,115]));
      if(xy&&xy[1]>margin+85&&xy[1]<h-148)text('⌄',xy[0],xy[1],28,AMBER,'center');
    }else if(!expanded&&g.stage!==0&&g.stage!==2&&g.stage!==6){
      const xy=a.project(v3.add(target,[0,0,52]));
      if(xy&&xy[1]>margin+85&&xy[1]<h-148){
        const [x,y]=xy;text('◇',x,y,22,'#ffdc70','center');
        if(v3.len(d)>105)text(Math.round(v3.len(d)/40)+' m',x,y-22,11,PAPER,'center');
      }
    }
    // Crosshair + confirmed hit marker.
    const cx=w/2,cy=h/2;
    // Incoming arcs are anchored to the impact direction, even as you turn.
    for(const hit of a.fx.hazards){
      if(hit.until<=t)continue;
      const dir=p.angles[1]*Math.PI/180-hit.bearing-Math.PI/2;
      c.save();c.globalAlpha=Math.min(1,(hit.until-t)*2);
      c.strokeStyle='#ff6440';c.lineWidth=5;c.beginPath();
      c.arc(cx,cy,64,dir-.33,dir+.33);c.stroke();
      c.translate(cx,cy);c.rotate(dir);c.fillStyle='#ffdfb6';
      c.beginPath();c.moveTo(51,0);c.lineTo(59,-6);c.lineTo(59,6);c.fill();c.restore();
    }
    c.save();c.strokeStyle='#101820';c.lineWidth=3;c.strokeRect(cx-1.5,cy-1.5,3,3);
    c.fillStyle=a.settings.contrast?'#79ff35':PAPER;c.fillRect(cx-1.5,cy-1.5,3,3);
    c.shadowColor='#030608';c.shadowBlur=4;c.strokeStyle=c.fillStyle;c.lineWidth=a.settings.contrast?3:1.5;
    const arc=p.weapon===ARC,charge=arcCharge(p,g.tick),energy=a.settings.contrast?'#79ff35':'#d8adff';
    if(arc){
      c.strokeStyle=energy;
      if(charge<1){
        c.beginPath();c.arc(cx,cy,18,-Math.PI/2,Math.PI*(2*charge-.5));c.stroke();
      }
      c.translate(cx,cy);c.rotate(Math.PI/4);c.translate(-cx,-cy);
    }
    const spread=a.settings.reduced?1:p.aiming?.76:1+Math.max(0,1-(g.tick-p.lastFire)/10)*.48;
    c.translate(cx,cy);c.scale(spread,spread);c.beginPath();for(const [x,y,dx,dy]of [[-10,0,-4,0],[4,0,10,0],[0,-10,0,-4],[0,4,0,10]]){c.moveTo(x,y);c.lineTo(dx,dy);}c.stroke();c.restore();
    const kill=a.fx.killUntil>t;
    if(kill||a.hitUntil>t){c.save();c.lineWidth=kill?3:2;c.strokeStyle=kill?'#ff633b':AMBER;c.beginPath();for(const s of [-1,1])for(const q of [-1,1]){c.moveTo(cx+s*13,cy+q*13);c.lineTo(cx+s*19,cy+q*19);}c.stroke();c.restore();}
    if(a.fx.chain>1&&a.fx.chainUntil>t){
      text('×'+a.fx.chain+'  PROCESS CHAIN',cx,cy+49,12,AMBER,'center');
      c.fillStyle=AMBER;c.fillRect(cx-50,cy+56,100*(a.fx.chainUntil-t)/3,2);
    }
    const bottom=h-100;panel(margin,bottom,165,66);text('OPERATOR INTEGRITY',margin+15,bottom+17,9,'#aaa99e');text(String(Math.ceil(p.health)).padStart(3,'0'),margin+14,bottom+50,32,p.health<35?'#ef705b':PAPER);text('/ 125',margin+94,bottom+47,11,'#aaa99e');
    panel(w-margin-220,bottom,220,66);
    const wx=w-margin-203;
    const label=WEAPONS[p.weapon].short+(p.weapon===1?(p.rifleAuto?' / AUTO':' / SEMI'):'');
    text(label,wx,bottom+18,10,arc?energy:AMBER);
    const rounds=arc?0:p.ammo[p.weapon];
    const meter=arc?charge:rounds/(p.weapon?180:120);
    if(arc){
      text(charge===1?'READY':Math.floor(charge*100)+'%',wx,bottom+49,25,energy);
      text(charge===1?'ARC LINK':'CHARGING',wx+105,bottom+46,11,PAPER);
    }else{
      text(String(rounds).padStart(3,'0'),wx,bottom+50,30);
      text(p.weapon?'40mm: '+p.ammo[2]:'ROUNDS / 01',wx+76,bottom+47,10,'#aaa99e');
      if(!rounds)text(a.padUsed?'EMPTY / Y TO SWITCH':'EMPTY / 3 CROSSBOW',wx+92,bottom-8,11,'#ff7856','center');
    }
    for(let j=0;j<20;j++){
      c.fillStyle=j<Math.ceil(p.health*20/p.maxHealth)?p.health<35?'#ff6845':AMBER:'#34414c';
      c.fillRect(margin+15+j*6.8,bottom+56,5.8,4);
      c.fillStyle=j<Math.ceil(meter*20)?arc?energy:AMBER:'#34414c';
      c.fillRect(wx+j*9.5,bottom+56,8,4);
    }
    const bw=Math.min(310,w-465),bx=w/2-bw/2,by=h-83;
    if(bw>100){panel(bx-8,by-35,bw+16,76);const cooldown=Math.max(0,(p.abilityReady-g.tick)/60);text(p.unlocked?'SHITPOSTER MODE':'SHITPOSTER / FIRMWARE REQUIRED',w/2,by-10,10,AMBER,'center');c.fillStyle='#222726';c.fillRect(bx,by,bw,7);c.fillStyle=AMBER;c.fillRect(bx,by,bw*p.charge/100,7);text(!p.unlocked?'RECOVER THE FIRMWARE':cooldown>0?'COOLDOWN '+cooldown.toFixed(1)+'s':p.charge>=100?'['+(a.padUsed?'LB':a.settings.abilityKey.slice(3))+'] READY TO DISRUPT':Math.floor(p.charge)+' / 100 CHARGE',w/2,by+27,10,PAPER,'center');}
    text(a.padUsed?'STICKS MOVE / AIM  /  RT FIRE  /  RB 40mm  /  Y WEAPON  /  X INTERACT  /  LB SHITPOSTER':'WASD MOVE  /  LMB FIRE  /  RMB 40mm / 3 CROSSBOW  /  E INTERACT',margin,h-15,w<800?8:9,'#c3bfb1');text(Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'  |  '+g.stats.kills+' REMOVED',w-margin,h-15,10,AMBER,'right');
    const interact=interactTarget(g);
    if(interact&&g.world.lineClear(g.eye(p),interact.origin)){const key='['+(a.padUsed?'X':'E')+']';
      const action=interact.kind==='core'?'SHUT DOWN BLOAT CORE':g.map.cargo?'DELIVER PARCEL':'ISOLATE RELAY';
      const hint=a.settings.tap&&g.interactTicks?action+'  /  '+key+' CANCEL':(a.settings.tap?'TAP ':'HOLD ')+key+' TO '+action;
      text(hint,cx,cy+75,12,AMBER,'center');c.fillStyle='#121818';c.fillRect(cx-90,cy+86,180,5);c.fillStyle=AMBER;c.fillRect(cx-90,cy+86,180*g.interactTicks/120,5);}
    else if(g.shift?.mark){
      const m=g.shift.mark,inside=Math.hypot(p.origin[0]-m.origin[0],p.origin[1]-m.origin[1])<112;
      const message=inside?'LEAVE THE RED ZONE':'CLEAR OF IMPACT';
      c.fillStyle='#140e17e6';c.fillRect(cx-113,cy+62,226,28);
      text(message+'  /  '+((m.until-g.tick)/60).toFixed(1)+'s',cx,cy+80,12,inside?'#ff836d':'#9aeab4','center');
    }
    else if(activePad(g)){
      const o=activePad(g);
      const near=Math.hypot(p.origin[0]-o[0],p.origin[1]-o[1])<105&&g.world.lineClear(g.eye(p),o);
      text(near?'HOLD POSITION':'ENTER THE BLUE RING',cx,cy+78,12,AMBER,'center');
      c.fillStyle='#111e25';c.fillRect(cx-90,cy+86,180,6);c.fillStyle=AMBER;
      c.fillRect(cx-90,cy+86,180*(g.upload%PAD_TICKS)/PAD_TICKS,6);
    }
    else if(g.stage===3&&g.map.cargo&&!g.relays.every(Boolean)){
      text(carrying(g)?'CARRYING PARCEL / FIND AN UNUSED RELAY':'WALK OVER A GREEN PARCEL',cx,cy+76,12,AMBER,'center');
    }
    else if(g.stage===5&&g.map.index===1&&g.upload<360){
      const inRange=Math.hypot(p.origin[0]-g.map.core[0],p.origin[1]-g.map.core[1])<=242;
      const hint=!inRange?'ENTER THE BLUE RING':!g.world.lineClear(g.eye(p),g.map.core)?'GET THE CORE IN SIGHT':'UPLOADING';
      text(hint+'  /  '+((360-g.upload)/60).toFixed(1)+'s',cx,cy+80,12,AMBER,'center');
      c.fillStyle='#111e25';c.fillRect(cx-90,cy+87,180,5);c.fillStyle=AMBER;c.fillRect(cx-90,cy+87,g.upload/2,5);
    }
    else if(arc&&g.tick<360&&!(a.toast?.until>t))text('ARC LINKS TWO TARGETS  /  AUTO-RECHARGE',cx,h-145,12,energy,'center');
    else if(g.tick<360&&!p.hasRifle&&!(a.toast?.until>t))text(g.map.index?'COLLECT THE REMOVER IN THE ENTRY BAY':'MOVE THROUGH THE BAY. ONE PRESS PER SHOT.',cx,h-145,12,PAPER,'center');
    if(a.toast&&a.toast.until>t){const str=a.toast.text;c.fillStyle='rgba(10,13,14,.85)';const tw=Math.min(w-40,str.length*7+38);c.fillRect(cx-tw/2,h-190,tw,35);text(str,cx,h-168,w<900?9:11,AMBER,'center');}
    if(!p.hasRifle&&(g.map.index||g.stage>=1)&&g.world.lineClear(a.eye,RIFLE_PICKUP)){
      const xy=a.project(RIFLE_PICKUP);
      if(xy&&xy[1]>margin+70&&xy[1]<h-175){
        const x=Math.max(106,Math.min(w-106,xy[0])),y=xy[1]+23;
        c.fillStyle='#04101de0';c.fillRect(x-102,y-14,204,21);
        text('DEPENDENCY REMOVER / PICK UP',x,y,11,AMBER,'center');
      }
    }
    // Labels are projected above real actors and occluded by world geometry.
    const labels=[];
    const enemies=g.enemies.filter(e=>!e.dead&&v3.dist(p.origin,e.origin)<=800)
      .sort((a,b)=>Number(!!b.windup)-Number(!!a.windup)||v3.dist2(a.origin,p.origin)-v3.dist2(b.origin,p.origin));
    for(const e of enemies){
      const def=ENEMIES[e.kind],xy=a.project(v3.add(e.origin,[0,0,46*(def.scale||1)]));
      if(!xy||!g.world.lineClear(a.eye,g.eye(e)))continue;
      const [x,y]=xy;
      if(y<margin+88||y>h-119||labels.some(l=>Math.abs(l[0]-x)<143&&Math.abs(l[1]-y)<28))continue;
      labels.push(xy);
      const stunned=g.tick<e.stunUntil;
      const label=stunned?'STUN  '+((e.stunUntil-g.tick)/60).toFixed(1)+'s':e.windup?'▲  INCOMING':def.name;
      const color=stunned?AMBER:e.windup?'#ff7355':e.kind==='auditor'?'#7fffc6':'#eef8ff';
      const size=Math.max(label.length*6+12,78);
      c.fillStyle='#06101ec9';c.fillRect(x-size/2,y-12,size,23);
      text(label,x,y,9,color,'center');
      c.fillStyle='#4e3333';c.fillRect(x-29,y+5,58,3);
      c.fillStyle=stunned?AMBER:'#f86952';c.fillRect(x-29,y+5,58*e.health/e.maxHealth,3);
      if(e.windup){
        c.fillStyle='#ffc46e';c.fillRect(x-29,y+9,58*(1-(e.windup-g.tick)/def.windup),2);
      }
    }
    for(const l of a.fx.labels){const xy=a.project(v3.add(l.origin,[0,0,62+(2-l.life)*20]));if(xy)text(l.text,xy[0],xy[1],11,AMBER,'center');}
    if(p.health<35&&!expanded){
      const med=g.supplies.filter(s=>!s.used&&g.world.lineClear(a.eye,s.origin)).sort((a,b)=>v3.dist2(a.origin,p.origin)-v3.dist2(b.origin,p.origin))[0];
      text(med?'PATCH AVAILABLE  '+Math.round(v3.dist(p.origin,med.origin)/40)+'m':'LOW INTEGRITY / CHECK MAP',margin,bottom-10,11,'#ff8769');
      const xy=med&&a.project(med.origin);
      if(xy)text('+',xy[0],xy[1]-22,24,'#86ffaa','center');
    }
    if(a.damageUntil>t){c.strokeStyle=`rgba(187,44,28,${a.settings.reduced?.25:.6})`;c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);}
    if(a.fx.pulse>0&&!a.settings.reduced){c.strokeStyle=`rgba(237,163,68,${a.fx.pulse*.55})`;c.lineWidth=3;const r=(1-a.fx.pulse)*Math.hypot(w,h);c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.stroke();}
    if(g.tick<p.abilityUntil)text('SHITPOSTER ACTIVE / '+((p.abilityUntil-g.tick)/60).toFixed(1)+'s',cx,boss?margin+140:145,12,AMBER,'center');
    if(expanded)radar(c,g,target,w,h,margin,true,a.padUsed);
    if(a.settings.debug){panel(margin,125,300,64);text(`${a.fps.toFixed(0)} FPS / ${a.frameMs.toFixed(1)} ms frame`,margin+12,145,11);text(`SIM ${a.simMs.toFixed(2)}ms / ${g.tick} TICKS / ${g.alive} AI`,margin+12,163,10);text(`${g.projectiles.length} PROJECTILES / ${a.fx.points.length} PARTICLES`,margin+12,178,10);}
  }
}
