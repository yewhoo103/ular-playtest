const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.env.PLAYTEST_PAGE || 'http://127.0.0.1:3134/w1-d03.html';
const floors = ['CUO','BURBUR','OYEN','BOSS'];
const gains = [400,500,600,800];

async function relay(browser, seed) {
  const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    await page.route(url, async route => {
      const response = await route.fetch();
      const html = (await response.text()).replace(/^const scenes = (.*);$/m, (_, json) => {
        const scenes = JSON.parse(json).map((source, i) => {
          const marker = i===1 ? 'start();draw();requestAnimationFrame(loop);' : "draw();g=$('hero')";
          assert(source.includes(marker));
          if(i===0) source=source.replace('spawn=.6;', 'spawn=10000;');
          if(i===1) source=source.replace('spawn=0;shot=0;', 'spawn=10000;shot=0;');
          return source.replace(marker, 'window.fixture = (code, food) => eval(code);\n'+marker);
        });
        return 'const scenes = '+JSON.stringify(scenes).replaceAll('<','\\u003c')+';';
      });
      await route.fulfill({response,body:html});
    });
    await page.goto(url);
    const frame = page.frameLocator('iframe');
    const run = (code, food) => page.frames()[1].evaluate(({code,food}) => fixture(code,food), {code,food});
    await frame.locator('#start').tap();
    let total = 0;
    let entryLife = 1;
    const totals = [];
    let random = seed;
    for (const [i,name] of floors.entries()) {
      await frame.locator('#game').waitFor();
      assert.equal(await run('score'),total);
      assert.equal(await run('life'),entryLife);
      assert.match(await page.locator('#objective').textContent(),new RegExp('TARGET '+(total+gains[i])));
      await run(i===1 ? 'patrolCycle=10000; patrolPhase=0; nextBonus=10000; spawn=10000;'
        : "mode='desk'; md=10000; spawn=10000; "+(i===3?'partyAt=10000;':''));
      for (let attempt=0;attempt<95;attempt++) {
        const stage = await page.locator('iframe').getAttribute('title');
        if (stage!==name || (i===3 && await run("state==='finale'"))) break;
        random = (Math.imul(random,1664525)+1013904223) >>> 0;
        const food = (random >>> 16)%3;
        await run([
          "items=[{k:['nasi','satay','durian'][food],x,y:315}]",
          "items=[{k:['pellet','leaf','shell'][food],x,y:340}]",
          "items=[{k:['nasi','satay','durian'][food],x,y,age:0,ttl:4}]",
          "x=100;y=267;grill[0].k=food;grill[0].age=3",
        ][i],food);
        await page.clock.runFor(65);
      }
      if (i<3) {
        await page.waitForFunction(next => document.querySelector('iframe').title === 'Elevator to '+next,floors[i+1]);
        const status = await page.locator('#objective').textContent();
        const match = status.match(/SCORE (\d+) · BEST (\d+) · LIFE (\d+)/);
        assert(match);
        const [,score,best,remaining] = match.map(Number);
        assert(score >= total+gains[i] && best===score && remaining===entryLife);
        total = score;
        await page.clock.runFor(8300);
        await page.waitForFunction(next=>document.querySelector('iframe').title===next,floors[i+1]);
      } else {
        assert.equal(await run('state'),'finale');
        const score = await run('score');
        assert(score >= total+gains[i] && await run('best')===score && await run('life')===entryLife);
        total = score;
        await page.clock.runFor(8300);
        assert.equal(await run('state'),'won');
      }
      totals.push(total);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS seeded relay '+seed+' from 0 through real pickups: '+totals.join(' → '));
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for(const seed of [12,42,20261212]) await relay(browser,seed);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
