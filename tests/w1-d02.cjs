const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = process.env.PLAYTEST_PAGE || new URL('w1-d02.html', process.env.PLAYTEST_URL || 'http://127.0.0.1:3100/').href;
const fishName = process.env.PLAYTEST_STORAGE_KEY?.endsWith('d03') || url.endsWith('w1-d03.html') ? 'BURBUR' : 'IKAN';

async function instrument(page) {
  await page.route(url, async route => {
    const response = await route.fetch();
    const html = (await response.text()).replace(/^const scenes = (.*);$/m, (_, json) => {
      const scenes = JSON.parse(json).map((source, index) => {
        const marker = index === 1 ? 'start();draw();requestAnimationFrame(loop);' : "draw();g=$('hero')";
        assert(source.includes(marker));
        const hook = `window.probe = {
          read: () => ({x, v, L, R, job: Boolean(job), score, best, life${index === 1 ? '' : ', state'}}),
          setup: code => eval(code)
        };\n`;
        return source.replace(marker, hook + marker);
      });
      return 'const scenes = ' + JSON.stringify(scenes).replaceAll('<', '\\u003c') + ';';
    });
    await route.fulfill({response, body: html});
  });
}

async function run(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
  const cdp = await page.context().newCDPSession(page);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  await page.clock.install();
  await instrument(page);
  await page.goto(url);
  const frame = page.frameLocator('iframe');
  const game = () => page.frames()[1];
  const read = () => game().evaluate(() => probe.read());
  const setup = code => game().evaluate(code => probe.setup(code), code);
  const tick = ms => page.clock.runFor(ms);

  async function trackBusWindows() {
    await game().evaluate(() => {
      const context = document.querySelector('#game').getContext('2d');
      const rectangle = context.rect.bind(context);
      window.busWindows = [];
      context.rect = (x, y, width, height) => {
        if (y === 280 && width === 24 && height === 12) busWindows.push(x);
        rectangle(x, y, width, height);
      };
    });
  }

  const lastBusWindows = () => game().evaluate(() => busWindows.slice(-4));

  async function touchPoint(locator, id) {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    assert(box);
    return {id, x:Math.round(box.x+box.width/2), y:Math.round(box.y+box.height/2)};
  }

  const dispatch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});

  async function hold(locator, ms) {
    await dispatch('touchStart', [await touchPoint(locator, 1)]);
    await tick(ms);
    await dispatch('touchEnd');
  }

  async function verifyDocument(context, locator) {
    await hold(locator, 780);
    const flags = await context.evaluate(() => {
      const element = document.querySelector('h1, header, canvas');
      const style = getComputedStyle(element);
      const cancelled = ['contextmenu','selectstart','dragstart'].every(name =>
        !element.dispatchEvent(new Event(name, {bubbles:true,cancelable:true})));
      return [window.getSelection().toString(), style.userSelect,
        style.webkitTapHighlightColor, style.webkitUserDrag, cancelled];
    });
    assert.deepEqual(flags, ['', 'none', 'rgba(0, 0, 0, 0)', 'none', true]);
  }

  async function cancelInput() {
    const right = await touchPoint(frame.locator('#right'), 1);
    await dispatch('touchStart', [right]);
    await tick(90);
    assert.equal((await read()).R, true);
    await dispatch('touchCancel');
    await tick(90);
    const stopped = await read();
    assert.equal(stopped.R || stopped.L, false);
    await tick(150);
    assert.equal((await read()).x, stopped.x);
  }

  async function scene(name, expected, gain) {
    await page.waitForFunction(name => document.querySelector('iframe').title === name, name);
    await frame.locator('#game').waitFor();
    const actual = await read();
    for (const [key, value] of Object.entries(expected)) assert.equal(actual[key], value, name+' '+key);
    assert.match(await page.locator('#objective').textContent(), new RegExp('TARGET ' + (expected.score + gain)));
  }

  async function lift(destination, expected, gain) {
    const title = 'Elevator to ' + destination;
    await page.waitForFunction(title => document.querySelector('iframe').title === title, title);
    await frame.locator('#game').waitFor();
    assert.equal(await page.locator('#travel').isVisible(), false);
    await verifyDocument(game(), frame.locator('#game'));
    await tick(6250);
    assert.equal(await page.locator('iframe').getAttribute('title'), title);
    await tick(1300);
    await scene(destination, expected, gain);
  }

  await scene('CUO', {score:0,best:0,life:1}, 400);
  await verifyDocument(page, page.locator('body > header'));
  await frame.locator('#start').tap();
  await setup("spawn=100; md=100; hunger=100; items=[]; eggNext=100;");
  await verifyDocument(game(), frame.locator('h1'));

  // Reverse while the original touch is still physically held. Releasing that
  // stale capture must leave the new direction active.
  for (const [direction, opposite, edge, sign] of [['left','right',25,1],['right','left',335,-1],['left','right',25,1],['right','left',335,-1]]) {
    const first = await touchPoint(frame.locator('#'+direction), 1);
    const second = await touchPoint(frame.locator('#'+opposite), 2);
    await dispatch('touchStart', [first]);
    await tick(2300);
    assert.equal((await read()).x, edge);
    assert.equal((await read()).v, 0);
    await tick(700);
    assert.equal((await read()).x, edge);
    await dispatch('touchStart', [first, second]);
    await tick(210);
    assert(sign*((await read()).x-edge) > 8, 'opposite touch leaves edge');
    await dispatch('touchEnd', [first]);
    const reversed = (await read()).x;
    await tick(210);
    assert(sign*((await read()).x-reversed) > 8, 'old release leaves new pointer active');
    await dispatch('touchEnd');
    await tick(150);
    const stopped = await read();
    assert.equal(stopped.v, 0);
    assert.equal(stopped.L || stopped.R, false);
    await tick(120);
    assert.equal((await read()).x, stopped.x);
  }
  await cancelInput();

  for (const [edge, direction, opposite, sign] of [[25,'left','right',1],[335,'right','left',-1]]) {
    await setup(`x=${edge}; protect=0; items=[{k:'report',x,y:315}];`);
    const held = await touchPoint(frame.locator('#'+direction), 1);
    await dispatch('touchStart', [held]);
    await tick(100);
    assert.equal((await read()).job, true);
    await tick(3100);
    assert.equal((await read()).job, false);
    assert.equal((await read()).x, edge);
    assert.equal((await read()).L || (await read()).R, false);
    await dispatch('touchEnd');
    await hold(frame.locator('#'+opposite), 240);
    assert(sign*((await read()).x-edge) > 8, 'work return leaves edge on fresh press');
  }
  console.log('PASS BUG-01: four 3-second corner holds, overlapping touch reversals, release, cancellation, and work return from both boundaries');

  await setup("score=390; best=390; life=2; mode='away'; gift=true; items=[{k:'durian',x,y:315}];");
  await tick(110);
  await lift(fishName, {score:410,best:410,life:2}, 500);
  await setup('hunger=100; spawn=100;');
  await verifyDocument(game(), frame.locator('h1'));
  await cancelInput();
  await setup("job=null; patrolPhase=0; bonus=0; nextBonus=100; spawn=100; score=830; items=[{k:'shell',x,y:340}];");
  await tick(100);
  assert.equal(await page.locator('iframe').getAttribute('title'), fishName);
  assert.equal((await read()).score, 880);
  await setup("job=null; patrolPhase=0; bonus=0; nextBonus=100; spawn=100; score=900; items=[{k:'leaf',x,y:340},{k:'heart',x,y:340}];");
  await tick(100);
  await lift('OYEN', {score:920,best:920,life:3}, 600);
  await setup('hunger=100; spawn=100;');
  await verifyDocument(game(), frame.locator('h1'));
  await cancelInput();
  await setup("score=1480; life=2; items=[]; add('durian',x,y);");
  await tick(100);
  await lift('BOSS', {score:1530,best:1530,life:2}, 800);
  await setup('hunger=100; spawn=100;');
  await verifyDocument(game(), frame.locator('h1'));
  await cancelInput();
  await setup("score=2290; x=100; y=267; grill[0].k=1; grill[0].age=3;");
  await tick(110);
  assert.equal((await read()).state, 'play', 'below the actual-entry target');
  assert.equal((await read()).score, 2310);
  await trackBusWindows();
  await setup('grill[0].k=2; grill[0].age=3;');
  await tick(110);
  assert.equal((await read()).state, 'finale');
  assert.equal(await frame.locator('#score').textContent(), '2360');
  await tick(6000);
  const seats = await lastBusWindows();
  assert.deepEqual(seats, [120, 148, 176, 204]);
  await tick(1000);
  assert((await lastBusWindows()).every((x, i) => x > seats[i]));
  await tick(1200);
  assert.equal((await read()).state, 'won');
  assert.deepEqual(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).seen,
    process.env.PLAYTEST_STORAGE_KEY || (url.endsWith('w1-d03.html') ? 'makanUlar.w1-d03' : 'makanUlar.w1-d02')),
    ['lift-1', 'lift-2', 'lift-3', 'finale']);
  await page.reload();
  await scene('CUO', {score:0,best:2360,life:1}, 400);

  await frame.locator('#start').tap();
  await setup("score=390; mode='away'; gift=true; add('nasi',x,315);");
  await page.locator('#ff').waitFor();
  await page.locator('#ff').tap();
  await tick(4200);
  await scene(fishName, {score:410,best:2360,life:1}, 500);
  await setup("job=null; patrolPhase=0; bonus=0; nextBonus=100; spawn=100; score=900; items=[{k:'leaf',x,y:340}];");
  await page.locator('#skip').waitFor();
  await page.locator('#skip').tap();
  await tick(120);
  await scene('OYEN', {score:920,best:2360,life:1}, 600);
  assert.deepEqual(errors, []);
  console.log('PASS full first-view lifts and bus finale, replay FF and Skip');
  console.log('PASS BUG-02: targets 400/910/1520/2330, scores 410/920/1530/2360, LIFE 2/3/2/2, BEST 2360 after reload');
  console.log('PASS BUG-03: touch long-press and selection, drag, context menu and tap styling in shell, four scenes and three lifts; touch cancellation stops movement in every scene');
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try { await run(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
