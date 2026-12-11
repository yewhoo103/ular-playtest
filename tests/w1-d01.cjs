const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = new URL('w1-d01.html', process.env.PLAYTEST_URL || 'http://127.0.0.1:3000/').href;
const profiles = [
  {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true},
  {viewport: {width: 1280, height: 900}},
];

async function instrument(page) {
  await page.route(url, async route => {
    const response = await route.fetch();
    const html = (await response.text()).replace(/^const scenes = (.*);$/m, (_, json) => {
      const scenes = JSON.parse(json).map((source, index) => {
        const before = index === 1 ? 'start();draw();requestAnimationFrame(loop);' : "draw();g=$('hero')";
        assert(source.includes(before), 'Scene instrumentation marker ' + index);
        const read = index === 1 ? '{score, best, life, x}' : '{score, best, life, x, state}';
        const hook = `window.probe = {read: () => (${read}), setup: code => eval(code)};\n`;
        return source.replace(before, hook + before);
      });
      return 'const scenes = ' + JSON.stringify(scenes).replaceAll('<', '\\u003c') + ';';
    });
    await route.fulfill({response, body: html});
  });
}

async function run(browser, profile) {
  const page = await browser.newPage(profile);
  const errors = [];
  page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
  await page.clock.install();
  // Smoke-test the uninstrumented build before testing deterministic game states.
  await page.goto(url);
  const frame = page.frameLocator('#stage iframe');
  await frame.locator('#start').waitFor();
  assert.equal(await frame.locator('#tilt').count(), 0);
  assert.equal(await frame.locator('#best').textContent(), '0');
  const click = locator => profile.hasTouch ? locator.tap() : locator.click();
  await click(frame.locator('#start'));
  assert.equal(await frame.locator('#cover').isVisible(), false);

  await instrument(page);
  await page.reload();
  const title = () => page.locator('#stage iframe').getAttribute('title');
  const travel = page.locator('#travel');
  const getGame = () => page.frames()[1];
  const read = () => getGame().evaluate(() => probe.read());
  const setup = code => getGame().evaluate(code => probe.setup(code), code);
  const tick = ms => page.clock.runFor(ms);

  async function expectScene(name, state) {
    await page.waitForFunction(name => document.querySelector('iframe').title === name, name);
    await frame.locator('#game').waitFor();
    const actual = await read();
    for (const [key, value] of Object.entries(state)) assert.equal(actual[key], value, name + ' ' + key);
  }

  async function startRun() {
    await expectScene('CUO', {score: 0, life: 1});
    await click(frame.locator('#start'));
  }

  async function fullLift(destination, state) {
    await page.waitForFunction(name => document.querySelector('iframe').title === 'Elevator to ' + name, destination);
    await frame.locator('#game').waitFor();
    assert.equal(await travel.isVisible(), false);
    await tick(7250);
    assert.equal(await title(), 'Elevator to ' + destination);
    await tick(1000);
    await expectScene(destination, state);
  }

  await startRun();
  // Place food into the normal collision path. Existing gameplay computes the points.
  await setup("score=430; best=430; life=2; mode='desk'; items=[{k:'durian',x,y:315}];");
  await tick(60);
  await fullLift('IKAN', {score: 440, best: 440, life: 2});
  await setup("score=490; life=3; items=[{k:'shell',x,y:340}];");
  await tick(60);
  await fullLift('OYEN', {score: 540, best: 540, life: 3});
  await setup("score=590; life=2; add('durian',x,y);");
  await tick(60);
  await fullLift('BOSS', {score: 640, best: 640, life: 2});
  // Verify all four bus windows are rendered and move with the bus after boarding.
  await getGame().evaluate(() => {
    const ctx = document.querySelector('#game').getContext('2d');
    const rect = ctx.rect.bind(ctx);
    window.boarded = [];
    ctx.rect = (x, y, width, height) => {
      if (y === 280 && width === 24 && height === 12) boarded.push(x);
      return rect(x, y, width, height);
    };
  });
  await setup("score=790; best=790; x=100; y=267; grill[0].k=1; grill[0].age=3;");
  await tick(100);
  assert.equal(await frame.locator('#score').textContent(), '810');
  assert.equal(await travel.isVisible(), false);
  await tick(6000);
  const seats = await getGame().evaluate(() => boarded.slice(-4));
  assert.deepEqual(seats, [120, 148, 176, 204]);
  await tick(1000);
  const departure = await getGame().evaluate(() => boarded.slice(-4));
  assert(departure.every((x, i) => x > seats[i]), 'Bus departs with all four characters aboard');
  assert.equal((await read()).state, 'finale');
  await tick(1000);
  assert.equal((await read()).state, 'won');
  assert.match(await frame.locator('#desc').textContent(), /WORLD 1.0/);

  // Reload proves BEST and viewing permissions persist independently of the run.
  await page.reload();
  await expectScene('CUO', {score: 0, best: 810, life: 1});
  await click(frame.locator('#start'));
  await setup("score=430; items=[{k:'durian',x,y:315}];");
  await tick(60);
  assert.equal(await travel.isVisible(), true);
  await click(page.locator('#ff'));
  await tick(4100);
  await expectScene('IKAN', {score: 440, best: 810, life: 1});
  await setup("score=490; items=[{k:'shell',x,y:340}];");
  await tick(60);
  assert.equal(await travel.isVisible(), true);
  await click(page.locator('#skip'));
  await tick(80);
  await expectScene('OYEN', {score: 540, best: 810, life: 1});
  await setup("score=590; add('durian',x,y);");
  await tick(60);
  await click(page.locator('#skip'));
  await tick(80);
  await expectScene('BOSS', {score: 640, best: 810, life: 1});
  await setup("score=790; x=100; y=267; grill[0].k=1; grill[0].age=3;");
  await tick(60);
  await click(page.locator('#skip'));
  await tick(80);
  assert.equal((await read()).state, 'won');
  await click(frame.locator('#start'));
  await startRun();
  await setup('hunger=.01');
  await tick(1900);
  assert.equal((await read()).life, 0);
  assert.equal((await read()).state, 'over');
  assert.equal(await title(), 'CUO');
  await click(frame.locator('#start'));
  await expectScene('CUO', {score: 0, best: 810, life: 1});
  assert.deepEqual(errors, []);
  console.log('PASS W1-D01 ' + profile.viewport.width + 'px: 440 → 540 → 640 → 810; LIFE 2 → 3 → 2 → 2; BEST persistence; three full lifts; four bus seats; FF, Skip and retry');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const profile of profiles) await run(browser, profile);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
