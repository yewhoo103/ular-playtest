const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const engine=process.env.BROWSER==='webkit'?webkit:chromium;
const url=process.env.PLAYTEST_PAGE||'http://127.0.0.1:3140/world-3-family-radio.html';

(async()=>{
  const browser=await engine.launch(engine===chromium?{executablePath:'/usr/bin/chromium'}:{});
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,ignoreHTTPSErrors:process.env.PLAYTEST_PAGE!==undefined});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      if(window===top)localStorage.setItem('makanUlar.world-3-five-scene.v1',JSON.stringify({riverRecords:{mehMeh:true}}));
    });
    assert.equal((await page.goto(url)).status(),200);
    await page.locator('[data-mode=radio]').tap();
    const frame=page.frameLocator('iframe');
    assert.equal(await frame.locator('#start').textContent(),'Go on air!');
    await frame.locator('#start').tap();
    for(const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[390,650]]){
      await page.setViewportSize({width,height});
      const fit=await page.evaluate(()=>{
        const frame=document.querySelector('iframe');
        const rect=frame.getBoundingClientRect();
        const d=frame.contentDocument;
        return {
          main:document.documentElement.scrollHeight<=innerHeight+1,
          canvas:d.querySelector('#game').getBoundingClientRect().height,
          buttons:[...d.querySelectorAll('#left,#right,#send,#echo,#sound')].map(button=>{
            const b=button.getBoundingClientRect();
            return [b.width,b.height,b.bottom+rect.top];
          }),
        };
      });
      assert(fit.main&&fit.canvas>105,JSON.stringify({width,height,fit}));
      assert(fit.buttons.every(([w,h,bottom])=>w>=44&&h>=44&&bottom<=height+1),JSON.stringify({width,height,fit}));
      console.log(width+'×'+height+' · canvas '+Math.round(fit.canvas)+'px · controls fit');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
