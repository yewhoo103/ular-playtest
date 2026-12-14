const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const pageURL=process.env.PLAYTEST_PAGE||'http://127.0.0.1:3137/world-2-doe-02.html';
const key='makanUlar.world-2-doe-02.v1';
const legacy='makanUlar.w1-d03';
const previous='makanUlar.world-2-experiment.v1';
const documents=path=>JSON.parse(/^const scenes = (.*);$/m.exec(fs.readFileSync(path,'utf8'))[1]);

async function solve(frame, level, engine, optional) {
  const tiles=engine.prepare(level);
  for(const [i,t] of tiles.entries()){
    if(t.type==='valve'&&optional)await frame.locator('.tile').nth(i).tap();
    let mask=t.mask;
    while(mask!==t.solution){
      await frame.locator('.tile').nth(i).tap();
      mask=engine.rotate(mask);
    }
  }
}
async function save(page) {return page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);}
const stateSeed={best:7410,seen:['finale']};

async function direct(browser,levels,engine,viewport,full) {
  const p=await browser.newPage({viewport,hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.addInitScript(({legacy,previous,stateSeed})=>{
      if(top===window){localStorage.setItem(legacy,JSON.stringify(stateSeed));localStorage.setItem(previous,JSON.stringify(stateSeed));}
    },{legacy,previous,stateSeed});
    await p.goto(pageURL);
    await p.locator('[data-mode=market]').tap();
    const f=p.frameLocator('iframe');
    await f.locator('#board').waitFor();
    assert.equal(await f.locator('#score').textContent(),'0');
    for(let i=0;i<levels.length;i++){
      const spec=levels[i];
        await p.waitForFunction(name=>document.querySelector('iframe').contentDocument.querySelector('#scene')?.textContent===name,spec.name);
      const fit=await p.evaluate(()=>{
        const frame=document.querySelector('iframe'),d=frame.contentDocument;
        return [...d.querySelectorAll('#board,#pressure,#hint,#preview,.head,.guide')].every(e=>{
          const r=e.getBoundingClientRect();return r.bottom<=frame.clientHeight+1&&r.left>=0&&r.right<=frame.clientWidth+1;
        })&&[...d.querySelectorAll('.tile')].every(b=>b.offsetWidth>=44&&b.offsetHeight>=44);
      });
      assert(fit,spec.name+' fits '+JSON.stringify(viewport));
      assert(!(await save(p))?.completions?.kapas);
      if(!full){
        await p.locator('#routes-button').tap();
        break;
      }
      if(i===0){
        await f.locator('#hint').tap();
        assert.equal(await f.locator('[data-marked=true]').count(),1);
        await f.locator('#preview').tap();
        assert.equal(await f.locator('#live').textContent(),'1');
        await f.locator('#pressure').tap();
        assert.equal(await f.locator('#live').textContent(),'0');
        assert(await f.locator('#pressure').isDisabled());
        assert(!(await save(p))?.completions?.kapas);
        await f.locator('#retry').tap();
        assert.equal(await f.locator('#live').textContent(),'1');
      }
      await solve(f,spec,engine,i!==1);
      await f.locator('#pressure').tap();
      assert(await f.locator('#pressure').isDisabled());
      const expected=[100,220,395,595][i];
      assert.equal(await f.locator('#score').textContent(),String(expected));
      assert.equal(await f.locator('#best').textContent(),String(expected));
      assert.match(await f.locator('#feedback').textContent(),/\+\d+/);
      assert.equal(Boolean((await save(p)).completions.kapas),i===3);
      if(i===3)assert.match(await f.locator('#number').textContent(),/KAPAS UNLOCKED/);
      await f.locator('#next').tap();
    }
    if(full){
      await p.reload();
      assert.match(await p.locator('#crew-status').textContent(),/Kapas unlocked for World 3.0/);
      const persisted=await save(p);
      assert.deepEqual(persisted.completions.market,{count:1,best:595});
      assert.equal(persisted.bestByMode.market,595);
      await p.locator('[data-mode=market]').tap();
      assert.equal(await f.locator('#score').textContent(),'0');
      assert.equal(await f.locator('#best').textContent(),'595');
    }
    for(const old of [legacy,previous])
      assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)),old),stateSeed);
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
}

async function adventure(browser, levels, engine, mode){
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  try{
    await p.clock.install();
    await p.route(pageURL,async route=>{
      const r=await route.fetch();
      const html=(await r.text()).replace(/^const scenes = (.*);$/m,(_,json)=>{
        const scenes=JSON.parse(json).map((s,i)=>{
          const mark=i===1?'start();draw();requestAnimationFrame(loop);':"draw();g=$('hero')";
          return s.replace(mark,'window.probe=code=>eval(code);'+mark);
        });
        return 'const scenes = '+JSON.stringify(scenes).replaceAll('<','\\u003c')+';';
      });
      await route.fulfill({response:r,body:html});
    });
    await p.goto(pageURL);
    await p.locator('[data-mode='+mode+']').tap();
    const f=p.frameLocator('iframe');
    const run=code=>p.frames()[1].evaluate(code=>probe(code),code);
    const tick=ms=>p.clock.runFor(ms);
    const wait=async(title,locator='#game')=>{
      await p.waitForFunction(title=>document.querySelector('iframe')?.title===title,title);
      await f.locator(locator).waitFor();
    };
    await f.locator('#start').tap();
    for(const [i,[name,score,fixture]] of [
      ['BURBUR',410,"mode='away';score=390;life=2;items=[{k:'nasi',x,y:315}];"],
      ['OYEN',920,"patrolPhase=0;nextBonus=100;score=900;items=[{k:'leaf',x,y:340}];"],
      ['BOSS',1540,"mode='desk';score=1490;items=[];add('durian',x,y);"],
    ].entries()){
      await run(fixture);await tick(120);
      await wait('Elevator to '+name);
      assert(!(await p.locator('#travel').isVisible()));
      await tick(8250);
      await wait(name);
      assert.deepEqual(await run('({score,life})'),{score,life:2});
    }
    await run("score=2320;x=100;y=267;grill[0].age=3;grill[0].k=2;");
    await tick(120);
    assert.equal(await run('state'),'finale');
    await tick(7100);
    assert.equal(await run('state'),'finale');
    await tick(1300);
    if(mode==='adventure'){
      await wait(levels[0].name,'#board');
      assert.equal(await f.locator('#score').textContent(),'2370');
      assert.equal(await f.locator('#live').textContent(),'2');
      await f.locator('#pressure').tap();
      assert.equal(await f.locator('#live').textContent(),'1');
      for(const [i,level] of levels.entries()){
        await solve(f,level,engine,true);
        await f.locator('#pressure').tap();
        assert.equal(await f.locator('#live').textContent(),'1');
        assert.equal(await f.locator('#score').textContent(),String([2470,2620,2795,2995][i]));
        assert.equal(Boolean((await save(p)).completions.kapas),i===3);
        await f.locator('#next').tap();
      }
      assert.match(await p.locator('#crew-status').textContent(),/Kapas unlocked/);
    }else{
      assert.equal(await run('state'),'won');
      assert.match(await f.locator('#desc').textContent(),/WORLD 1.0/);
      assert(!(await save(p)).completions.kapas);
      await f.locator('#start').tap();
      await wait('CUO');
      assert.deepEqual(await run('({score,life})'),{score:0,life:1});
    }
    assert.deepEqual(errors,[]);
  }finally{await p.close();}
}

(async()=>{
  assert.deepEqual(documents('world-2-doe-02.html'),documents('w1-d03-ui.html'));
  const lift=path=>/^const lift = (.*);$/m.exec(fs.readFileSync(path,'utf8'))[1];
  assert.equal(lift('world-2-doe-02.html'),lift('w1-d03-ui.html'));
  const {levels}=await import('../scripts/longkang/levels.mjs');
  const {flowEngine}=await import('../scripts/longkang/flow.mjs');
  for(const level of levels) {
    const board=flowEngine.prepare(level);
    assert(flowEngine.inspect(board,level.size).drains<level.drains.length);
    for(const t of board){t.mask=t.solution;}
    assert.deepEqual(flowEngine.inspect(board,level.size).drains,level.drains.length);
    assert.equal(flowEngine.inspect(board,level.size).pot,false);
    for(const t of board)t.open=true;
    const flow=flowEngine.inspect(board,level.size);
    assert.equal(flow.leaks.size,0);
    assert.equal(flow.pot,Boolean(level.optional));
  }
  const webkitOnly=process.env.BROWSER==='webkit';
  const browser=await (webkitOnly?webkit:chromium).launch(webkitOnly?{}:{executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:768,height:1024}]){
      await direct(browser,levels,flowEngine,viewport,true);
      console.log('PASS all four boards, retries, bonuses and persisted unlock at '+viewport.width+'×'+viewport.height);
    }
    if(!webkitOnly){
      await adventure(browser,levels,flowEngine,'original');
      await adventure(browser,levels,flowEngine,'adventure');
      console.log('PASS original ending + 7/8 cutscene timing and full Adventure with SCORE/LIFE through all eight scenes');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
