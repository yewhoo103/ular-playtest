const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.env.PLAYTEST_PAGE || 'http://127.0.0.1:3131/w1-d02.html';
const d03 = process.env.PLAYTEST_STORAGE_KEY?.endsWith('d03') || url.endsWith('w1-d03.html');
const names = ['CUO', d03 ? 'BURBUR' : 'IKAN', 'OYEN', 'BOSS'];
const ink = "({life, score, watched, acting, exposure, job, x, hunger, notice: " +
  "(typeof notice === 'undefined' ? msg : notice)})";

async function audit(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  const cdp = await page.context().newCDPSession(page);
  await page.route(url, async route => {
    const response = await route.fetch();
    let html = (await response.text()).replace(/^const scenes = (.*);$/m, (_, json) => {
      const scenes = JSON.parse(json).map((source, i) => {
        const marker = i === 1 ? 'start();draw();requestAnimationFrame(loop);' : "draw();g=$('hero')";
        assert(source.includes(marker));
        return source.replace(marker, `window.audit = code => eval(code);
          const auditCanvas = document.querySelector('#game').getContext('2d');
          const auditText = auditCanvas.fillText.bind(auditCanvas);
          window.labels = [];
          auditCanvas.fillText = (text, x, y, ...args) => {
            labels.push({text, x, facing: auditCanvas.getTransform().a});
            auditText(text, x, y, ...args);
          };
          ` + marker);
      });
      return 'const scenes = ' + JSON.stringify(scenes).replaceAll('<', '\\u003c') + ';';
    });
    // Mount one scene at a time so the main relay regression can test real handoffs separately.
    html = html.replace('mount(scenes[0]);\n</script>', `mount(scenes[0]);
      window.auditFloor = floor => {
        index = floor;
        run = {score: 0, life: 3, sound: false};
        mount(scenes[floor]);
      };
    </script>`);
    await route.fulfill({response, body: html});
  });
  await page.goto(url);
  const frame = page.frameLocator('iframe');
  const game = () => page.frames()[1];
  const run = code => game().evaluate(code => audit(code), code);
  const tick = ms => page.clock.runFor(ms);
  const state = () => run(ink);
  const text = async (label, facing) => assert(await game().evaluate(({label, facing}) =>
    labels.some(mark => mark.text.includes(label) && (facing === undefined || mark.facing === facing)),
    {label, facing}), 'Canvas text: ' + label);
  const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type,touchPoints});
  async function point(id, pointer) {
    const button = frame.locator('#'+id);
    await button.scrollIntoViewIfNeeded();
    const b = await button.boundingBox();
    return {id:pointer, x:Math.round(b.x+b.width/2), y:Math.round(b.y+b.height/2)};
  }
  async function capture(name, phase) {
    if(process.env.SCREENSHOT_DIR){
      await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+name+'-'+phase+'.png'});
    }
  }
  async function hold(id, ms) {
    await touch('touchStart', [await point(id, 1)]);
    await tick(ms);
    await touch('touchEnd');
  }

  for (const [i, name] of names.entries()) {
    await page.evaluate(i => auditFloor(i), i);
    await frame.locator('#game').waitFor();
    if (i === 0) await frame.locator('#start').tap();
    await capture(name,'normal');
    const watch = [
      "path.forEach(p=>{p[0]=180;p[1]=205}); x=180; bx=180; by=205; ang=Math.PI/2; mode='patrol'; md=100; mt=0;",
      "patrolCycle=24; patrolPhase=7; watchAt=7; watchLength=10; x=npcPose().bx; nextBonus=100;",
      "x=180; y=315; bx=180; by=215; ang=Math.PI/2; mode='patrol'; md=100; mt=0; watchPause=20; watchNext=100;",
      "x=180; y=345; t=1; partyAt=100; mode='desk'; buds[0]={x:180,y:145,tx:180,ty:145,next:100};",
    ][i];
    const calm = i === 1 ? 'patrolPhase=0; nextBonus=100;' : "mode='desk'; md=100;";
    await run('life=3; spawn=100; hunger=100; items=[]; '+watch+'; labels=[];');
    await tick(60);
    assert.equal((await state()).acting, true, name);
    await text('I VERY BUSY LAH!');
    await text('REPORT', i === 1 ? 1.5 : undefined);
    if (i === 1) {
      await run('dir=-1; labels=[];');
      await tick(60);
      await text('REPORT', 1.5);
    }

    const movement = i === 3 ? 'down' : 'right';
    await touch('touchStart', [await point(movement, 1)]);
    await tick(180);
    const warning = await state();
    assert(warning.exposure > 0 && warning.exposure < .8, name+' warning');
    await touch('touchEnd');
    await tick(70);
    assert.equal((await state()).life, 3);
    assert.equal((await state()).exposure, 0);
    assert((await state()).acting);
    if (i === 3) assert.match(await frame.locator('#msg').textContent(), /GOOD GOOD BOSS!/);
    await run(watch+'; hunger=100; labels=[];'+(i===1?'inv=0;':'protect=lock=0;'));
    if (i < 3) {
      const right = await point('right',1);
      const left = await point('left',2);
      await touch('touchStart',[right]);
      await tick(320);
      await touch('touchStart',[right,left]);
      await touch('touchEnd',[right]);
      await tick(570);
      await touch('touchEnd');
    } else {
      await hold('down', 900);
    }
    const caught = await state();
    assert.equal(caught.life, 2, name+' loses exactly one LIFE');
    assert.match(caught.notice, /KANTOI/, name);
    await capture(name,'kantoi');
    if (i===3) assert.match(await frame.locator('#msg').textContent(), /BOSS KANTOI!/);

    await run(calm+'; hunger=100; items=[]; labels=[];'+(i===1?'inv=0;':'protect=lock=0;foodGap=0;'));
    const from = (await state()).x;
    const hungerBefore = (await state()).hunger;
    await run(i === 1
      ? "items=[{k:'filter',x,y:250}]; bubbles=[{x,y:250,rad:12}];"
      : i === 0 ? "add('report',x,315);" : "add('report',x,y);");
    await tick(120);
    assert((await state()).job, name+' starts work');
    if (i!==1) assert.equal((await state()).job.k, 'report');
    await tick(1050);
    assert((await state()).hunger < hungerBefore - 1);
    await capture(name,'work');
    await text(i === 3 ? 'GOOD GOOD BOSS!' : 'GOOD GOOD!');
    await tick(2000);
    assert.equal((await state()).job, null);
    assert.equal((await state()).x, from);

    if (d03 && i!==1) {
      const stations = [
        [['cloth',58,86,'SWISH'],['books',39,165,'SUSUN']],
        [],
        [['cloth',20,245,'SWISH'],['books',340,245,'SUSUN']],
        [['cloth',40,320,'WASH WASH'],['books',40,150,'ADD CHARCOAL']],
      ][i];
      for(const [item,stationX,stationY,label] of stations){
        await run(`hunger=100; protect=lock=0; foodGap=0; items=[]; labels=[];
          add('${item}',x,${i===0?315:'y'});`);
        await tick(115);
        const work = (await state()).job;
        assert(work && work.k===item && work.tx===stationX && work.ty===stationY);
        await tick(550);
        await text(label);
        await tick(2500);
        assert.equal((await state()).job,null);
        assert.equal((await state()).x,from);
      }
    }

    if (i===0) {
      await run("protect=lock=0; mode='desk'; mt=md; items=[]; labels=[];");
      await tick(80);
      assert.equal(await run('mode'), 'patrol');
      await run("mode='leave'; bx=292; by=79;");
      await tick(450);
      assert.match(await frame.locator('#msg').textContent(), /ULAR BUDDY TIME/);
      await capture(name,'bonus');
      assert(await run('buddy > 0 && fishX < 317'));
      await run("score=0; gift=true; add('nasi',x,315);");
      await tick(100);
      assert.equal((await state()).score, 20);
      await run("mt=md;"); await tick(70);
      assert.equal(await run('mode'), 'return');
      await run("rounds=39; life=1; hunger=.001;");
      await tick(2000);
      await capture(name,'emo');
      await frame.locator('#start').tap();
      await frame.locator('#game').waitFor();
      assert.equal(await run('rounds'),40);
      await frame.locator('#start').tap();
      await run("Math.random=()=>0.1; eggNext=0; labels=[];");
      await tick(120);
      assert.equal(await run('eggKind'), 'miao');
      await text('Miao~');
      // The first random draw schedules the next stunt, followed by chance and variant.
      await run("Math.random=(()=>{let values=[.1,.1,.9,.1];return ()=>values.shift()??.1})(); eggNext=0; labels=[];");
      await tick(110);
      assert.equal(await run('eggKind'), 'food');
      await text('MIAO');
    } else if (i===1) {
      await run("inv=0; items=[{k:'jam',x,y:250}]; bubbles=[{x,y:250,rad:12}]; labels=[];");
      await tick(180);
      assert((await state()).job);
      await text('SAPU SAPU!');
      await tick(2940);
      assert.equal((await state()).job,null);
      assert.match((await state()).notice,/GOOD GOOD/);
      if(d03) {
        await run("patrolPhase=0; inv=0; items=[{k:'report',x,y:250}]; bubbles=[{x,y:250,rad:12}]; labels=[];");
        await tick(180);
        assert.equal((await state()).job.kind,'report');
        await text('REPORT',1.5);
        await tick(2940);
        assert.equal((await state()).job,null);
        assert.match((await state()).notice,/GOOD GOOD/);
      }
      await run('patrolCycle=24; watchAt=24; patrolPhase=17.5; inv=0; labels=[];');
      await tick(70);
      await text(d03 ? 'MAKAN, BURBUR!' : 'MAKAN IKAN!');
      assert.equal((await state()).watched,false);
      await run('nextBonus=t; score=0; labels=[];');
      await tick(90);
      await text('COCONUT BREAK · 2X');
      await capture(name,'bonus');
      await run("items=[{k:'pellet',x,y:340}];");
      await tick(90);
      assert.equal((await state()).score,20);
      await run("score=290; items=[{k:'pellet',x,y:340}];");
      await tick(90);
      assert(await run('cat && catBuddy'));
      assert.match((await state()).notice,/OYEN BUR BUR/);
      await run('bonus=.01;'); await tick(80);
      assert.equal(await run('bonus'),0);
    } else if (i===2) {
      await run("mode='leave'; bx=300; by=225; gift=true; protect=0; yarnClock=100; score=0; items=[]; add('nasi',x,y); labels=[];");
      await tick(110);
      assert.equal((await state()).score,20);
      assert(await run("mode==='away' && partyBubbles.length>0"));
      await capture(name,'bonus');
      await run("gift=true; partyBubbles=[{x,y,age:0}]; labels=[];");
      await tick(100);
      assert.match((await state()).notice,/MIAO BUR BUR/);
      await run('mt=md;'); await tick(80);
      assert.equal(await run('mode'),'return');
    } else {
      await run("protect=lock=0; score=0; partyAt=t; x=100; y=267; grill[0].age=3; grill[0].k=1; labels=[];");
      await tick(110);
      assert.equal((await state()).score,40);
      assert(await run("mode==='away' && serve.length>0"));
      await text('MIDNIGHT CO-WORK · 2X');
      await capture(name,'bonus');
      await run('partyUntil=t;'); await tick(80);
      assert.equal(await run('mode'),'desk');
    }
    if(d03 && i!==0){
      await run('life=1; hunger=.001; items=[]; labels=[];');
      await tick(1900);
      assert.equal((await state()).life,0);
      await text(i===3?'REPORT':'BACK TO WORK LAH...');
      await capture(name,'emo');
      assert(await frame.locator('#start').isVisible());
    }
    console.log('PASS '+name+' — ACT BUSY/REPORT, release, KANTOI, work/GOOD GOOD, bonus and interactions');
  }
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:process.env.PLAYTEST_PAGE?.startsWith('https:')});
    await audit(page);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
