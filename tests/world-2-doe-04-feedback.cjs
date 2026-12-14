const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.PLAYTEST_PAGE||'http://127.0.0.1:3139/world-2-doe-04.html';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.clock.install();
    await p.goto(url,{timeout:15000});
    await p.locator('[data-mode=market]').tap();
    // Test entry setup only; drive the two collisions using the public controls.
    await p.evaluate(()=>{riverIndex=1;mountRiver();});
    const f=p.frameLocator('iframe');
    const cdp=await p.context().newCDPSession(p);
    const tick=ms=>p.clock.runFor(ms);
    async function mail(){
      const box=await f.locator('#send').boundingBox();
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      await tick(615);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    await f.locator('#start').tap();
    await f.locator('#left').tap();
    await tick(3540);
    await mail();
    await tick(2080);
    assert.equal(await f.locator('#life').textContent(),'♥');
    assert.match(await f.locator('#notice').textContent(),/bubble saved you/);
    await f.locator('#right').tap();
    await f.locator('#right').tap();
    await tick(1290);
    await mail();
    await tick(2060);
    assert.equal(await f.locator('#life').textContent(),'0');
    assert.match(await f.locator('#notice').textContent(),/Crate says no parking. −1 LIFE/);
    assert.equal(await f.locator('#start').textContent(),'Retry route');
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:process.env.SCREENSHOT_DIR+'/crate-life.png'});
    await f.locator('#start').tap();
    await tick(120);
    assert.equal(await f.locator('#life').textContent(),'♥');
    assert.equal(await f.locator('#score').textContent(),'0');
    assert.deepEqual(errors,[]);
    console.log('PASS moving crate touch test: first hit shielded, second hit costs LIFE with REASON, retry resets unbanked score');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
