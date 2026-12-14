import { readFile, writeFile } from 'node:fs/promises';
import { buildD02 } from './w1-d02.mjs';
import { buildD03 } from './w1-d03.mjs';
import { refineD03UI } from './w1-d03-ui.mjs';
import { extendWorld } from './world-2.mjs';
import { integrateLongkang } from './world-2-doe-02.mjs';
import { integrateRiverPost } from './world-2-doe-03.mjs';
import { integrateFamilyRadio } from './world-3.mjs';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

function replace(source, original, replacement) {
  const found = typeof original === 'string' ? source.includes(original) : original.test(source);
  if (!found) throw new Error('Source changed near ' + original);
  return source.replace(original, replacement);
}

const bridge = 'const worldBridge = parent.worldScene;\n';
const snapshot = '{score, best, life, sound}';
const advance = `if (life > 0 && !job && worldBridge.reached(score)) {
  worldBridge.advance(${snapshot});
  return;
}`;
const sound = `sound = worldBridge.sound;
$('sound').textContent = sound ? '♫ ON' : '♫ OFF';
`;
const suppressGestures = `for (const event of ['contextmenu', 'selectstart', 'dragstart']) {
  document.addEventListener(event, e => e.preventDefault());
}
`;
const restart = button => `$('${button}').onclick = worldBridge.restart;`;

let cuo = await read('ui-c01-v15.html');
cuo = replace(cuo, "let g=ctx", bridge + "let g=ctx");
cuo = replace(cuo, /try\{best=\+\(localStorage.getItem\('ular15best'\).*?catch\(e\)\{\}/, '');
cuo = replace(cuo, "gyro=false,tilt=0,neutral=null,seen=false,", '');
cuo = replace(cuo, "if(!L&&!R&&gyro)c=tilt;", '');
cuo = replace(cuo, "()=>{L=R=false;v=tilt=0}", "()=>{L=R=false;v=0}");
cuo = replace(cuo, "()=>{L=R=false;v=tilt=0;", "()=>{L=R=false;v=0;");
cuo = replace(cuo, cuo.slice(cuo.indexOf('function orient(e)'), cuo.indexOf('draw();g=$(\'hero\')', cuo.indexOf('function orient(e)'))), suppressGestures);
cuo = replace(cuo, '<button id="tilt">ENABLE TILT</button>', '');
cuo = replace(cuo, 'GOYANG to makan · Stop to act busy', 'Hold left/right · Release to ACT BUSY');
cuo = replace(cuo, '#ular15 #controls{display:flex;', '#ular15 #controls{touch-action:none;display:flex;');
cuo = replace(cuo, 'b.setPointerCapture(e.pointerId);', 'try { b.setPointerCapture(e.pointerId); } catch {}');
cuo = replace(cuo, "$('start').onclick=start;", sound + "best = worldBridge.best; $('start').onclick=start;");
cuo = replace(cuo, "state='over';", "state='over';" + restart('start'));
cuo = replace(cuo, 'particles=particles.filter(a=>a.life>0);draw();', 'particles=particles.filter(a=>a.life>0);' + advance.replace('worldBridge.advance', 'draw(true); worldBridge.advance') + 'draw();');
cuo = replace(cuo, 'function draw(){g=ctx;', 'function draw(backgroundOnly=false){g=ctx;');
cuo = replace(cuo, " if(!ending){r(0,291", " if(backgroundOnly)return; if(!ending){r(0,291");

let ikan = await read('ikan-s150.html');
ikan = replace(ikan, 'const $=id', bridge + 'const $=id');
ikan = replace(ikan, 'try{best=+localStorage.ularRelayBest||0}catch(e){};', 'best = worldBridge.best;');
ikan = replace(ikan, /const params=new URLSearchParams.*?sound=params.get\('sound'\)!=='0';/,
  'const baseScore = worldBridge.score, baseLife = worldBridge.life; sound = worldBridge.sound;');
ikan = replace(ikan, /<button id="preview03"[^]*?<\/button>/, '');
ikan = replace(ikan, '<button id="start">↻ NEW RUN</button>', '<button id="start" hidden>↻ NEW RUN</button>');
ikan = replace(ikan, "$('start').onclick=()=>{location.replace('ular-family-trial03b.html')};", restart('start'));
ikan = replace(ikan, 'if(life<=0){active=false;done=true;', advance + "if(life<=0){$('start').hidden=false;active=false;done=true;");
ikan = replace(ikan, 'try{localStorage.ularRelayBest=best}catch(e){}', 'worldBridge.saveBest(best);');

function carry(source, key) {
  source = replace(source, 'let g=ctx', bridge + 'let g=ctx');
  const storage = new RegExp("try\\{best=\\+\\(localStorage.getItem\\('" + key + "best'\\).*?catch\\(e\\)\\{\\}");
  source = replace(source, storage, 'best = worldBridge.best;');
  source = replace(source, "const qp=new URLSearchParams(location.search),base=0,target=Number(qp.get('target'))||800;",
    "const base = worldBridge.score;");
  return replace(source, "life=base?Math.max(1,Math.min(3,Number(qp.get('life'))||1)):1;", "life = worldBridge.life;");
}

let oyen = carry(await read('oyen-d04f.html'), 'oyenD04F');
oyen = replace(oyen, "if(base){sound=qp.get('sound')!=='0';$('sound').textContent=sound?'♫ ON':'♫ OFF';start()}", sound + "start();");
oyen = replace(oyen, "state='over';", "state='over';" + restart('start'));
oyen = replace(oyen, 'particles=particles.filter(a=>a.life>0);draw();', 'particles=particles.filter(a=>a.life>0);' + advance + 'draw();');

let boss = carry(await read('boss-d09.html'), 'bossD09');
boss = replace(boss, '   reset5();draw();g=', sound + 'start();draw();g=');
boss = replace(boss, "state='over';", "state='over';" + restart('start'));
boss = replace(boss, 'if(score>=800){', 'if(life > 0 && !job && worldBridge.reached(score)){');
boss = replace(boss, "  try{localStorage.setItem('bossD09best',best)}catch(e){}", `  worldBridge.beginFinale(${snapshot});`);
boss = replace(boss, "if(state==='finale'){finalT+=dt;", "if(state==='finale'){finalT=worldBridge.elapsed(finalT,dt);");
boss = replace(boss, "else{state='won';", "else{worldBridge.endFilm();state='won';" + restart('start'));

const demos = ['ular15', 'oyenD04F', 'bossD09'];
const scenes = [cuo, ikan, oyen, boss].map((source, index) => {
  if (index !== 1) {
    const key = demos[index === 0 ? 0 : index - 1];
    const storage = new RegExp("try\\{localStorage.setItem\\('" + key + "best'.*?catch\\(e\\)\\{\\}");
    source = replace(source, storage, `worldBridge.save(${snapshot});`);
    source = replace(source, "best=Math.max(best,score);", "best=Math.max(best,score); worldBridge.saveBest(best);");
    if (index === 3) {
      source = replace(source, "score+=points;best=Math.max(best,score);hunger=8;refill=.45;serve",
        "score+=points;best=Math.max(best,score);worldBridge.saveBest(best);hunger=8;refill=.45;serve");
    }
  } else {
    source = replace(source, "if(life<=0){$('start').hidden", `if(life<=0){worldBridge.save(${snapshot});$('start').hidden`);
  }
  return replace(source, '</script>', `\n</script><script>
  new ResizeObserver(() => parent.worldScene.resize(document.body.scrollHeight))
    .observe(document.body);
</script>`);
});

let lift = await read('el-d07.html');
lift = replace(lift, 'const $=id', bridge + 'const $=id');
lift = replace(lift, '<h2>OYEN · EL-D07</h2>', '');
lift = replace(lift, '<p><button id="replay">REPLAY</button></p>', '');
lift = replace(lift, "let startTime=performance.now(),ding=false,raf=0;", "let filmLast=performance.now(),ding=false; sound = worldBridge.sound;");
lift = replace(lift, "t=Math.min(8,(now-startTime)/1000);let roof=true;", `t=worldBridge.elapsed(t,Math.min(.05,(now-filmLast)/1000));
filmLast=now;
const roof=worldBridge.floor===3;`);
lift = replace(lift, "if(t<7){if(roof)garden();else lounge();", `if(t<7){
  if(roof)garden();
  else if (worldBridge.floor===1) g.drawImage(worldBridge.departure,0,0);
  else lounge();`);
lift = replace(lift, "roof?'03F':'02F'", "worldBridge.fromFloor");
lift = replace(lift, "if(roof)rooftop();else garden();", "if(roof)rooftop();else if(worldBridge.floor===1)lounge();else garden();");
lift = replace(lift, "roof?'04F':'03F'", "worldBridge.toFloor");
lift = replace(lift, "roof?'PANNAI OYEN!':'PANNAI IKAN!'", "worldBridge.cheer");
lift = replace(lift, "roof?'BOSS BUSY BBQ!':'MIAO MIAO!'", "worldBridge.arrival");
lift = replace(lift, lift.slice(lift.indexOf("if(t<8)raf=requestAnimationFrame(frame)"), lift.lastIndexOf('</script>')),
  "if(t<8) requestAnimationFrame(frame); else worldBridge.endFilm(); } requestAnimationFrame(frame);");
lift += `<script>
new ResizeObserver(() => parent.worldScene.resize(document.body.scrollHeight))
  .observe(document.body);
</script>`;

const doe2 = process.argv.includes('--world-2-doe-02');
const world3 = process.argv.includes('--world-3');
const doe4 = world3 || process.argv.includes('--world-2-doe-04');
const doe3 = doe4 || process.argv.includes('--world-2-doe-03');
const world2 = doe2 || doe3 || process.argv.includes('--world-2');
const d03UI = world2 || process.argv.includes('--d03-ui');
const d03 = d03UI || process.argv.includes('--d03');
const d02 = d03 || process.argv.includes('--d02');
const template = await read('scripts/w1-d01.shell.html');
let build = d02 ? buildD02({scenes, lift, template, replace}) : {scenes, lift, template};
if (d03) build = buildD03({...build, replace});
if (d03UI) build = refineD03UI({...build, replace});
if (world2) build = extendWorld({...build, replace});
if (doe2) build = await integrateLongkang({...build,replace});
if (doe3) build = await integrateRiverPost({...build,replace,teamFever:doe4});
if (world3) build = await integrateFamilyRadio({...build,replace});
const html = replace(build.template, '/* SCENE_SOURCES */', `const scenes = ${JSON.stringify(build.scenes).replaceAll('<', '\\u003c')};
const lift = ${JSON.stringify(build.lift).replaceAll('<', '\\u003c')};`);
const file = world3 ? 'world-3-family-radio.html' : doe4 ? 'world-2-doe-04.html' : doe3 ? 'world-2-doe-03.html' : doe2 ? 'world-2-doe-02.html' : world2 ? 'world-2-experiment.html' : d03UI ? 'w1-d03-ui.html' : d03 ? 'w1-d03.html' : d02 ? 'w1-d02.html' : 'w1-d01.html';
if (process.argv.includes('--check')) {
  if (html !== await read(file)) throw new Error('Regenerate ' + file);
} else {
  await writeFile(new URL(file, root), html);
}
