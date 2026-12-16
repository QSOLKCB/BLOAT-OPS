// BLOAT-OPS browser shell. Engine adapters stay separate from deterministic gameplay.
import {Renderer} from './engine/renderer.js';
import {v3,m4,vecToAngles,angleVectors,clamp} from './engine/math.js';
import {boxBrush} from './engine/world.js';
import {NavMesh} from './engine/nav.js';
import {INBOX,FILES,restoreInbox,fileDrives,countFiles,displayInbox} from './inbox.js';
import {Preparation} from './prepare.js';
import {LM_SIZE} from './engine/lightmap.js';
import {fetchBuf} from './engine/formats.js';
import {Assets} from './assets.js';
import {interactCommand,checkpointKey} from './operator.js';
import {Score} from './score.js';
import {Sound} from './sound.js';
import {Effects} from './effects.js';
import {Arsenal} from './arsenal.js';
import {HUD} from './hud.js';
import {buildLevel} from './game/level.js';
import {OPERATIONS} from './game/operations.js';
import {drawDistrict} from './district.js';
import {drawPlant} from './plant.js';
import {createFinish} from './finish.js';
import {industrial} from './industrial.js';
import {records,settle,timer,CAREER,SAVE,recover} from './career.js';
import {Simulation,FixedClock,encodeState,decodeState} from './game/simulation.js';
import {levelId,validateReplay,verifyReplay,REPLAY_FORMAT,REPLAY_VERSION} from './game/replay.js';
import {goal} from './game/objectives.js';
import {ARC,WEAPONS,cycleSlot} from './game/weapons.js';
import {ENEMIES} from './game/enemies.js';
import {FpsGamepad,PadNav,standardPads,lookRate} from './gamepad.js';
const $=id=>document.getElementById(id);
const DEFAULTS={sensitivity:4,resolution:100,fov:90,volume:.6,abilityKey:'KeyF',reduced:false,shake:true,debug:false,padSensitivity:4,padInvert:false,invert:false,contrast:false,bloom:true,run:false,tap:false,music:true};
function readSettings(){let s={};try{s=JSON.parse(localStorage.getItem('bloat-ops.settings.v1')||'{}')||{};}catch{}const out={...DEFAULTS};for(const [k,lo,hi]of [['resolution',60,100],['sensitivity',1,10],['fov',75,115],['volume',0,1],['padSensitivity',1,10]])if(Number.isFinite(s[k]))out[k]=clamp(s[k],lo,hi);for(const k of ['reduced','shake','debug','padInvert','invert','contrast','bloom','run','tap','music'])if(typeof s[k]==='boolean')out[k]=s[k];if(['KeyF','KeyG','KeyV','KeyT'].includes(s.abilityKey))out.abilityKey=s.abilityKey;return out;}
export class App {
  constructor(){this.pad=new FpsGamepad();this.padNav=new PadNav();this.padState=null;this.padUsed=false;this.navContext='';this.settings=readSettings();this.screen='menu';this.sim=null;this.ready=false;this.clock=new FixedClock();this.keys=new Set();this.buttons=new Set();this.angles=[0,0,0];this.weapon=-1;this.fps=60;this.frameMs=0;this.simMs=0;this.last=0;this.hitUntil=0;this.damageUntil=0;this.recording=[];this.recordingLimit=36000;this.recordingTruncated=false;this.frames=0;this.renderMs=0;this.tickSamples=[];this.frameSamples=[];}
  async init(){
    this.bindUI();this.renderer=new Renderer($('game'));this.audio=new Sound();this.score=new Score();this.fx=new Effects();this.hud=new HUD(this,$('hud'));
    this.finish=createFinish(this.renderer.gl);
    this.scenes=new Map();this.preparation=new Preparation();
    $('replay-open').disabled=true;
    this.records=records();this.suspended=null;
    try{
      this.records=records(JSON.parse(localStorage.getItem(CAREER)));
      this.suspended=JSON.parse(localStorage.getItem(SAVE));
    }catch{}
    let stored=0;
    try{stored=JSON.parse(localStorage.getItem(INBOX));}catch{}
    this.files=restoreInbox(stored,this.records);
    this.operations=OPERATIONS.map((op,i)=>{
      const b=document.createElement('button');b.type='button';b.className='operation';b.disabled=true;
      if(i===4){
        const label=document.createElement('div');label.className='chapter';
        label.textContent='II   /   ZERO DAY SHIFT';
        $('operations').append(label);
      }
      b.onclick=()=>this.selectOperation(i);
      $('operations').append(b);return b;
    });
    this.assets=new Assets(this.renderer);await this.assets.load(f=>this.loading('VERIFYING LOCAL ASSETS / '+Math.round(f*100)+'%'));
    const initial=Number.isInteger(this.suspended?.operation)&&OPERATIONS[this.suspended.operation]?this.suspended.operation:0;
    await this.selectOperation(initial);
    if(!this.ready)throw Error('Could not prepare the operation');
    this.bindInput();this.last=performance.now();requestAnimationFrame(t=>this.frame(t));
  }
  async selectOperation(index){
    if(this.loadingMap||(this.map&&this.screen!=='menu'))return;
    this.loadingMap=true;this.ready=false;
    for(const b of [...this.operations,$('start'),$('replay-open'),$('armoury-open'),$('continue')])b.disabled=true;
    try{
      const op=OPERATIONS[index];
      this.loading('PREPARING '+op.name.toUpperCase());
      if(!this.scenes.has(index)){
        const map=buildLevel(index),nav=new NavMesh(map.world,{seeds:[map.spawn]});
        const {bake,pcm}=await this.preparation.run(map,f=>this.loading('LIGHTING / '+Math.round(f*100)+'%'));
        const r=this.renderer,art=industrial(r,map,this.assets);
        r.buildWorld(bake,art.tex,LM_SIZE);
        this.map=map;this.prepareModels();
        const scene={map,nav,art,pcm,level:levelId(map),signs:this.signs,gates:art.gates,
          geometry:{worldGroups:r.worldGroups,waterGroups:r.waterGroups,lightmap:r.lightmap,accent:op.rgb}};
        this.scenes.set(index,scene);
      }
      const scene=this.scenes.get(index);
      Object.assign(this,scene);Object.assign(this.renderer,scene.geometry);
      this.checkpoint=null;this.ready=true;
      document.documentElement.style.setProperty('--amber',op.accent);
      this.refreshBrief();
      this.loading('READY  /  WEBGL2  ·  LOCAL ASSETS');
    }catch(error){console.error(error);this.loading('LOAD FAILED / '+error.message);}
    finally{
      this.loadingMap=false;
      for(const b of this.operations)b.disabled=false;
      for(const b of [$('start'),$('replay-open'),$('armoury-open'),$('continue')])b.disabled=!this.ready;
    }
  }
  refreshBrief(){
    const k=this.map.index,op=this.map.op,row=this.records[k];
    this.operations.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===k));
      const marks=this.records[i]?.marks||0;
      b.textContent='0'+(i+1)+'   '+OPERATIONS[i].name.toUpperCase();
      const badges=document.createElement('span');badges.textContent=[1,2,4].map(m=>marks&m?'◆':'◇').join(' ');
      b.append(badges);
    });
    const medals=this.records.reduce((n,r)=>n+[1,2,4].filter(m=>m&r?.marks).length,0);
    $('file-count').textContent=countFiles(this.files)+' / '+FILES.length*3;
    $('progress').textContent='◆ '+medals+'/21';
    $('operation-title').textContent='OPERATION 00'+(k+1)+' / '+op.name.toUpperCase();
    $('brief').textContent=op.brief;
    $('target').textContent=ENEMIES[op.boss].name;
    $('best').textContent=row?'BEST '+timer(row.best):'NO CLEAR YET';
    $('medals').textContent='Clear  /  '+(k?'3 drives':'5 stuns')+'  /  Take under 75 damage';
    $('start').innerHTML='BEGIN OPERATION <span>↗</span>';
    const saved=this.suspended;
    $('continue').hidden=!saved||saved.level!==this.level;
    $('save-info').textContent=Number.isInteger(saved?.operation)&&OPERATIONS[saved.operation]?'SUSPENDED  /  0'+(saved.operation+1)+'  '+timer(saved.ticks):'';
  }
  brief(index=this.map.index){
    this.sim=null;this.watch=null;this.checkpoint=null;this.toast=null;
    this.show('menu');this.refreshBrief();
    if(index!==this.map.index)this.selectOperation(index);
  }
  suspend(){
    if(!this.sim||this.watch||this.screen!=='pause')return;
    if(this.recordingTruncated){$('suspend-info').textContent='10-minute recording limit reached. In-session checkpoints still work.';return;}
    try{
      const save=this.exportReplay();localStorage.setItem(SAVE,JSON.stringify(save));
      this.suspended=save;this.brief();
    }catch{$('suspend-info').textContent='Storage unavailable or full. Your run is still paused.';}
  }
  continueRun(){
    if(!this.ready||!this.suspended||this.screen!=='menu')return;
    const g=recover(this.map,this.nav,this.level,this.suspended);
    if(!g){this.loading('SAVE REJECTED / START A NEW RUN');return;}
    this.resumedSave=this.suspended;this.sim=g;this.recording=this.suspended.inputs.slice();this.recordingTruncated=false;
    this.files=fileDrives(this.files,g.map.index,g.drives);
    this.saveCheckpoint();this.restartCheckpoint();
  }
  loading(text){$('load-status').textContent=text;}
  prepareModels(){
    const r=this.renderer,tex=n=>this.assets.tex(n),model=boxes=>r.buildBrushModel(boxes.map(([a,b,t])=>boxBrush(a,b,t)),tex);

    if(!this.pickup){
    this.pickup=model([[[-14,-14,-10],[14,14,10],'steel'],[[-15,-5,-2],[15,5,3],'health_fbr']]);
    this.firmware=model([[[-13,-13,-13],[13,13,13],'amber_fbr'],[[-19,-19,-18],[19,19,-13],'steel']]);
    this.terminal=model([[[-22,-16,-15],[22,16,9],'grip_fbr'],[[-23,-13,-9],[23,13,6],'terminal_fbr'],
      [[-24,-9,-7],[24,9,3],'grip_fbr'],[[-24.5,-6,-6],[24.5,6,-3],'health_fbr']]);
    this.arsenal=new Arsenal(r);
    this.grenade=model([[[-3,-2,-2],[3,2,2],'amber_fbr']]);
    this.bolt=model([[[-5,-3,-3],[5,3,3],'core_fbr']]);
    this.drive=model([[[-10,-6,-11],[10,6,11],'grip_fbr'],[[-11,-7,1],[11,7,6],'health_fbr'],[[-6,-4,11],[6,4,16],'gunmetal_fbr']]);
    }
    this.signs=this.map.signs.map(s=>{
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#242a29';c.fillRect(0,0,1024,256);c.fillStyle='#d79940';c.fillRect(0,0,12,256);c.font='bold 38px monospace';c.fillText(s.title,44,100);c.font='18px monospace';c.fillStyle='#b5b5a7';c.fillText(s.sub,44,155);c.fillStyle='#d79940';c.fillRect(44,193,170,7);
      const verts=[];for(const [x,z,u,v]of [[-160,-40,0,1],[160,-40,1,1],[160,40,1,0],[-160,40,0,0]])verts.push(x,0,z,u,v,0,0,0,-1,0);
      const texture=r.textureFromImage(canvas);const group=r.makeGroupVAO({verts,idx:[0,1,2,0,2,3]});
      // The quad spans x ±160 and z ±40 in model space; its exact bound keeps frustum culling conservative.
      return {...s,model:{groups:[{...group,tex:texture}],bound:Math.hypot(160,40)}};
    });
  }
  bindUI(){
    const table=$('turntable'),slots=[...$('armoury').querySelectorAll('[data-slot]')];
    const display=slot=>{
      this.preview=slot;this.rotation=slot===ARC?32:68;
      $('model-id').textContent='0'+(slot+1)+' OF 03';
      $('model-name').textContent=WEAPONS[slot].name;
      $('model-info').textContent=[
        'Issued at entry  /  Semi-auto',
        'Field pickup  /  Select fire + 40mm',
        'Issued at entry  /  Arc link + 0.9s recharge',
      ][slot];
      $('armoury').style.setProperty('--accent',['#ffa24e','#5feade','#d7acff'][slot]);
      slots.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===slot)));
    };
    slots.forEach((btn,i)=>btn.onclick=()=>display(i));
    $('armoury-open').onclick=()=>{display(ARC);this.show('armoury');slots[ARC].focus();};
    $('armoury-back').onclick=()=>{this.show('menu');$('armoury-open').focus();};
    $('turn').onclick=()=>{this.rotation=(this.rotation+30)%360;};
    table.onpointerdown=e=>table.setPointerCapture(e.pointerId);
    table.onpointermove=e=>{
      if(table.hasPointerCapture(e.pointerId))this.rotation=(this.rotation-e.movementX*.5)%360;
    };
    const folder=i=>{
      this.folder=1+((i-1+FILES.length)%FILES.length);
      displayInbox(this.files,this.folder);
    };
    for(const id of ['inbox-open','pause-inbox'])$(id).onclick=()=>{
      this.inboxReturn=this.screen;
      folder(this.map.index||1);
      this.show('inbox');
    };
    $('previous-folder').onclick=()=>folder(this.folder-1);
    $('next-folder').onclick=()=>folder(this.folder+1);
    $('inbox-close').onclick=()=>this.show(this.inboxReturn);
    $('start').onclick=()=>this.start();$('restart').onclick=()=>this.start();$('retry').onclick=()=>this.start();$('resume').onclick=()=>this.resume();
    $('result-menu').onclick=$('quit').onclick=()=>this.brief();
    $('next').onclick=()=>this.brief(this.map.index+1);
    $('suspend').onclick=()=>this.suspend();
    $('continue').onclick=()=>this.continueRun();
    $('checkpoint-restart').onclick=$('result-checkpoint').onclick=()=>this.restartCheckpoint();
    $('replay-export').onclick=$('result-export').onclick=()=>this.downloadReplay();
    $('replay-open').onclick=$('replay-again').onclick=()=>{$('replay-file').value='';$('replay-file').click();};
    $('replay-file').onchange=()=>{const f=$('replay-file').files[0];if(f)f.text().then(t=>this.openReplay(t),e=>this.replayReport('FILE UNREADABLE.',e.message,[]));};
    $('replay-watch').onclick=()=>this.startWatch();
    $('replay-close').onclick=()=>{this.sim=null;this.imported=null;this.show('menu');};
    for(const id of ['settings-open','pause-settings'])$(id).onclick=()=>{this.returnScreen=this.screen;this.fillSettings();this.show('settings');};
    $('settings-close').onclick=()=>{this.saveSettings();this.show(this.returnScreen||'menu');};
    $('credits-open').onclick=async()=>{this.show('credits');if(!$('license-text').children.length){for(const [title,path]of [['BLOAT-OPS — full attribution notice','NOTICE'],['Apache-2.0 — code','LICENSE'],['BSD-3-Clause — LibreQuake textures','assets/licenses/librequake/COPYING'],['Quaternius — CC0 models','assets/licenses/quaternius-guns.txt']]){try{const raw=await fetchBuf(path);const details=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');summary.textContent=title;pre.textContent=new TextDecoder().decode(raw);details.append(summary,pre);$('license-text').append(details);}catch(e){$('license-text').textContent=e.message;}}}};
    $('credits-close').onclick=()=>this.show('menu');
    for(const id of ['sensitivity','fov','volume','padSensitivity','resolution'])$(id).oninput=()=>$(`${id}-value`).textContent=$(id).value;
  }
  fillSettings(){for(const k of ['sensitivity','fov','volume','padSensitivity','resolution']){$(k).value=this.settings[k];$(k+'-value').textContent=this.settings[k];}for(const k of ['reduced','shake','debug','padInvert','invert','contrast','bloom','run','tap','music'])$(k).checked=this.settings[k];$('ability-key').value=this.settings.abilityKey;}
  saveSettings(){for(const k of ['sensitivity','fov','volume','padSensitivity','resolution'])this.settings[k]=Number($(k).value);for(const k of ['reduced','shake','debug','padInvert','invert','contrast','bloom','run','tap','music'])this.settings[k]=$(k).checked;this.settings.abilityKey=$('ability-key').value;this.audio.setVolume(this.settings.volume);try{localStorage.setItem('bloat-ops.settings.v1',JSON.stringify(this.settings));}catch{}}
  show(screen){this.screen=screen;for(const id of ['menu','pause','settings','result','credits','replay','inbox','armoury'])$(id).hidden=id!==screen;for(const id of ['checkpoint-restart','result-checkpoint'])$(id).hidden=!this.checkpoint||!!this.watch;for(const id of ['replay-export','result-export'])$(id).hidden=!!this.watch;$('interface').classList.toggle('playing',!!this.sim&&screen!=='menu');if(screen!=='playing'){this.clearInput();this.clock.reset();this.audio?.ambient(false);this.score?.stop();}}
  start(seed=this.sim?.seed??0xB10A7001){if(!this.ready)return;this.resumedSave=null;this.watch=null;this.checkpoint=null;this.sim=new Simulation(this.map,this.nav,seed);this.progress=checkpointKey(this.sim);this.angles=[0,0,0];this.fx=new Effects();this.recording=[];this.recordingTruncated=false;this.toast=null;this.hitUntil=this.damageUntil=0;this.weapon=-1;this.resume();}
  resume(){if(!this.sim||this.sim.status!=='playing')return;this.clearInput();this.clock.reset();this.show('playing');this.audio.start(this.settings.volume);this.audio.ambient(true);if(this.settings.music)this.score.start(this.audio.ctx,this.audio.master,this.map.index,this.pcm);this.last=performance.now();const result=$('game').requestPointerLock?.();if(result?.catch)result.catch(()=>{if(!this.padUsed)this.toast={text:'CLICK THE VIEW TO CAPTURE THE MOUSE',until:this.sim.tick/60+5};});}
  pause(){if(this.screen!=='playing')return;$('suspend-info').textContent='Suspending replaces your single local save. Restart checkpoints stay in this session.';
    this.show('pause');if(document.pointerLockElement)document.exitPointerLock();}
  clearInput(){this.use={};this.pad.disarm();this.padState=null;this.keys.clear();this.buttons.clear();this.abilityPressed=false;this.modePressed=false;this.firePresses=0;this.altPresses=0;this.weapon=-1;}
  bindInput(){
    window.addEventListener('keydown',e=>{if(['Space','Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&this.screen==='playing')e.preventDefault();if(e.code==='Escape'){if(this.screen==='armoury')$('armoury-back').click();else if(this.screen==='inbox')$('inbox-close').click();else if(this.screen==='playing')this.pause();else if(this.screen==='watch')this.stopWatch();return;}if(this.screen!=='playing')return;if(e.repeat)return;this.padUsed=false;this.keys.add(e.code);if(e.code===this.settings.abilityKey)this.abilityPressed=true;if(e.code==='KeyE')this.use.press=true;if(e.code==='Digit1')this.weapon=0;if(e.code==='Digit2')this.weapon=1;if(e.code==='Digit3')this.weapon=ARC;if(e.code==='KeyB')this.modePressed=true;if(e.code==='KeyP')this.settings.debug=!this.settings.debug;});
    window.addEventListener('keyup',e=>this.keys.delete(e.code));
    window.addEventListener('mousemove',e=>{if(this.screen==='playing'&&document.pointerLockElement===$('game')){if(this.ignoreMouse){this.ignoreMouse=false;return;}this.angles[1]-=e.movementX*this.settings.sensitivity*.035;this.angles[0]=clamp(this.angles[0]+e.movementY*this.settings.sensitivity*.035*(this.settings.invert?-1:1),-85,85);}});
    $('game').addEventListener('mousedown',e=>{if(this.screen!=='playing')return;if(document.pointerLockElement!==$('game')){const p=$('game').requestPointerLock?.();p?.catch?.(()=>{});return;}if(!this.buttons.has(e.button)){if(e.button===0)this.firePresses=Math.min(8,this.firePresses+1);if(e.button===2)this.altPresses=Math.min(8,this.altPresses+1);}this.buttons.add(e.button);});
    window.addEventListener('mouseup',e=>this.buttons.delete(e.button));$('game').addEventListener('contextmenu',e=>e.preventDefault());
    $('game').addEventListener('wheel',e=>{if(this.screen==='playing'&&e.deltaY){e.preventDefault();this.cycle(e.deltaY);}},{passive:false});
    document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement){this.ignoreMouse=true;if(this.screen!=='playing'){document.exitPointerLock();return;}}if(!document.pointerLockElement&&this.screen==='playing')this.pause();});
    window.addEventListener('blur',()=>this.pause());
    // An unplugged controller pauses instead of leaving the operator stranded mid-fight.
    window.addEventListener('gamepaddisconnected',()=>this.pause());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();});
  }
  cycle(direction=1){
    const p=this.sim.player;
    this.weapon=cycleSlot(this.weapon>=0&&(this.weapon!==1||p.hasRifle)?this.weapon:p.weapon,p.hasRifle,direction);
  }
  input(){const k=this.keys,firePresses=this.firePresses,altPresses=this.altPresses,toggleMode=this.modePressed;this.firePresses=this.altPresses=0;this.modePressed=false;
    // Controller input merges into the same command the keyboard and mouse produce (src/gamepad.js).
    const ps=this.padState?.armed?this.padState:null,pad=k2=>!!ps?.held[k2];
    return {firePresses,altPresses,toggleMode,forward:clamp((k.has('KeyW')?1:0)-(k.has('KeyS')?1:0)+(ps?ps.move[0]:0),-1,1),side:clamp((k.has('KeyD')?1:0)-(k.has('KeyA')?1:0)+(ps?ps.move[1]:0),-1,1),jump:k.has('Space')||pad('jump'),sprint:this.settings.run!==(k.has('ShiftLeft')||k.has('ShiftRight')||pad('sprint')),aim:k.has('KeyQ')||pad('aim'),fire:this.buttons.has(0)||pad('fire'),secondary:this.buttons.has(2)||pad('secondary'),ability:!!this.abilityPressed,interact:interactCommand(this.sim,this.use,k.has('KeyE')||pad('interact'),this.settings.tap),weapon:this.weapon,angles:this.angles.slice()};}
  // Called once per rendered frame, like mouse look. Edges queue the same presses as mouse clicks.
  pollPad(dt,now){
    const pads=standardPads(),s=this.padState=this.pad.sample(pads);
    if(this.screen==='playing'&&this.sim){
      if(!s.armed)return;if(s.active)this.padUsed=true;
      if(s.pressed.pause){this.pause();return;}
      if(s.pressed.fire)this.firePresses=Math.min(8,this.firePresses+1);if(s.pressed.secondary)this.altPresses=Math.min(8,this.altPresses+1);
      if(s.held.interact&&!this.use.pad)this.use.press=true;this.use.pad=s.held.interact;
      if(s.pressed.ability)this.abilityPressed=true;if(s.pressed.mode)this.modePressed=true;if(s.pressed.weapon)this.cycle();
      const k=this.settings.padSensitivity*dt*(s.held.aim?.45:1);
      this.angles[1]-=lookRate(s.look[1],1)*k;this.angles[0]=clamp(this.angles[0]+lookRate(s.look[0],1)*k*(this.settings.padInvert?-1:1),-85,85);
      return;
    }
    if(s.pressed.pause&&this.screen==='pause'){this.resume();return;}
    if(this.screen==='watch'){if(s.pressed.pause||s.pressed.mode)this.stopWatch();return;}
    this.menuPad(pads,now);
  }
  // Menus: D-pad / stick moves focus spatially, A activates, left/right adjusts a focused setting, B goes back.
  menuPad(pads,now){
    const root=['menu','pause','settings','result','credits','replay','inbox','armoury'].includes(this.screen)?$('interface'):null,context=root?this.screen:'';
    if(context!==this.navContext){this.navContext=context;this.padNav.disarm();}
    if(!root)return;const actions=this.padNav.sample(pads,now);if(!actions.length)return;
    const items=[...root.querySelectorAll('button,select,input,summary,a[href]')].filter(el=>!el.disabled&&!el.closest('[hidden]')&&el.getClientRects().length);if(!items.length)return;
    const cur=items.includes(document.activeElement)?document.activeElement:null;
    const nudge=(el,dir)=>{if(el.tagName==='SELECT'){const i=clamp(el.selectedIndex+dir,0,el.options.length-1);if(i!==el.selectedIndex){el.selectedIndex=i;el.dispatchEvent(new Event('change',{bubbles:true}));}return true;}if(el.tagName==='INPUT'&&el.type==='range'){dir>0?el.stepUp():el.stepDown();el.dispatchEvent(new Event('input',{bubbles:true}));return true;}return false;};
    const focus=el=>{el.focus({preventScroll:true,focusVisible:true});el.classList.add('pad-focus');el.addEventListener('blur',()=>el.classList.remove('pad-focus'),{once:true});el.scrollIntoView?.({block:'nearest'});};
    for(const a of actions){
      if(a==='back'){if(this.screen==='armoury')$('armoury-back').click();else if(this.screen==='inbox')$('inbox-close').click();else if(this.screen==='settings')$('settings-close').click();else if(this.screen==='credits')$('credits-close').click();else if(this.screen==='pause')this.resume();else if(this.screen==='replay')$('replay-close').click();return;}
      // The first press lands on the screen's primary action (BEGIN, RESUME, RUN IT AGAIN, SAVE), not the logo link.
      if(!cur){focus(items.find(el=>el.classList.contains('primary'))||items[0]);return;}
      if(a==='confirm'){if(cur.tagName==='SELECT'){cur.selectedIndex=(cur.selectedIndex+1)%cur.options.length;cur.dispatchEvent(new Event('change',{bubbles:true}));}else if(cur.tagName==='INPUT'&&cur.type==='range')nudge(cur,1);else cur.click();return;}
      if((a==='left'||a==='right')&&nudge(cur,a==='left'?-1:1))return;
      const r=cur.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let best=null,score=Infinity;
      for(const el of items){if(el===cur)continue;const q=el.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy,main=a==='up'?-dy:a==='down'?dy:a==='left'?-dx:dx,side=a==='up'||a==='down'?Math.abs(dx):Math.abs(dy);if(main<=1)continue;const sc=main+side*2;if(sc<score){score=sc;best=el;}}
      if(!best){const i=items.indexOf(cur);best=items[clamp(i+(a==='up'||a==='left'?-1:1),0,items.length-1)];}
      focus(best);return;
    }
  }
  consumeEvents(){const g=this.sim,t=g.tick/60;for(const e of g.events){
    if(e.type==='arcShot')this.audio.fx('arc');
    if(e.type==='arcImpact'){
      const color=[.72,.42,1];
      this.fx.burst(e.origin,color,this.settings.reduced?4:19);
      if(e.end){
        this.fx.burst(e.end,color,9);
        if(this.fx.lines.length<128)this.fx.lines.push({a:e.origin,b:e.end,color,life:.18});
      }
      this.audio.fx('spark',e.origin,.5);
    }
    if(e.type==='shot'){this.audio.fx(e.alt?'cannon':e.weapon?'rifle':'pistol');if(this.fx.lines.length<128)this.fx.lines.push({a:e.origin,b:e.end,color:[1,.66,.23],life:.06});this.fx.burst(e.end,[.95,.66,.25],e.hit?6:3);}
    if(e.type==='hit'){this.hitUntil=t+.12;this.audio.fx('hit',null,.3);}
    if(e.type==='explosion'){this.fx.burst(e.origin,[1,.45,.12],this.settings.reduced?12:50);this.audio.fx('explosion',e.origin);}
    if(e.type==='warning')this.audio.fx('enemy',null,.6);
    if(e.type==='enemyShot')this.audio.fx('enemy',e.origin,.45);
    if(e.type==='damage'){
      if(Number.isFinite(e.bearing)){
        this.fx.hazards=this.fx.hazards.filter(h=>h.until>t).slice(-5);
        this.fx.hazards.push({bearing:e.bearing,until:t+.95});
      }
      this.damageUntil=t+.24;this.audio.fx('damage',null,.35);}
    if(e.type==='kill'){
      this.fx.killUntil=t+.36;
      this.fx.chain=t<this.fx.chainUntil?this.fx.chain+1:1;
      this.fx.chainUntil=t+3;
      this.fx.burst(e.origin,[.95,.65,.21],15);
      this.audio.fx('pickup',null,.19);
    }
    if(e.type==='ability'){this.audio.fx('ability');this.fx.pulse=1;this.fx.burst(e.origin,[1,.72,.25],this.settings.reduced?10:60);this.toast={text:e.count+' PROCESSES SUSPENDED. SKILL ISSUE DETECTED.',until:t+3};}
    if(e.type==='stun'&&this.fx.labels.length<32){this.fx.labels.push({origin:e.origin,text:e.text,life:2});}
    if(e.type==='boss'||e.type==='phase'){this.audio.fx('explosion',e.origin||null,.6);this.fx.pulse=1;}
    if(['objective','unlock','core','weaponPickup','mode','boss','phase'].includes(e.type)){this.toast={text:e.text,until:t+5};$('live-message').textContent=e.text;this.audio.fx('pickup');}
    if(e.type==='drive'){
      const before=this.files;
      if(!this.watch)this.files=fileDrives(before,this.map.index,g.drives);
      let text=e.text;
      if(this.files!==before){
        text+=' / NEW MEMO';
        try{localStorage.setItem(INBOX,JSON.stringify(this.files));}catch{text+=' (SESSION)';}
      }
      this.toast={text,until:t+3};this.audio.fx('pickup');
    }
    if(e.type==='repair'){if(this.fx.lines.length<128)this.fx.lines.push({...e,color:[.15,1,.7],life:.45});this.fx.burst(e.b,[.15,1,.7],10);}
    if(e.type==='supply'){this.toast={text:'SUPPLIES RESTORED. NO SUBSCRIPTION REQUIRED.',until:t+2};this.audio.fx('pickup');}
    if(e.type==='victory'||e.type==='defeat')this.end();
  }}
  end(){if(this.watch){this.finishWatch();return;}const g=this.sim,win=g.status==='victory';$('next').hidden=!win||g.map.index===OPERATIONS.length-1;
    $('award').textContent='';
    if(win){
      const earned=settle(this.records,g);
      $('award').textContent='◆ CLEAR   '+(earned&2?'◆ ':'◇ ')+(g.map.index?'ALL DRIVES':'5 STUNS')+'   '+(earned&4?'◆ ':'◇ ')+'UNDER 75 DAMAGE';
      try{
        localStorage.setItem(CAREER,JSON.stringify(this.records));
        if(this.resumedSave&&this.suspended===this.resumedSave){
          if(localStorage.getItem(SAVE)===JSON.stringify(this.suspended))localStorage.removeItem(SAVE);
          this.suspended=this.resumedSave=null;
        }
      }catch{$('award').textContent+=' / SESSION ONLY';}
    }
    this.show('result');if(document.pointerLockElement)document.exitPointerLock();$('result-kind').textContent=win?'OPERATION COMPLETE':'PROCESS TERMINATED';$('result-title').textContent=win?'BLOAT REMOVED.':'SEGMENTATION FAULT.';$('result-message').textContent=win?'Your dependencies have been terminated. The extraction vehicle has zero mandatory updates.':'Corporate overhead got you. Restart the same mission and try a different approach.';$('result-stats').replaceChildren();for(const [label,value]of [['DEPENDENCIES REMOVED',g.stats.kills],['PROCESSES STUNNED',g.stats.stuns],['ELAPSED',Math.floor(g.tick/3600)+':'+String(Math.floor(g.tick/60)%60).padStart(2,'0')],['REPLAY DIGEST',g.digest()]]){const el=document.createElement('div'),n=document.createElement('strong');n.textContent=value;el.append(n,document.createTextNode(label));$('result-stats').append(el);}}
  frame(now){const dt=Math.min(.25,Math.max(0,(now-this.last)/1000));this.last=now;this.frameMs+=(dt*1000-this.frameMs)*.05;this.fps+=(1/Math.max(dt,.001)-this.fps)*.05;
    this.pollPad(dt,now);
    const before=performance.now();if(this.screen==='playing'){this.clock.advance(dt,()=>{if(this.sim.status!=='playing')return;const input=this.input();if(this.recording.length<this.recordingLimit)this.recording.push(input);else this.recordingTruncated=true;this.sim.step(input);this.abilityPressed=false;this.weapon=-1;if(this.sim.status==='playing'&&checkpointKey(this.sim)!==this.progress)this.saveCheckpoint();this.consumeEvents();});this.fx.update(dt);if(this.screen==='playing')this.score.mix(this.sim);}
    else if(this.screen==='watch'){this.clock.advance(dt,()=>{const w=this.watch;if(!w||this.sim.status!=='playing')return;if(w.index>=w.replay.inputs.length){this.finishWatch();return;}const input=w.replay.inputs[w.index++];if(input.angles)this.angles=[input.angles[0],input.angles[1],0];this.sim.step(input);this.consumeEvents();});this.fx.update(dt);}this.simMs=performance.now()-before;
    // Static overlays retain the last submitted frame. Continue polling
    // controllers and redraw on resize, operation changes and new settings.
    const frozen=(this.screen==='menu'&&this.settings.reduced)||['pause','result','settings','credits','replay','inbox','armoury'].includes(this.screen);
    const key=frozen?[this.screen,this.preview,this.rotation,this.level,innerWidth,innerHeight,devicePixelRatio,this.settings.resolution,this.settings.reduced,this.settings.bloom,this.settings.fov,this.settings.contrast,this.settings.debug].join('/'):'';
    if(!frozen||key!==this.lastFrame){
      const r0=performance.now();this.render(now/1000);this.hud.draw();this.renderMs=performance.now()-r0;this.frames++;
    }
    this.lastFrame=key;
    if(this.screen==='playing'&&this.frames%10===0){this.tickSamples.push(this.simMs);this.frameSamples.push(this.renderMs);if(this.frameSamples.length>600){this.tickSamples.shift();this.frameSamples.shift();}}
    requestAnimationFrame(t=>this.frame(t));
  }
  render(time){const r=this.renderer,g=this.sim,p=g?.player;
    if(this.screen==='armoury'){
      this.arsenal.inspect(r,this.preview,this.rotation);
      if(this.settings.bloom&&!this.settings.reduced)this.finish();
      return;
    }
    const {rifle:RIFLE_PICKUP,power:POWERUP,relay:RELAYS,core:CORE,zones,op}=this.map;
    const EXTRACT=g?.shift?.pass?this.map.spawn:this.map.extract;
    let angles,eye;
    const film=this.settings.reduced?0:g?g.tick/60:time;
    const hero=[zones[0].to-264,(op.doors?.[0]||0)+4,35];
    if(!g){
      eye=v3.add(hero,[-94,Math.sin(film*.31)*9,6]);
      angles=vecToAngles(v3.sub(hero,eye));
    }
    else{eye=v3.add(v3.lerp(p.prevOrigin,p.origin,clamp(this.clock.accum*60,0,1)),[0,0,p.dead?0:22]);angles=this.angles.slice();if(this.settings.shake&&this.screen==='playing'){const speed=Math.hypot(p.velocity[0],p.velocity[1]);eye[2]+=Math.sin(g.tick*.15)*Math.min(1,speed/240)*1.1;const kick=Math.max(0,1-(g.tick-p.lastFire)/9);angles[0]-=kick*(p.lastAlt?3:WEAPONS[p.lastWeapon].recoil);}}
    this.eye=eye;r.dlights=[];r.renderScale=this.settings.resolution/100;
    if(!g){
      r.dlights.push({origin:v3.add(hero,[30,42,40]),color:op.rgb,radius:166},
        {origin:v3.add(hero,[-28,-56,30]),color:[.17,.53,1],radius:128});
    }
    if(g&&!this.settings.reduced){
      if(!p.unlocked)r.dlights.push({origin:POWERUP,radius:145,color:[1,.57,.17]});
      if(g.shift?.mark)r.dlights.push({origin:g.shift.mark.origin,radius:213,color:[1,.08,.02]});
      if(g.stage===7)r.dlights.push({origin:EXTRACT,radius:235,color:[.2,1,.6]});
    }
    if(g){for(const pr of g.projectiles.slice(0,6))r.dlights.push({origin:pr.origin,radius:150,color:pr.arc?[.58,.16,1]:pr.owner==='player'?[1,.6,.2]:[1,.22,.08]});if(g.tick<p.abilityUntil)r.dlights.push({origin:eye,radius:300,color:[.7,.45,.13]});}
    if(g&&!this.settings.reduced&&g.tick-p.lastFire<5)r.dlights.push({origin:v3.ma(eye,50,angleVectors(angles).forward),radius:230,color:p.lastWeapon===ARC?[.55,.17,1]:[1,.46,.15]});
    r.beginFrame(eye,angles,!g?80:p.aiming?65:this.settings.fov,film);r.drawWorld();
    r.drawBrushModel(this.art.scenery,[0,0,0],[1,1,1]);
    const lights=[];
    const glow=(origin,size,color,amount)=>lights.push({origin,size,tex:this.art.glow,color:[...color,amount],additive:true});
    if(!this.settings.reduced){
      for(const pt of this.art.glows)if(v3.dist(eye,pt)<1250&&r.sphereVisible(pt,114))glow(pt,160,op.rgb,.28);
    }
    drawPlant(r,this.art,film,glow,op.rgb);
    // Exact frustum culling (ported from QwakeTF): a model whose all-frame bounding sphere lies outside the
    // view volume rasterizes no pixels, so skipping it leaves the image unchanged.
    // A model without a finite bound is never culled (Codex review: unbounded sign quads vanished early).
    const vis=(o,m,scale=1)=>!m||!Number.isFinite(m.bound)||r.sphereVisible(o,m.bound*scale+2);
    for(const s of this.signs)if(vis(s.origin,s.model))r.drawBrushModel(s.model,s.origin,[.9,.85,.72],s.origin[1]<0?[0,180,0]:[0,0,0]);
    for(let i=0;i<this.gates.length;i++)if(!g||g.world.movers[i].solid)r.drawBrushModel(this.gates[i],this.map.gates[i].origin,[1,1,1]);
    const decals=[];
    drawDistrict(r,this.map,this.art,g,film,decals,glow);
    const shadow=(o,size)=>decals.push({origin:[o[0],o[1],1.34],size,tex:this.art.glow,color:[0,.015,.03,.93]});
    const ring=(o,size)=>decals.push({origin:[o[0],o[1],1.42],size,tex:this.art.halo,color:[1,1,1,.84],additive:true});
    if(g){const t=g.tick/60,alpha=clamp(this.clock.accum*60,0,1);
      this.map.drives.forEach((point,i)=>{
        if(g.drives&(1<<i))return;
        ring(point,44);
        const o=v3.add(point,[0,0,this.settings.reduced?0:Math.sin(t*2)*4]);
        r.drawBrushModel(this.drive,o,[1,1.55,1.5],[0,film*55,0]);glow(o,85,[.12,1,.7],.48);
      });
      if(!p.hasRifle&&(this.map.index||g.stage>=1))ring(RIFLE_PICKUP,66);
      if(g.stage===1)ring(POWERUP,92);
      if(g.stage===7)ring(EXTRACT,185);
      if(g.stage===7)glow(EXTRACT,190,[.2,1,.45],.65);
      if(!p.unlocked)glow(POWERUP,135,[1,.58,.08],.58);
      for(const s of g.supplies)if(!s.used&&r.sphereVisible(s.origin,58)){
        shadow(s.origin,70);
        glow(s.origin,68,[.1,1,.32],.42);
        r.drawBrushModel(this.pickup,v3.add(s.origin,[0,0,Math.sin(film*2+s.id)*3]),[1,1.4,1.2],[0,film*25,0]);
      }
      if(!p.hasRifle)this.arsenal.pickup(r,RIFLE_PICKUP,film);
      if(!p.unlocked)r.drawBrushModel(this.firmware,POWERUP,[1,.9,.6],[0,film*35,0]);
      for(let i=0;i<RELAYS.length;i++)if(vis(RELAYS[i],this.terminal))r.drawBrushModel(this.terminal,RELAYS[i],g.relays[i]?[.2,.35,.2]:[1,1,.7]);
      r.drawBrushModel(this.terminal,CORE,g.stage>=5?[.2,.25,.2]:[1,.8,.5]);
      if(g.stage===7)r.drawBrushModel(this.firmware,EXTRACT,[.6,1,.7],[0,film*40,0]);
      for(const e of g.enemies){if(e.dead&&g.tick-e.deathTick>180)continue;const o=v3.lerp(e.prevOrigin,e.origin,alpha);const state=e.dead?'death':e.state==='stunned'?'stun':e.state==='attack'?'attack':e.state==='move'?'move':'idle';const age=e.dead?(g.tick-e.deathTick)/60:state==='stun'?((ENEMIES[e.kind].stun??180)-(e.stunUntil-g.tick))/60:state==='attack'?(ENEMIES[e.kind].windup-(e.windup-g.tick))/60:t+e.id*.17;
        // Contact decals and tell lights can remain visible past the mesh bounds.
        const def=ENEMIES[e.kind],model=def.model;
        shadow(o,82*(def.scale||1));
        if(!e.dead&&def.boss)ring(o,85);
        if(!e.dead&&e.windup)glow(g.eye(e),46,[1,.14,.06],.82);
        if(!e.dead&&e.state==='stunned')glow(g.eye(e),58,[1,.72,.08],.62);
        if(!vis(o,this.assets.model(model),def.scale||1))continue;
        const [fa,fb,blend]=this.assets.frame(model,state,Math.max(0,age));
        const tint=g.tick<e.stunUntil?[1,.7,.2,.45]:g.tick-e.lastDamage<7?[1,.25,.1,.4]:def.tint||null;
        // Both character meshes already include a gun animated with the hand.
        r.drawModel(this.assets.model(model),fa,fb,blend,m4.model(o,[0,e.angles[1],0],def.scale||1),'default',[.95,.9,.8],tint);
      }
      for(const pr of g.projectiles)if(!pr.arc&&vis(pr.origin,pr.gravity?this.grenade:this.bolt))r.drawBrushModel(pr.gravity?this.grenade:this.bolt,pr.origin,pr.owner==='player'?[1,.8,.3]:[1,.3,.1]);
      for(const pr of g.projectiles)if(pr.arc){
        const dir=v3.norm(pr.velocity);
        for(let k=0;k<7;k++)glow(v3.ma(pr.origin,-4*k,dir),k?22:40,k?[.58,.15,1]:[.95,.72,1],1-k/8);
      }else glow(pr.origin,58,pr.gravity?[1,.69,.18]:[1,.18,.06],.78);
      r.drawSprites(decals,[90,0,0]);
      r.drawSprites(lights,angles);
      this.fx.draw(r);
      if(!p.dead)this.arsenal.view(r,g,this.settings);
      const basis=angleVectors(angles);this.audio.setListener(eye,basis.forward,basis.up);
    }else{
      const def=ENEMIES[op.boss],name=def.model;
      const frame=this.assets.frame(name,'idle',film*.72);
      r.drawModel(this.assets.model(name),...frame,m4.model(hero,[0,157+Math.sin(film*.37)*6,0],1.42),'default',[1,.95,.88],null,[-.75,.45,.48]);
      shadow(hero,104);ring(hero,66);
      r.drawSprites(decals,[90,0,0]);
      r.drawSprites([{origin:v3.add(hero,[19,0,17]),size:68,tex:this.art.halo,additive:true,color:[1,1,1,.85]}],[0,0,film*9]);
      glow(v3.add(hero,[37,20,17]),190,op.rgb,.82);
      r.drawSprites(lights,angles);
    }
    if(this.settings.bloom&&!this.settings.reduced)this.finish();
  }
  project(pos){const m=this.renderer.vp,x=pos[0],y=pos[1],z=pos[2],w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;const xx=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,yy=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;if(Math.abs(xx)>1.2||Math.abs(yy)>1.2)return null;return [(xx*.5+.5)*innerWidth,(-yy*.5+.5)*innerHeight];}
  exportReplay(){return {format:REPLAY_FORMAT,version:REPLAY_VERSION,operation:this.map.index,level:this.level,seed:this.sim.seed,ticks:this.recording.length,truncated:this.recordingTruncated,inputs:this.recording,digest:this.sim.digest()};}
  downloadReplay(){if(!this.sim||this.watch)return;const r=this.exportReplay(),url=URL.createObjectURL(new Blob([JSON.stringify(r)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='bloat-ops-replay-'+r.digest+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  // Checkpoints: an exact state image at each completed objective, with the inputs that led to it so an
  // exported replay stays complete. Session memory only; the restored state is checked against its digest.
  saveCheckpoint(){const g=this.sim;this.progress=checkpointKey(g);this.checkpoint={tick:g.tick,stage:g.stage,state:encodeState(g.snapshot()),digest:g.digest(),inputs:this.recording.slice(),truncated:this.recordingTruncated};}
  restartCheckpoint(){
    const cp=this.checkpoint;if(!cp||!this.ready)return;const g=Simulation.fromSnapshot(this.map,this.nav,decodeState(cp.state));
    if(g.digest()!==cp.digest){this.checkpoint=null;this.start();this.toast={text:'CHECKPOINT REJECTED. MISSION RESTARTED.',until:this.sim.tick/60+4};return;}
    this.watch=null;this.sim=g;this.progress=checkpointKey(g);this.recording=cp.inputs.slice();this.recordingTruncated=cp.truncated;this.angles=g.player.angles.slice();this.fx=new Effects();this.hitUntil=this.damageUntil=0;this.weapon=-1;
    this.resume();this.toast={text:'CHECKPOINT RESTORED / '+goal(g),until:g.tick/60+4};
  }
  replayReport(title,message,errors,watchable=false){this.sim=null;this.watch=null;$('replay-title').textContent=title;$('replay-message').textContent=message;$('replay-errors').replaceChildren(...errors.map(e=>{const li=document.createElement('li');li.textContent=e;return li;}));$('replay-watch').hidden=!watchable;this.show('replay');}
  async openReplay(text){
    let replay;try{replay=JSON.parse(text);}catch(e){return this.replayReport('NOT A REPLAY.','The file is not valid JSON.',[e.message]);}
    const i=replay?.operation??0;
    if(Number.isInteger(i)&&OPERATIONS[i]&&i!==this.map.index&&replay.level===levelId(buildLevel(i))){
      this.show('menu');await this.selectOperation(i);
    }
    const v=validateReplay(replay,this.level);if(!v.ok){this.imported=null;return this.replayReport('REPLAY REJECTED.','Nothing was played. Fix or re-export the file:',v.errors);}
    const r=verifyReplay(this.map,this.nav,replay);
    if(!r.complete){this.imported=null;return this.replayReport('REPLAY REJECTED.','Nothing was played. The file declares '+replay.ticks+' ticks, but the mission ended after '+r.ticks+'.',[r.unconsumed+' recorded input'+(r.unconsumed===1?' was':'s were')+' left unconsumed after '+r.status.toUpperCase()+'.']);}
    this.imported=replay;
    this.replayReport(r.match?'REPLAY VERIFIED.':'DIGEST MISMATCH.',(r.match?'The recorded inputs reproduce the recorded result exactly':'The inputs replay to digest '+r.digest+', not the recorded '+replay.digest)+': '+r.status.toUpperCase()+' after '+Math.floor(r.ticks/3600)+':'+String(Math.floor(r.ticks/60)%60).padStart(2,'0')+', '+r.stats.kills+' removed.',[],true);
  }
  startWatch(){const replay=this.imported;if(!replay)return;this.sim=new Simulation(this.map,this.nav,replay.seed);this.watch={replay,index:0};this.checkpoint=null;this.angles=[0,0,0];this.fx=new Effects();this.toast={text:'REPLAY / ESC OR START TO STOP',until:4};this.hitUntil=this.damageUntil=0;this.show('watch');this.audio.start(this.settings.volume);}
  stopWatch(){if(!this.watch)return;this.openReplay(JSON.stringify(this.watch.replay));}
  finishWatch(){const w=this.watch;if(!w)return;const g=this.sim,digest=g.digest();this.watch=null;this.replayReport(digest===w.replay.digest?'PLAYBACK MATCHED.':'PLAYBACK DIFFERED.','Watched '+g.tick+' ticks: '+g.status.toUpperCase()+', digest '+digest+(digest===w.replay.digest?' (matches the file).':' (file says '+w.replay.digest+').'),[],true);}
}
const app=new App();
// Small inspectable debug surface, also exercised by browser regressions; no network access.
window.bloat=app;
app.init().catch(e=>{console.error(e);$('load-status').textContent='STARTUP FAILED: '+e.message;$('start').textContent='UNABLE TO START';$('start').disabled=true;});
