const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try {
 const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install();
 await page.route('**/boss-d09.html',async route=>{
   const response=await route.fetch();
   await route.fulfill({response,body:(await response.text()).replace('reset5();draw();g=', "window.probe={read:()=>({x,y,t,life,score,best,state,mode,acting,exposure,finalT,buds:structuredClone(buds)}),setup:fn=>eval(fn)};reset5();draw();g=")});
 });
 await page.goto(new URL('boss-d09.html', process.env.PLAYTEST_URL || 'http://127.0.0.1:3000/').href);
 await page.locator('#sound').tap();
 await page.locator('#start').tap();
 const read=()=>page.evaluate(()=>probe.read());
 const set=code=>page.evaluate(code=>probe.setup(code),code);
 const hold=async id=>{
  const button = page.locator('#' + id);
  await button.scrollIntoViewIfNeeded();
  const b = await button.boundingBox();
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
  await page.mouse.down();
  await page.clock.runFor(140);
  await page.mouse.up();
  return read();
 };
 let a=await read(),b;
 for(const [id,axis,sign] of [['left','x',-1],['right','x',1],['up','y',-1],['down','y',1]]){
   b=await hold(id); assert(sign*(b[axis]-a[axis])>10,id); a=b;
 }
 assert.notDeepEqual(a.buds.map(n=>[n.x,n.y]),[[55,145],[180,145],[305,145]]);
 await set('buds[0].x=180; buds[0].tx=180; buds[0].ty=145; buds[0].next=100; x=180; y=320');
 await page.clock.runFor(80);
 assert((await read()).acting);
 await set("items=[]; add('heart',x,y)");
 await page.clock.runFor(80);
 assert.equal((await read()).life,2);
 await set('hunger=.01');
 await page.clock.runFor(80);
 assert.equal((await read()).life,1);
 await set('x=100; y=267; grill[0].k=0; grill[0].age=3; t=15.99; lock=0');
 await page.clock.runFor(80);
 b=await read(); assert.equal(b.mode,'away'); assert.equal(b.score,20);
 await set('score=790; best=790; grill[0].k=0; grill[0].age=3');
 await page.clock.runFor(100);
 b=await read(); assert.equal(b.state,'finale'); assert.equal(b.score,810);
 assert.equal(await page.locator('#score').textContent(),'810');
 assert.equal(await page.locator('#best').textContent(),'810');
 await page.clock.runFor(6100);
 assert((await read()).finalT>5.95);

 await page.clock.runFor(2000);
 assert.equal((await read()).state,'won');
 assert.match(await page.locator('#desc').textContent(),/WORLD 1.0/);
 await page.reload();
 assert.equal(await page.locator('#best').textContent(),'810');
 assert.deepEqual(errors,[]);
 console.log('PASS D09 pointer directions, NPC movement, ACT BUSY, LIFE +1/-1, BBQ 2X, eight-second finale and end screen');
 } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
