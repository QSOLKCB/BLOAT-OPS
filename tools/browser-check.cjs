// Chromium integration tests adapted from QwakeTF: HTTP project prefix and offline file.
// Development dependency only: npm install --prefix /tmp/bloat-browser playwright@1.56.1
const {chromium}=require('playwright');const assert=require('node:assert/strict');const http=require('node:http');const fs=require('node:fs');const path=require('node:path');const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),fixture=JSON.parse(fs.readFileSync(path.join(root,'tests/fixtures/mission-replay.json')));
(async()=>{let browser,server;const report=[];try{
 const {handler}=await import('./serve.mjs');server=http.createServer(handler);await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
 browser=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 fs.mkdirSync(path.join(root,'test-results'),{recursive:true});
 for(const [name,url]of [['http',`http://127.0.0.1:${server.address().port}/BLOAT-OPS/`],['offline',pathToFileURL(path.join(root,'index.html')).href]]){
   const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],requests=[];page.setDefaultTimeout(20000);
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});page.on('requestfailed',r=>errors.push(`Failed ${r.url()}: ${r.failure()?.errorText}`));page.on('request',r=>requests.push(r.url()));
   if(name==='offline')await page.route(/^https?:/,route=>route.abort());
   const started=Date.now();await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>window.bloat?.ready,null,{timeout:90000});const loadMs=Date.now()-started;
   assert.equal(await page.evaluate(()=>bloat.assets.models.size),4);
   assert.equal(await page.evaluate(()=>bloat.preparation.mode),'worker','actual worker prepared initial scene');
   assert.equal(await page.locator('.operation').count(),7);
   await page.click('#inbox-open');await page.click('#previous-folder');
   assert.match(await page.innerText('#folder'),/Sunset Clause/);
   await page.click('#next-folder');assert.equal(await page.locator('#files .missing').count(),3);
   await page.click('#inbox-close');
   if(name==='offline'){assert(page.url().endsWith('/dist/BLOAT-OPS-standalone.html'));assert(!requests.some(u=>/^https?:/.test(u)));}
   await page.screenshot({path:path.join(root,'test-results',`${name}-menu.png`)});
   // The catalogue reuses the game meshes and leaves the mission untouched.
   await page.click('#armoury-open');
   assert.equal(await page.innerText('#model-name'),'FORK-3 CROSSBOW');
   const turn=await page.evaluate(()=>bloat.rotation);
   await page.click('#turn');
   assert.notEqual(await page.evaluate(()=>bloat.rotation),turn);
   for(const slot of [0,1,2]){
     await page.click('[data-slot="'+slot+'"]');
     await page.waitForFunction(i=>bloat.preview===i&&bloat.lastFrame.startsWith('armoury/'+i+'/'),slot);
   }
   assert.equal(await page.evaluate(()=>bloat.renderer.gl.getError()),0);
   await page.keyboard.press('Escape');
   assert(await page.isVisible('#menu'));
   // Exercise the default postprocess and target reallocation before switching to reduced effects.
   assert.equal(await page.evaluate(()=>{
     const a=bloat,gl=a.renderer.gl;
     for(const resolution of [65,100]){
       a.settings.resolution=resolution;a.render(1);
       const pixel=new Uint8Array(4);
       gl.readPixels(gl.drawingBufferWidth>>1,gl.drawingBufferHeight>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
       if(!pixel.slice(0,3).some(v=>v>5))throw Error('Black frame at '+resolution);
     }
     return gl.getError();
   }),0);
   // Every distribution exposes the complete adaptation NOTICE, including offline.
   await page.getByRole('button',{name:'CREDITS +',exact:true}).click();
   const notice=page.locator('#license-text details').filter({has:page.getByText('BLOAT-OPS — full attribution notice',{exact:true})});
   await notice.waitFor();await notice.locator('summary').click();assert.equal(await notice.locator('pre').textContent(),fs.readFileSync(path.join(root,'NOTICE'),'utf8'));
   await page.getByRole('button',{name:'RETURN ↗',exact:true}).click();
   // Settings persist and can reduce effects / rebind the defining ability.
   await page.getByRole('button',{name:'CONTROLS & SETTINGS'}).first().click();await page.locator('#ability-key').selectOption('KeyG');await page.locator('#reduced').check();await page.locator('#tap').check();await page.locator('#run').check();await page.locator('#shake').uncheck();await page.locator('#volume').fill('0');await page.getByRole('button',{name:'SAVE & RETURN'}).click();
   await page.getByRole('button',{name:'BEGIN OPERATION'}).click();await page.waitForFunction(()=>bloat.screen==='playing');
   const startX=await page.evaluate(()=>bloat.sim.player.origin[0]);await page.waitForFunction(()=>document.pointerLockElement===document.getElementById('game'));
   assert.equal(await page.evaluate(()=>bloat.sim.stats.shots),0,'capture click must not fire');
   await page.keyboard.down('w');await page.waitForFunction(x=>bloat.sim.player.origin[0]>x+10,startX);await page.keyboard.up('w');assert(await page.evaluate(()=>bloat.sim.player.origin[0])>startX+10);
   assert(await page.evaluate(()=>bloat.sim.player.speed===310&&bloat.settings.tap&&bloat.score.voices?.length===2));
   // Pistol ownership and edge capture: hold fires once; quick clicks are retained.
   await page.keyboard.press('2');assert.equal(await page.evaluate(()=>bloat.sim.player.weapon),0);
   let shots=await page.evaluate(()=>bloat.sim.stats.shots);await page.mouse.down();await page.waitForFunction(n=>bloat.sim.stats.shots>n,shots);await page.waitForTimeout(250);await page.mouse.up();assert.equal(await page.evaluate(()=>bloat.sim.stats.shots),shots+1);
   shots=await page.evaluate(()=>bloat.sim.stats.shots);for(let i=0;i<4;i++)await page.mouse.click(720,450);await page.waitForFunction(n=>bloat.sim.stats.shots===n,shots+4);
   await page.evaluate(()=>{bloat.angles=[0,0,0];});await page.waitForTimeout(50);
   await page.screenshot({path:path.join(root,'test-results',`${name}-pistol.png`),timeout:60000});
   // Isolate consumption from the eight-round kill reward. During a slow
   // capture an approaching Harvester can otherwise walk into the bolt.
   const reserve=await page.evaluate(()=>{
     const g=bloat.sim;
     g.enemies=[];
     return g.player.ammo;
   });
   await page.keyboard.press('3');
   await page.waitForFunction(()=>bloat.sim.player.weapon===2);
   await page.screenshot({path:path.join(root,'test-results',name+'-crossbow.png'),timeout:60000});
   shots=await page.evaluate(()=>bloat.sim.stats.shots);
   await page.mouse.click(720,450);
   await page.waitForFunction(()=>Number.isInteger(bloat.sim.player.arcReady));
   assert.equal(await page.evaluate(()=>bloat.sim.stats.shots),shots+1);
   assert.deepEqual(await page.evaluate(()=>bloat.sim.player.ammo),reserve);
   await page.mouse.wheel(0,100);
   await page.waitForFunction(()=>bloat.sim.player.weapon===0);
   // Arrange only the pickup boundary; the simulation grants ownership itself.
   await page.evaluate(()=>{const g=bloat.sim;g.stage=1;g.player.origin=[1180,0,25];g.player.velocity=[0,0,0];});await page.waitForFunction(()=>bloat.sim.player.hasRifle);assert.equal(await page.evaluate(()=>bloat.sim.player.weapon),1);
   shots=await page.evaluate(()=>bloat.sim.stats.shots);await page.mouse.down();await page.waitForFunction(n=>bloat.sim.stats.shots>=n+2,shots);await page.mouse.up();assert(await page.evaluate(()=>bloat.sim.stats.shots)>=shots+2);
   await page.keyboard.press('b');await page.waitForFunction(()=>!bloat.sim.player.rifleAuto);shots=await page.evaluate(()=>bloat.sim.stats.shots);await page.mouse.down();await page.waitForFunction(n=>bloat.sim.stats.shots>n,shots);await page.waitForTimeout(250);await page.mouse.up();assert.equal(await page.evaluate(()=>bloat.sim.stats.shots),shots+1);
   const grenades=await page.evaluate(()=>bloat.sim.player.ammo[2]);await page.mouse.down({button:'right'});await page.waitForFunction(n=>bloat.sim.player.ammo[2]<n,grenades);await page.waitForTimeout(250);await page.mouse.up({button:'right'});assert.equal(await page.evaluate(()=>bloat.sim.player.ammo[2]),grenades-1);
   await page.keyboard.press('Escape');await page.waitForFunction(()=>bloat.screen==='pause');const paused=await page.evaluate(()=>bloat.sim.tick);await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>bloat.sim.tick),paused);
   assert.equal(await page.evaluate(()=>bloat.score.voices),null,'pause stops both music layers');
   // Normal keyboard binding drives a real stunned state in a controlled browser fixture.
   await page.getByRole('button',{name:'RESUME OPERATION'}).click();await page.evaluate(()=>{const g=bloat.sim;g.player.origin=[820,0,25];g.player.prevOrigin=[820,0,25];g.player.velocity=[0,0,0];g.player.unlocked=true;g.player.charge=100;g.player.abilityReady=0;g.spawnEncounter(0);g.enemies[0].origin=[1000,0,25];g.enemies[0].windup=g.tick+100;bloat.angles=[0,0,0];});await page.keyboard.press('g');await page.waitForFunction(()=>bloat.sim.stats.stuns>0);assert(await page.evaluate(()=>bloat.sim.enemies.some(e=>e.state==='stunned'&&e.windup===0)));
   await page.screenshot({path:path.join(root,'test-results',`${name}-stun.png`)});
   // The full retained mission uses only recorded inputs. Same quantized digest in Node and Chromium; raw snapshots repeat exactly in Chromium.
   const replay=await page.evaluate(f=>{const a=bloat;a.pause();a.start(f.seed);a.screen='fixture';a.audio.ambient(false);let checkpoints=[];for(const input of f.inputs){a.sim.step(input);if(a.sim.tick%300===0)checkpoints.push([a.sim.tick,a.sim.digest()]);}const repeated=new a.sim.constructor(a.map,a.nav,f.seed);for(const input of f.inputs)repeated.step(input);const exactRepeat=JSON.stringify(repeated.snapshot())===JSON.stringify(a.sim.snapshot());a.angles=a.sim.player.angles.slice();a.consumeEvents();return {exactRepeat,digest:a.sim.digest(),stats:a.sim.stats,status:a.sim.status,checkpoints,gl:a.renderer.gl.getError(),snapshot:a.sim.snapshot()};},fixture);
   assert(replay.exactRepeat,'Raw state repeats exactly within Chromium');assert.equal(replay.digest,fixture.finalDigest);assert.equal(replay.status,'victory');assert.deepEqual(replay.checkpoints,fixture.checkpoints);assert.equal(replay.gl,0);await page.getByText('BLOAT REMOVED.',{exact:true}).waitFor();await page.screenshot({path:path.join(root,'test-results',`${name}-victory.png`)});
   // Restart is fresh. A genuine terminal death displays the defeat UI.
   await page.getByRole('button',{name:'RUN IT AGAIN'}).click();assert.equal(await page.evaluate(()=>bloat.sim.stage),0);await page.evaluate(()=>{bloat.sim.damage(bloat.sim.player,999,'browser-fixture');bloat.consumeEvents();});await page.getByText('SEGMENTATION FAULT.',{exact:true}).waitFor();
   // Render an input-replayed encounter for visual QA and a fixed, bounded workload.
   const perf=await page.evaluate(f=>{const a=bloat;a.start(f.seed);a.screen='fixture';a.audio.ambient(false);for(const i of f.inputs.slice(0,350))a.sim.step(i);a.angles=a.sim.player.angles.slice();const samples=[];for(let i=0;i<90;i++){const t=performance.now();a.render(i/60);a.hud.draw();a.renderer.gl.finish();samples.push(performance.now()-t);}samples.sort((a,b)=>a-b);const gl=a.renderer.gl,ext=gl.getExtension('WEBGL_debug_renderer_info');return {meanRenderMs:samples.reduce((a,b)=>a+b,0)/samples.length,p95RenderMs:samples[Math.floor(samples.length*.95)],draws:90,viewport:[1440,900],renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),gl:gl.getError()};},fixture);
   assert.equal(perf.gl,0);
   // Frustum culling must be exact: the same frame with culling on and off is byte-identical, including
   // views where only part of a large model (the sector signs) is on screen.
   const culling=await page.evaluate(()=>{const a=bloat,r=a.renderer,gl=r.gl;a.start(0xB10A7001);a.screen='fixture';a.audio.ambient(false);const fov=a.settings.fov,shake=a.settings.shake;a.settings.fov=90;a.settings.shake=false;const pl=a.sim.player;
    const hash=()=>{const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);let x=2166136261;for(let i=0;i<px.length;i++)x=Math.imul(x^px[i],16777619);return x>>>0;};
    const out=[];for(const [x,y,yaw] of [[300,0,60],[300,0,45],[300,0,75],[900,0,-60],[1600,0,120],[2500,0,200],[3600,0,-120]]){pl.origin=[x,y,78];pl.prevOrigin=pl.origin.slice();a.clock.reset();a.angles=[0,yaw,0];r.cull=false;a.render(100);const off=hash();r.cull=true;a.render(100);out.push({x,yaw,same:hash()===off});}
    a.settings.fov=fov;a.settings.shake=shake;return out;});
   for(const v of culling)assert(v.same,`${name}: frustum culling changed the frame at x=${v.x}, yaw=${v.yaw}`);
   // Allow bounded extra time for CI capture; other actions retain the 20s default.
   const captureStarted=Date.now();console.log(`CAPTURE ${name} combat screenshot (timeout 60000ms)`);
   try {
     await page.screenshot({path:path.join(root,'test-results',`${name}-combat.png`),timeout:60000});
   } catch(error) {
     console.error(`CAPTURE FAILED ${name} combat screenshot after ${Date.now()-captureStarted}ms`);
     throw error;
   }
   console.log(`CAPTURED ${name} combat screenshot in ${Date.now()-captureStarted}ms`);
   // Select each operation from the actual browser UI and check the
   // offline suspend/restore path including replay history and pointer capture.
   await page.evaluate(()=>bloat.brief());
   for(const i of [1,2,3,4,5,6]){
     console.log('TEST',name,'operation',i+1);
     await page.locator('.operation').nth(i).click();
     await page.waitForFunction(i=>bloat.ready&&bloat.map.index===i,i,{timeout:60000});
     assert.equal(await page.evaluate(()=>bloat.preparation.mode),'worker');
     await page.click('#start');
     await page.waitForFunction(()=>bloat.sim.tick>=5&&document.pointerLockElement);
     assert.equal(await page.evaluate(()=>bloat.sim.stats.shots),0);
     await page.keyboard.down('Tab');
     await page.waitForFunction(()=>bloat.keys.has('Tab'));
     await page.keyboard.up('Tab');
     await page.keyboard.press('Escape');await page.waitForFunction(()=>bloat.screen==='pause');
     assert.equal(await page.evaluate(()=>bloat.renderer.gl.getError()),0);
     if(i===1){
       const digest=await page.evaluate(()=>bloat.sim.digest());
       await page.click('#suspend');
       await page.reload();
       await page.waitForFunction(()=>window.bloat?.ready,null,{timeout:90000});
       assert(await page.evaluate(()=>bloat.settings.tap&&bloat.settings.run),'persist input assists');
       assert.equal(await page.evaluate(()=>bloat.map.index),1,'open the suspended operation on reload');
       await page.click('#continue');
       await page.waitForFunction(()=>bloat.screen==='playing');
       assert.equal(await page.evaluate(()=>bloat.checkpoint.digest),digest);
       await page.keyboard.press('Escape');await page.waitForFunction(()=>bloat.screen==='pause');
     }
     if(i===4){
       await page.click('#pause-inbox');
       assert.match(await page.innerText('#folder'),/Return to Sender/);
       await page.keyboard.press('Escape');await page.waitForFunction(()=>bloat.screen==='pause');
     }
     await page.click('#quit');
   }
   const fallback=await page.evaluate(async()=>{
     const {preparation:jobs,map}=bloat;
     const worker=await jobs.run(map,()=>{});
     jobs.release();
     const real=window.Worker;
     let local;
     try{
       window.Worker=undefined;
       local=await jobs.run(map,()=>{});
     }finally{window.Worker=real;}
     const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
     return {mode:jobs.mode,atlas:equal(local.bake.atlas,worker.bake.atlas),
       pcm:worker.pcm.every((a,i)=>equal(a,local.pcm[i])),faces:worker.bake.faces.length===local.bake.faces.length};
   });
   assert.deepEqual(fallback,{mode:'local',atlas:true,pcm:true,faces:true});
   assert.deepEqual(errors,[],`${name} console/resources`);assert(!requests.some(u=>/^https?:/.test(u)&&!u.startsWith(`http://127.0.0.1:${server.address().port}/`)),'No external runtime requests');
   report.push({mode:name,fallback,browser:await browser.version(),loadMs,requests:requests.length,consoleErrors:errors,replayDigest:replay.digest,performance:perf});console.log('PASS',name,JSON.stringify(report.at(-1)));await page.close();
 }
 fs.writeFileSync(path.join(root,'test-results/browser.json'),JSON.stringify(report,null,2)+'\n');
}finally{if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1;});
