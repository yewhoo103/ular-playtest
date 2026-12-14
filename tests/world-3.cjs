const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const tuned=true;
const url=process.env.PLAYTEST_PAGE||'http://127.0.0.1:3140/world-3-family-radio.html';
const key='makanUlar.world-3-five-scene.v1';

async function browserRun(browser,mode,viewport,engine){
  const p=await browser.newPage({viewport,hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
  const failures=[];
  p.on('pageerror',error=>failures.push(error.message));
  const cdp=engine==='chromium'?await p.context().newCDPSession(p):null;
  try{
    const clockStart=new Date();
    await p.clock.install({time:clockStart});
    if(tuned&&mode==='market')await p.clock.pauseAt(new Date(clockStart.getTime()+1000));
    await p.route(url,async route=>{
      const r=await route.fetch();
      let html=await r.text();
      html=html.replace(/^const riverFrame=(.*);$/m,(_,json)=>{
        const source=JSON.parse(json).replace('requestAnimationFrame(frame);\n</script>',
          'window.inspectRiver=()=>({session,phase,banked,best,film,audio:Boolean(audio),beats:typeof beats==="undefined"?0:beats});requestAnimationFrame(frame);\n</script>');
        return 'const riverFrame='+JSON.stringify(source).replaceAll('<','\\u003c')+';';
      });
      html=html.replace(/^const scenes = (.*);$/m,(_,json)=>{
        const scenes=JSON.parse(json).map((s,i)=>{
          const mark=i===1?'start();draw();requestAnimationFrame(loop);':"draw();g=$('hero')";
          return s.replace(mark,'window.probe=code=>eval(code);'+mark);
        });
        return 'const scenes = '+JSON.stringify(scenes).replaceAll('<','\\u003c')+';';
      });
      html=html.replace(/^const radioFrame=(.*);$/m,(_,json)=>{
        const source=JSON.parse(json).replace('animation=requestAnimationFrame(draw);\n</script>',
          'window.inspectRadio=()=>({run,phase,banked,film,audio:Boolean(audio)});animation=requestAnimationFrame(draw);\n</script>');
        return 'const radioFrame='+JSON.stringify(source).replaceAll('<','\\u003c')+';';
      });
      await route.fulfill({response:r,body:html});
    });
    await p.goto(url);
    const frame=p.frameLocator('iframe');
    const tick=ms=>p.clock.runFor(ms);
    await p.locator('[data-mode='+mode+']').tap();
    const current=()=>p.locator('iframe').getAttribute('title');
    const saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const inspect=()=>p.frames()[1].evaluate(()=>inspectRiver());
    const shot=async name=>{
      if(process.env.SCREENSHOT_DIR&&mode==='market')await p.screenshot({path:process.env.SCREENSHOT_DIR+'/'+name+'.png'});
    };
    const target=async(title,control='#start')=>{
      await p.waitForFunction(title=>document.querySelector('iframe')?.title===title,title);
      await frame.locator(control).waitFor();
      if(tuned)await tick(40);
    };
    let base=0,initialLife=1;
    if(mode!=='market'){
      const w1=code=>p.frames()[1].evaluate(code=>probe(code),code);
      await frame.locator('#start').tap();
      for(const [name,fixture] of [
        ['BURBUR',"mode='away';score=390;life=2;items=[{k:'nasi',x,y:315}];"],
        ['OYEN',"patrolPhase=0;nextBonus=100;score=900;items=[{k:'leaf',x,y:340}];"],
        ['BOSS',"mode='desk';score=1490;items=[];add('durian',x,y);"],
      ]){
        await w1(fixture);await tick(150);
        await target('Elevator to '+name,'#game');
        await tick(8350);await target(name,'#game');
      }
      await w1("score=2320;x=100;y=267;grill[0].age=3;grill[0].k=2;");
      await tick(150);
      assert.equal(await w1('state'),'finale');
      await tick(7050);
      assert.equal(await current(),'BOSS');
      await tick(1400);
      if(mode==='original'){
        assert.equal(await w1('state'),'won');
        assert.equal((await saved()).riverRecords.mehMeh,undefined);
        assert.deepEqual(failures,[]);
        return 'W1 only: all lifts and full bus finale preserved';
      }
      base=2370;initialLife=2;
    }

    await target('Kampung Jetty');
    assert.equal(await frame.locator('#score').textContent(),String(base));
    assert.equal((await inspect()).phase,'ready');
    // Real CDP touch for Chromium. WebKit exercises the same pointer path via mouse press/release.
    const holdSend=async(down,cancel=false)=>{
      const btn=frame.locator('#send');
      if(cdp){
        const point=await btn.boundingBox();
        await cdp.send('Input.dispatchTouchEvent',{
          type:down?'touchStart':cancel?'touchCancel':'touchEnd',
          touchPoints:down?[{x:point.x+point.width/2,y:point.y+point.height/2}]:[],
        });
      }else if(down){
        const box=await btn.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
      }else await p.mouse.up();
    };

    async function at(time){
      const now=(await inspect()).session.t;
      if(time>now)await tick(Math.round((time-now)*1000));
    }
    async function toLane(lane){
      let active=(await inspect()).session.lane;
      while(active!==lane){
        await frame.locator('#'+(active<lane?'right':'left')).tap();
        active+=(active<lane?1:-1);
      }
    }
    async function clearStage(i){
      await frame.locator('#start').tap();
      const initial=(await inspect()).session;
      for(const dock of initial.docks){
        for(const log of initial.logs){
          const now=(await inspect()).session;
          if(log.at<=now.t||log.at>=dock.at-.85)continue;
          await at(log.at-.45);
          if((await inspect()).session.lane===log.lane)await toLane(log.lane===0?1:0);
          await at(log.at+.10);
        }
        await toLane(tuned&&dock.alt!==null?dock.alt:dock.lane);
        await at(dock.at-.62);
        await holdSend(true);
        const held=(await inspect()).session.charge;
        assert(held!==null,initial.level.id+' SEND pointer not active');
        await at(Math.max(dock.at,held+.61));
        if(i===0&&dock.at===4.8)await shot('w2-live-0');
        await holdSend(false);
        await tick(75);
        const checked=(await inspect()).session.docks.find(other=>other.at===dock.at);
        assert.equal(checked.status,'hit',initial.level.id+' dock '+dock.at+' release at '+(await inspect()).session.t);
        if(tuned&&i===0&&dock.bonus){
          assert((await inspect()).session.partyUsed,'first express completes the four-Buddy chain');
          await tick(340);
          assert((await inspect()).beats>0,'DJ motif started');
          await shot('team-fever');
        }
        if(dock===initial.docks[1])await shot('w2-live-'+i);
        assert(!(await saved())?.riverRecords?.mehMeh);
      }
      await at(initial.docks.at(-1).at+initial.level.window+.8);
      const result=await inspect();
      assert.equal(result.session.state,'clear');
      assert.equal(result.banked,base+result.session.points);
      if(i<3){
        assert.equal(result.phase,'land');
        await shot('w2-transition-'+i);
        await tick(2650);
      }else{
        assert.equal(result.phase,'finale');
        await tick(mode==='adventure'?4200:4300);
        assert((await saved()).riverRecords.mehMeh);
        await shot('w2-finale');
      }
      return result;
    }

    if(mode==='market'){
      await frame.locator('#start').tap();
      const before=await frame.locator('#game').evaluate(canvas=>canvas.toDataURL());
      await tick(290);
      assert.notEqual(await frame.locator('#game').evaluate(canvas=>canvas.toDataURL()),before);
      await holdSend(true);
      await tick(100);
      await holdSend(false,true);
      assert.equal((await inspect()).session.points,0);
      await tick(18000);
      assert.equal((await inspect()).phase,'retry');
      if(tuned){
        assert.match(await frame.locator('#notice').textContent(),/Two docks in a row! −1 LIFE/);
        assert.equal(await frame.locator('#life').textContent(),'0');
        await shot('miss-life');
      }
      assert(!(await saved())?.riverRecords?.mehMeh);
    }
    let record;
    for(const [i,name] of ['Kampung Jetty','Pasar Apung','Batu Gorge','Lantern Harbour'].entries()){
      await target(name);
      const layout=await p.evaluate(()=>{
        const el=document.querySelector('iframe'),d=el.contentDocument;
        return document.documentElement.scrollHeight<=innerHeight
          && [...d.querySelectorAll('#left,#right,#send')].every(b=>b.offsetHeight>=44&&b.getBoundingClientRect().bottom<=el.clientHeight+1);
      });
      assert(layout,name+' controls fit');
      assert.equal(await frame.locator('#score').textContent(),String(base));
      record=await clearStage(i);
      if(i===0)assert.equal(record.audio,true);
      base=record.banked;
    }
    assert(record.session.life>=initialLife);
    assert.equal((await saved()).riverRecords[mode].best,base);
    if(tuned){
      const awards=(await saved()).riverRecords.achievements[mode];
      assert(awards.bestCombo>=5);
      assert(awards.perfectRoutes.length>0);
    }
    if(mode==='adventure'){
      await tick(1050);
    }else{
      await frame.locator('#routes-back').tap();
      await p.reload();
      assert.match(await p.locator('#crew-status').textContent(),/MEH MEH — 咩咩 unlocked/);
      assert.equal(await p.locator('[data-mode=radio]').isEnabled(),true);
      return 'W2 direct cleared, unlock persists and enables W3 Direct';
    }

    const {radioStages}=await import('../scripts/radio/tracks.mjs');
    await target(radioStages[0].name);
    await p.clock.pauseAt(new Date(clockStart.getTime()+86400000));
    const radio=()=>p.frames()[1].evaluate(()=>inspectRadio());
    let life=record.session.life;
    const ids=['left','send','right'];
    async function pad(index,down){
      const point=await frame.locator('#'+ids[index]).boundingBox();
      assert(point.height>=44);
      await cdp.send('Input.dispatchTouchEvent',{
        type:down?'touchStart':'touchEnd',
        touchPoints:down?[{x:point.x+point.width/2,y:point.y+point.height/2}]:[],
      });
    }
    async function cue(time){
      const now=(await radio()).run.t;
      if(time>now)await tick(Math.round((time-now)*1000));
    }
    assert.equal(await frame.locator('#score').textContent(),String(base));
    await frame.locator('#start').tap();
    await tick(11000);
    assert.equal((await radio()).phase,'retry');
    assert.equal((await saved()).radioRecords.adventure,undefined);
    const sets=[];
    for(const [i,stage] of radioStages.entries()){
      await target(stage.name);
      assert.equal(await frame.locator('#score').textContent(),String(base));
      assert.equal((await frame.locator('#life').textContent()).split('♥').length-1,i===0?0:life);
      await frame.locator('#start').tap();
      assert.equal((await radio()).run.life,life);
      const initial=(await radio()).run;
      for(const [j,note] of initial.notes.entries()){
        if(j===4){
          await tick(25);
          await frame.locator('#echo').tap();
        }
        await cue(note.at);
        await pad(note.pad,true);
        if(note.end)await cue(note.end);
        await pad(note.pad,false);
        const played=(await radio()).run.notes[j];
        assert.equal(played.status,'hit',stage.id+' cue '+j+' at '+(await radio()).run.t);
        if(j===3&&process.env.SCREENSHOT_DIR){
          await p.screenshot({path:process.env.SCREENSHOT_DIR+'/radio-'+i+'.png'});
        }
      }
      await cue((initial.notes.at(-1).end||initial.notes.at(-1).at)+.9);
      const result=await radio();
      assert.equal(result.phase,i===4?'finale':'stage');
      assert.equal(result.run.ace,true);
      assert.equal(result.run.echoUsed,true);
      assert.equal(result.audio,true);
      assert.equal(result.banked,base+result.run.points);
      life=result.run.life;base=result.banked;sets.push(result.run.points);
      if(i<4){
        if(i===2&&process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/radio-transition.png'});
        await tick(2650);
      }
    }
    await tick(3950);
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/radio-finale.png'});
    assert.deepEqual((await saved()).radioRecords.adventure,{count:1,best:base,aceSets:radioStages.map(stage=>stage.id),bestCombo:24});
    await frame.locator('#routes-back').tap();
    await p.clock.resume();
    await p.reload();
    assert.equal(await p.locator('[data-mode=radio]').isEnabled(),true);
    await p.locator('[data-mode=radio]').tap();
    await target(radioStages[0].name);
    assert.equal(await frame.locator('#score').textContent(),'0');
    assert.equal(await p.evaluate(()=>localStorage.getItem('makanUlar.world-2-doe-04.v1')),null);
    assert.deepEqual(failures,[]);
    return 'Full Adventure: 13 scenes, five radio sets '+sets.join('/')+', final SCORE '+base+', LIFE '+life+'; direct unlock, retry, ECHO, audio and isolated save verified';
  }finally{await p.close();}
}

(async()=>{
  const embedded=file=>fs.readFileSync(file,'utf8').match(/^const (?:scenes|lift) = .+;$/gm);
  assert.deepEqual(embedded('world-3-family-radio.html'),embedded('w1-d03-ui.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
  try{
    for(const mode of process.env.MODE?[process.env.MODE]:['original','market','adventure']){
      console.log(await browserRun(browser,mode,{width:mode==='adventure'?320:390,height:mode==='adventure'?568:844},'chromium'));
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
