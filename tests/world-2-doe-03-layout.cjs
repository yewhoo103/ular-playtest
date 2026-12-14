const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const tuned=process.env.DOE_ROUND==='04';
const url=process.env.PLAYTEST_PAGE||(tuned?'http://127.0.0.1:3139/world-2-doe-04.html':'http://127.0.0.1:3138/world-2-doe-03.html');

(async()=>{
  const useWebkit=process.env.BROWSER==='webkit';
  const browser=await (useWebkit?webkit:chromium).launch(useWebkit?{}:{executablePath:process.env.CHROMIUM_PATH});
  try{
    for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      assert.equal((await page.goto(url,{timeout:15000})).status(),200);
      const frame=page.frameLocator('iframe');
      for(const mode of ['original','adventure','market']){
        await page.locator('[data-mode='+mode+']').tap();
        await frame.locator('#start').tap();
        assert(!(await frame.locator('#cover').isVisible()));
        if(mode!=='market')await page.locator('#routes-button').tap();
      }
      for(let index=0;index<4;index++){
        if(index)await page.evaluate(index=>{riverIndex=index;mountRiver();},index);
        await frame.locator('#send').waitFor();
        const metrics=await page.evaluate(tuned=>{
          const iframe=document.querySelector('iframe');
          const doc=iframe.contentDocument;
          const centered=()=>{
            const button=doc.querySelector('#sound').getBoundingClientRect(),send=doc.querySelector('#send').getBoundingClientRect();
            return button.top>=send.bottom&&Math.abs((button.left+button.right)-(send.left+send.right))<1;
          };
          return {
            sound:!tuned||centered(),
            noScroll:document.documentElement.scrollHeight<=innerHeight&&doc.documentElement.scrollHeight<=iframe.clientHeight,
            fits:[...doc.querySelectorAll('#game,#left,#send,#right,#sound')].every(e=>{
              const b=e.getBoundingClientRect();
              return b.top>=0&&b.left>=0&&b.bottom<=iframe.clientHeight+1&&b.right<=iframe.clientWidth+1;
            }),
            targets:[...doc.querySelectorAll('.controls button')].every(e=>e.offsetHeight>=44&&e.offsetWidth>=44),
          };
        },tuned);
        assert.deepEqual(metrics,{sound:true,noScroll:true,fits:true,targets:true},width+'×'+height+' route '+(index+1));
      }
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS '+(useWebkit?'WebKit':'Chromium')+' '+width+'×'+height+' all three entries and four River Post layouts');
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
