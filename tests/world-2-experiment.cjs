const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');

const url = process.env.PLAYTEST_PAGE || 'http://127.0.0.1:3136/world-2-experiment.html';
const title = i => ['CUO','BURBUR','OYEN','BOSS'][i];
const oldKey = 'makanUlar.w1-d03';
const newKey = 'makanUlar.world-2-experiment.v1';
const indicator = name => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const sceneDocuments = path => JSON.parse(/^const scenes = (.*);$/m.exec(fs.readFileSync(path,'utf8'))[1]);

async function runMode(browser, mode) {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  try {
    await page.clock.install();
    await page.addInitScript(key => {
      if(window===top){
        localStorage.setItem(key, JSON.stringify({best:9999,cuoRounds:77,seen:['finale']}));
      }
    }, oldKey);
    await page.route(url, async route=>{
      const response = await route.fetch();
      const html=(await response.text()).replace(/^const scenes = (.*);$/m, (_,data) => {
        const scenes=JSON.parse(data).map((source,index)=>{
          const marker=index===1 ? 'start();draw();requestAnimationFrame(loop);' : "draw();g=$('hero')";
          assert(source.includes(marker));
          const probe=`window.inspectRun=code=>eval(code);\n`;
          return source.replace(marker,probe+marker);
        });
        return 'const scenes = '+JSON.stringify(scenes).replaceAll('<','\\u003c')+';';
      });
      await route.fulfill({response,body:html});
    });
    await page.goto(url);
    const frame=page.frameLocator('iframe');
    const inspect=code=>page.frames()[1].evaluate(code=>inspectRun(code),code);
    const tick=ms=>page.clock.runFor(ms);
    const current=()=>page.locator('iframe').getAttribute('title');
    const movieButtons=page.locator('#travel');

    async function waitScene(name,score,life,target){
      await page.waitForFunction(name=>document.querySelector('iframe')?.title===name,name);
      await frame.locator('#game').waitFor();
      assert.deepEqual(await inspect('({score,life})'),{score,life});
      assert.match(await page.locator('#objective').textContent(),indicator('TARGET '+target));
      const fits = await page.evaluate(()=>{
        const el=document.querySelector('iframe');
        return [...el.contentDocument.querySelectorAll('#controls button')].every(b=>{
          const r=b.getBoundingClientRect();
          return r.height>=44 && r.width>=44 && r.bottom<=el.clientHeight;
        }) && document.documentElement.scrollHeight<=innerHeight;
      });
      assert(fits,name+' fits touch viewport');
    }

    async function lift(name,score,life,target){
      await page.waitForFunction(name=>document.querySelector('iframe')?.title==='Elevator to '+name,name);
      await frame.locator('#game').waitFor();
      assert.equal(await movieButtons.isVisible(),false);
      await tick(7100);
      assert.equal(await current(),'Elevator to '+name);
      await tick(1300);
      await waitScene(name,score,life,target);
    }

    async function start(){
      await frame.locator('#start').tap();
      assert.equal(await frame.locator('#cover').isVisible(),false);
    }

    async function touchMove(button, axis, sign){
      const cdp=await page.context().newCDPSession(page);
      const b=await frame.locator('#'+button).boundingBox();
      const before=await inspect(axis);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      await tick(140);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
      assert(sign*(await inspect(axis)-before)>5);
      const stopped=await inspect(axis);
      await tick(140);
      assert.equal(await inspect(axis),stopped);
      await cdp.detach();
    }

    async function clearCuO(score,life,value=10){
      await inspect(`score=${score};life=${life};mode='${value===20?'away':'desk'}';gift=true;items=[{k:'nasi',x,y:315}];`);
      await tick(130);
    }
    await page.locator('[data-mode="'+mode+'"]').tap();
    let carried=0;
    if(mode!=='market'){
      await waitScene(title(0),0,1,400);
      assert.equal(await frame.locator('#best').textContent(),'0');
      await start();
      await clearCuO(390,2,20);
      await lift(title(1),410,2,910);
      await inspect("score=900;patrolPhase=0;nextBonus=100;items=[{k:'leaf',x,y:340}];");
      await tick(130);
      await lift(title(2),920,2,1520);
      await inspect("score=1490;mode='desk';items=[];add('durian',x,y);");
      await tick(130);
      await lift(title(3),1540,2,2340);
      await inspect("score=2320;x=100;y=267;grill[0].age=3;grill[0].k=2;");
      await tick(110);
      assert.equal(await inspect('state'),'finale');
      assert.equal(await inspect('score'),2370);
      await tick(7080);
      assert.equal(await current(),'BOSS');
      assert.equal(await inspect('state'),'finale');
      await tick(1300);
      carried=2370;
      if(mode==='original'){
        assert.equal(await current(),'BOSS');
        assert.equal(await inspect('state'),'won');
        assert.match(await frame.locator('#desc').textContent(),/WORLD 1.0/);
        await frame.locator('#start').tap();
        await waitScene(title(0),0,1,400);
      }
    }
    if(mode!=='original'){
      const first='CUO · Rainy Pasar';
      const second='BURBUR · Longkang';
      const last='BOSS · Balik Rally';
      const life=mode==='adventure'?2:1;
      await waitScene(first,carried,life,carried+180);
      await start();
      assert.deepEqual(await inspect('({score,life})'),{score:carried,life});
      if(mode==='market') await touchMove('left','x',-1);
      await inspect('life=1;hunger=.001;');
      await tick(2100);
      assert.equal(await inspect('life'),0);
      await frame.locator('#start').tap();
      await waitScene(first,carried,life,carried+180);
      await start();
      await clearCuO(carried+170,life,20);
      await lift(second,carried+190,life,carried+410);
      // Bubble capture chain awards 15 on the third food. Scoring comes from the actual pickup loop.
      await inspect("score+=170;patrolPhase=0;nextBonus=100;items=Array.from({length:3},()=>({x,y:340,k:'pellet',captured:true}));");
      await tick(100);
      assert.equal(await inspect('score'),carried+405);
      assert.equal(await current(),second);
      await inspect("items=[{x,y:340,k:'leaf'}];");
      await tick(100);
      await lift(last,carried+425,life,carried+735);
      if(mode==='market') await touchMove('up','y',-1);
      await inspect('x=100;y=267;grill[0].age=3;grill[0].k=1;');
      await tick(90);
      assert.equal(await inspect('score'),carried+445);
      await inspect('x=180;y=267;grill[1].age=3;grill[1].k=1;');
      await tick(90);
      assert.equal(await inspect('score'),carried+475);
      await inspect('score+=250;grill[1].age=3;grill[1].k=1;');
      await tick(90);
      assert.equal(await inspect('state'),'finale');
      await tick(8350);
      assert.equal(await inspect('state'),'won');
      assert.match(await frame.locator('#desc').textContent(),/NIGHT MARKET COMPLETE/);
      const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),newKey);
      assert.equal(saved.bestByMode[mode],carried+745);
      assert(saved.seen.includes('market-finale'));
    }

    const w1=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),oldKey);
    assert.deepEqual(w1,{best:9999,cuoRounds:77,seen:['finale']});
    await page.locator('#routes-button').tap();
    assert.equal(await page.locator('[data-mode]').count(),3);
    assert.deepEqual(errors,[]);
    console.log('PASS integrated '+mode+' route — continuity, full films, retry, touch and isolated saves');
  }finally{await page.close();}
}

(async()=>{
  assert.deepEqual(sceneDocuments('world-2-experiment.html'),sceneDocuments('w1-d03-ui.html'));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{for(const mode of ['original','market','adventure'])await runMode(browser,mode);}
  finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
