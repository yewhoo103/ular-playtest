const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = process.env.PLAYTEST_PAGE || 'http://127.0.0.1:3133/w1-d03.html';
const profiles = [[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,768],[844,390],[1280,900]];
const sceneNames = ['CUO','BURBUR','OYEN','BOSS'];

async function configure(page, seed) {
  await page.addInitScript(seed => {
    if (window === top) return;
    let state = seed;
    Math.random = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }, seed);
  await page.route(url, async route => {
    const response = await route.fetch();
    let html = (await response.text()).replace(/^const scenes = (.*);$/m, (_, json) => {
      const scenes = JSON.parse(json).map((source, index) => {
        if (index !== 3) return source;
        return source.replace('start();draw();', `
          window.testRooftop = () => ({t, observer, valid: Boolean(buds[observer])});
          const schedule = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = callback => {
            window.requestAnimationFrame = schedule;
            return schedule(() => callback(last - 50));
          };
          start();draw();`);
      });
      return 'const scenes = ' + JSON.stringify(scenes).replaceAll('<', '\\u003c') + ';';
    });
    html = html.replace('mount(scenes[0]);\n</script>', `mount(scenes[0]);
      window.testStage = (stage, elevator) => {
        index = stage;
        run = {score: 0, life: 3, sound: false};
        if (elevator) {
          const departure = document.querySelector('iframe').contentDocument.querySelector('#game');
          showFilm('lift-' + (stage + 1));
          mount(lift,{departure,fromFloor:'01F',toFloor:'02F',cheer:'PANNAI ULAR!',arrival:'JOM!'});
        } else {
          mount(scenes[index]);
        }
      };
    </script>`);
    await route.fulfill({response, body:html});
  });
}

async function fit(page, label, selector) {
  const state = await page.evaluate(selector => {
    const frame = document.querySelector('iframe');
    const documentInFrame = frame.contentDocument;
    const outer = frame.getBoundingClientRect();
    const board = documentInFrame.querySelector('#game').getBoundingClientRect();
    const bounds = [...documentInFrame.querySelectorAll(selector)].map(control => {
      const r = control.getBoundingClientRect();
      return {left: r.left, right: r.right, top: r.top, bottom: r.bottom, height: r.height, width: r.width};
    });
    return {outerHeight: outer.height, outerBottom:outer.bottom, outerWidth:outer.width,
      boardHeight:board.height, boardTop:board.top, boardBottom:board.bottom,
      scroll:document.documentElement.scrollHeight, innerScroll:documentInFrame.documentElement.scrollHeight,
      viewport:innerHeight, bounds};
  }, selector);
  assert(state.scroll <= state.viewport+1 && state.outerBottom <= state.viewport+1, label + ' outer height ' + JSON.stringify(state));
  assert(state.innerScroll <= state.outerHeight+1, label + ' inner height ' + JSON.stringify(state));
  assert(state.boardHeight >= 100 && state.boardTop >= 0 && state.boardBottom <= state.outerHeight+1, label + ' board');
  for (const bounds of state.bounds) {
    assert(bounds.top >= 0 && bounds.bottom <= state.outerHeight+1 && bounds.left >= 0 && bounds.right <= state.outerWidth+1,
      label + ' control fits ' + JSON.stringify(bounds));
    assert(bounds.width >= 44 && bounds.height >= 44, label + ' control size ' + JSON.stringify(bounds));
  }
}

async function exercise(browser, width, height, seed, randomize) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<900});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await configure(page, seed);
  await page.clock.install();
  const cdp = await page.context().newCDPSession(page);
  await page.goto(url);
  const frame = page.frameLocator('iframe');
  let selector = 'header';
  let random = seed;
  for (const [i,name] of sceneNames.entries()) {
    await page.evaluate(i => testStage(i,false),i);
    await frame.locator('#game').waitFor();
    if (i===0) {
      await fit(page,name + ' cover','#start');
      await frame.locator('#start').tap();
    }
    const visibleText = await frame.locator('body').innerText();
    assert(!/\b(?:AH IKAN|IKAN)\b/.test(visibleText),'stale fish display name in '+name);
    if(i===1) {
      assert.match(visibleText,/BURBUR LIFE/);
      assert.match(await page.locator('#objective').textContent(),/BURBUR/);
    }
    selector = '#controls button';
    await fit(page,width+'×'+height+' '+name,selector);
    if (process.env.SCREENSHOT_DIR && width===390 && seed===1) {
      await page.screenshot({path:process.env.SCREENSHOT_DIR+'/'+name+'.png'});
    }
    if (randomize) {
      const buttons = await frame.locator(selector).all();
      for (let j=0;j<14;j++) {
        random = (Math.imul(random,1664525)+1013904223) >>> 0;
        const {x,y,width,height} = await buttons[(random >>> 16)%buttons.length].boundingBox();
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width/2,y:y+height/2}]});
        await page.clock.runFor(90+random%430);
        await cdp.send('Input.dispatchTouchEvent',{type:j%4===0?'touchCancel':'touchEnd',touchPoints:[]});
        await page.clock.runFor(10+random%30);
      }
    }
    if (width===390 && seed===1) {
      await page.setViewportSize({width,height:height-100});
      await fit(page,'browser chrome resize '+name,selector);
      await page.setViewportSize({width,height});
    }
    if (i===3) {
      const bossFrame=page.frames()[1];
      await page.clock.runFor(160);
      const before = await bossFrame.evaluate(()=>testRooftop());
      assert(before.t > 0 && before.valid, 'BOSS continues after older first frame timestamp');
      await page.clock.runFor(1200);
      const after = await bossFrame.evaluate(()=>testRooftop());
      assert(after.t > before.t && after.valid && after.observer >= 0 && after.observer < 3);

    }
  }
  for (let i=0;i<3;i++) {
    await page.evaluate(i => testStage(i,true),i);
    await frame.locator('#game').waitFor();
    await page.clock.runFor(50);
    await fit(page,width+'×'+height+' elevator '+i,'#controls button');
  }
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('PASS '+width+'×'+height+' seed '+seed+' — four scenes, three elevators'+(randomize?', 56 seeded touch actions':''));
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width,height] of profiles) await exercise(browser,width,height,1,true);
    for (const seed of [42,199,773,20261212]) await exercise(browser,390,844,seed,true);
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
