const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const engines=process.env.BROWSER==='webkit' ? [['WebKit',webkit]] : [['Chromium',chromium]];
 for(const [name,engine] of engines){
  const b=await engine.launch(name==='Chromium'?{executablePath:process.env.CHROMIUM_PATH}:{});
  try {
   for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024]]){
    const p=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true});
    const errors=[]; p.on('pageerror',e=>errors.push(e.message));
    const r=await p.goto(process.env.PLAYTEST_PAGE||'http://127.0.0.1:3136/world-2-experiment.html');
    assert.equal(r.status(),200);
    await p.locator('[data-mode=market]').tap();
    for(let i=0;i<3;i++){
     if(i) await p.evaluate(i=>{index=i;mount(sourceFor(stops[i]));},i);
     const f=p.frameLocator('iframe');
     await f.locator('#game').waitFor();
     if(!i)await f.locator('#start').tap();
     assert(await p.evaluate(()=>{
       const el=document.querySelector('iframe');const c=el.contentDocument;
       return document.documentElement.scrollHeight<=innerHeight && c.documentElement.scrollHeight<=el.clientHeight+1
         && [...c.querySelectorAll('#controls button')].every(btn=>{
           const r=btn.getBoundingClientRect();return r.height>=44&&r.width>=44&&r.bottom<=el.clientHeight;
         });
     }),name+' viewport '+width+'×'+height+' scene '+i);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS '+name+' '+width+'×'+height+' menu + all three market boards and controls');
    await p.close();
   }
  }finally{await b.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
