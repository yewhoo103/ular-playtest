const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');

const origin = process.env.PLAYTEST_URL || 'http://127.0.0.1:3135/';
const originalURL = new URL('w1-d03.html',origin).href;
const refinedURL = new URL('w1-d03-ui.html',origin).href;
const profiles = [[320,568],[375,667],[390,844],[430,932],[768,1024],[1024,768],[844,390]];
const names = ['CUO','BURBUR','OYEN','BOSS'];

async function scene(page, i) {
  await page.evaluate(i => {
    index=i;
    run={score:0,life:3,sound:false};
    mount(scenes[i]);
  },i);
  const frame=page.frameLocator('iframe');
  await frame.locator('#game').waitFor();
  return frame;
}

async function measure(page) {
  return page.evaluate(() => {
    const frame=document.querySelector('iframe');
    const d=frame.contentDocument;
    const rect=el => {
      const {left,top,right,bottom,width,height}=el.getBoundingClientRect();
      return {left,top,right,bottom,width,height,cx:left+width/2,cy:top+height/2};
    };
    const board=d.querySelector('#game');
    const box=rect(board);
    const css=getComputedStyle(board);
    const innerWidth=box.width-parseFloat(css.borderLeftWidth)-parseFloat(css.borderRightWidth);
    const innerHeight=box.height-parseFloat(css.borderTopWidth)-parseFloat(css.borderBottomWidth);
    const renderedWidth=Math.min(innerWidth,innerHeight*board.width/board.height);
    const pad=[...d.querySelectorAll('#controls button')];
    const required=[board, ...pad, ...d.querySelectorAll('#sound,#mute,#msg,#life,#hunger,#lap')];
    return {
      renderedWidth, overlayScroll:document.documentElement.scrollHeight-innerHeightOfPage(),
      scrollYDelta:d.documentElement.scrollHeight-frame.clientHeight,
      scrollXDelta:d.documentElement.scrollWidth-frame.clientWidth,
      fits:required.every(el=>{
        const b=rect(el);
        return b.top>=0 && b.left>=0 && b.bottom<=frame.clientHeight+1 && b.right<=frame.clientWidth+1;
      }),
      pad:Object.fromEntries(pad.map(button=>[button.id,rect(button)])),
    };
    function innerHeightOfPage(){ return window.innerHeight; }
  });
}

function checkCross(result){
  const {up,left,right,down}=result.pad;
  for(const b of [up,left,right,down]) assert(b.width>=44 && b.height>=44);
  assert(Math.abs(up.cx-down.cx)<1 && left.cx<up.cx && right.cx>up.cx);
  const middle=(up.cy+down.cy)/2;
  assert(Math.abs(left.cy-middle)<1 && Math.abs(right.cy-middle)<1);
  assert(up.bottom<=down.top && left.right<=up.left && right.left>=up.right);
  assert(result.fits && result.overlayScroll<=1 && result.scrollXDelta<=1 && result.scrollYDelta<=1);
}

async function checkFit(browser){
  for(const [width,height] of profiles){
    const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    try{
      const baseline=[];
      await page.goto(originalURL);
      for(let i=0;i<4;i++){
        await scene(page,i);
        baseline.push((await measure(page)).renderedWidth);
      }
      await page.goto(refinedURL);
      const actual=[];
      for(let i=0;i<4;i++){
        await scene(page,i);
        const result=await measure(page);
        actual.push(result.renderedWidth);
        assert(result.fits,names[i]+' board and controls fit');
        if(i<2) assert(Math.abs(result.renderedWidth-baseline[i])<1);
        else {
          checkCross(result);
          assert(result.renderedWidth>=baseline[i]-1 && result.renderedWidth>=Math.min(...baseline.slice(0,2))-2);
          if(width===390){
            await page.setViewportSize({width,height:height-112});
            await page.waitForFunction(height=>innerHeight===height,height-112);
            checkCross(await measure(page));
            await page.setViewportSize({width,height});
            await page.waitForFunction(height=>innerHeight===height,height);
            checkCross(await measure(page));
          }
        }
      }
      assert.deepEqual(errors,[]);
      console.log(width+'×'+height+' (CUO/BURBUR '+baseline.slice(0,2).map(Math.round).join('/')+'px), OYEN/BOSS '+baseline.slice(2).map(Math.round).join('/')+' → '+actual.slice(2).map(Math.round).join('/')+'px');
    }finally{await page.close();}
  }
}

async function checkTouch(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const cdp=await page.context().newCDPSession(page);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.clock.install();
  await page.route(refinedURL,async route=>{
    const response=await route.fetch();
    const html=(await response.text()).replace(/^const scenes = (.*);$/m,(_,json)=>{
      const scenes=JSON.parse(json).map((s,i)=>i<2?s:s.replace("draw();g=$('hero')",
        "window.pad = code => eval(code);draw();g=$('hero')"));
      return 'const scenes = '+JSON.stringify(scenes).replaceAll('<','\\u003c')+';';
    });
    await route.fulfill({response,body:html});
  });
  try{
    await page.goto(refinedURL);
    for(const i of [2,3]){
      const frame=await scene(page,i);
      const sample=code=>page.frames()[1].evaluate(code=>pad(code),code);
      await sample("x=180;y=300;hunger=100;spawn=100;" +(i===3?"partyAt=100;":"mode='desk';md=100;"));
      const move=type=>points=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      const press=move('touchStart'), release=move('touchEnd'), cancel=move('touchCancel');
      const coords=async(direction,id)=>{
        const b=await frame.locator('#'+direction).boundingBox();
        return {x:b.x+b.width/2,y:b.y+b.height/2,id};
      };
      const active=async direction=>assert.deepEqual(
        await frame.locator('#controls button[data-held]').evaluateAll(nodes=>nodes.map(n=>n.id)),
        direction?[direction]:[]);
      const tick=()=>page.clock.runFor(115);
      const start=await sample('({x,y})');
      const left=await coords('left',1);
      const right=await coords('right',2);
      await press([left]); await tick(); await active('left');
      const moved=await sample('x');
      assert(moved<start.x-8);
      await press([left,right]); await tick(); await active('right');
      assert(await sample('x')>moved+8);
      await release([left]); await tick(); await active('right');
      await cancel([]); await tick(); await active();
      const stopped=await sample('x');
      await tick();
      assert.equal(await sample('x'),stopped);
      for(const [direction,sign] of [['up',-1],['down',1]]){
        const y=await sample('y');
        await press([await coords(direction,1)]); await tick(); await active(direction);
        assert(sign*(await sample('y')-y)>8);
        await release([]); await tick(); await active();
      }
      const setup=i===3
        ? "x=180;y=330;observer=0;nextObserverAt=100;buds[0]={x:180,y:145,tx:180,ty:145,next:100};"
        : "x=180;y=315;bx=180;by=215;ang=Math.PI/2;mode='patrol';md=100;mt=0;watchPause=20;watchNext=100;";
      await sample(setup);
      const life=await sample('life');
      await press([await coords(i===3?'down':'right',1)]); await tick();
      assert(await sample('exposure')>0);
      await release([]); await tick(); await active();
      assert(await sample('acting'));
      assert.equal(await sample('life'),life);
      console.log('PASS '+names[i]+' press feedback, opposite overlap, four directions, cancel, release-to-ACT-BUSY');
    }
    assert.deepEqual(errors,[]);
  }finally{await page.close();}
}

(async()=>{
  const engine=process.env.BROWSER==='webkit'?webkit:chromium;
  const browser=await engine.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    await checkFit(browser);
    if(engine===chromium)await checkTouch(browser);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
