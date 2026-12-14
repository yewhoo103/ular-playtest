const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const tuned=process.env.DOE_ROUND==='04';
const file=tuned?'world-2-doe-04.html':'world-2-doe-03.html';
const url=process.env.PLAYTEST_PAGE||('http://127.0.0.1:'+(tuned?3139:3138)+'/'+file);
const key='makanUlar.world-2-doe-'+(tuned?'04':'03')+'.v1';

function randomTrials(rules,levels){
  let seed=8127;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  return levels.map(level=>{
    let wins=0;
    for(let i=0;i<500;i++){
      const session=rules.create(level,1);
      let steerAt=0,sendAt=0,releaseAt=Infinity;
      while(session.state==='play'){
        if(session.t>=steerAt){rules.steer(session,random()<.5?-1:1);steerAt=session.t+.1+random()*.8;}
        if(session.t>=sendAt){rules.hold(session);releaseAt=session.t+.05+random()*1.15;sendAt=releaseAt+.12+random()*.8;}
        if(session.t>=releaseAt){rules.release(session);releaseAt=Infinity;}
        rules.step(session,.04);
        rules.drain(session);
      }
      if(session.state==='clear')wins++;
    }
    assert(wins<=23,level.id+' random controls rarely win: '+wins);
    return wins;
  });
}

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
        await tick(4300);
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
    await frame.locator('#routes-back').tap();
    await p.reload();
    assert.match(await p.locator('#crew-status').textContent(),/MEH MEH — 咩咩 unlocked/);
    assert.equal(await p.evaluate(()=>localStorage.getItem('makanUlar.w1-d03')),null);
    assert.equal(await p.evaluate(()=>localStorage.getItem('makanUlar.world-2-doe-02.v1')),null);
    assert.deepEqual(failures,[]);
    return mode+' clears four ferry legs, final SCORE '+base+'; persisted unlock/record, retry, input and audio';
  }finally{await p.close();}
}

(async()=>{
  const decode=file=>fs.readFileSync(file,'utf8').match(/^const (?:scenes|lift) = .+;$/gm);
  assert.deepEqual(decode(file),decode('w1-d03-ui.html'));
  const {ferryRules}=await import('../scripts/ferry/rules.mjs');
  const {ferryLevels}=await import('../scripts/ferry/routes.mjs');
  const sample=ferryRules.create(ferryLevels[0],1);
  sample.t=4.2;ferryRules.hold(sample);sample.t=4.8;ferryRules.release(sample);
  assert.equal(sample.points,60);
  ferryRules.release(sample);assert.equal(sample.points,60);
  sample.t=9.1;ferryRules.hold(sample);sample.t=9.4;ferryRules.release(sample);
  assert.equal(sample.points,60);
  if(!tuned)console.log('DOE 03 random-input clears out of 500 per scene: '+randomTrials(ferryRules,ferryLevels).join(' / '));
  const engine=process.env.BROWSER==='webkit'?'webkit':'chromium';
  const b=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{}:{executablePath:process.env.CHROMIUM_PATH});
  try{
    console.log(await browserRun(b,'market',{width:390,height:844},engine));
    if(engine==='chromium'){
      console.log(await browserRun(b,'original',{width:390,height:844},engine));
      console.log(await browserRun(b,'adventure',{width:320,height:568},engine));
    }
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
