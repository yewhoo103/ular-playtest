import {readFile} from 'node:fs/promises';
import {radioStages} from './radio/tracks.mjs';

export async function integrateFamilyRadio({scenes,lift,template,replace}){
  const read=(folder,name)=>readFile(new URL('./'+folder+'/'+name,import.meta.url),'utf8');
  const [shell,ferryArt,rules,art,play]=await Promise.all([
    read('ferry','frame.html'),read('ferry','art.js'),read('radio','rules.mjs'),read('radio','art.js'),read('radio','play.js'),
  ]);
  const boss=scenes[3];
  function segment(source,from,to){
    const start=source.indexOf(from),end=source.indexOf(to,start);
    if(start<0||end<=start)throw new Error('Radio artwork reference unavailable: '+from);
    return source.slice(start,end);
  }
  const actors=segment(boss,'function r(x,y,w,h,c){','function cloud(')
    +segment(boss,'function catDraw(x,y){','function pow(')
    +segment(ferryArt,'function sheep(','function palm(');

  let radioFrame=replace(shell,'River Post gameplay','Family Radio cue tracks');
  radioFrame=replace(radioFrame,'<span>DOCKS<b id="deliveries"></b></span>','<span>BEATS<b id="deliveries"></b></span><span>COMBO<b id="combo"></b></span>');
  radioFrame=replace(radioFrame,'>Cast off!</button>','>Go on air!</button>');
  radioFrame=replace(radioFrame,'Hold SEND to charge.','Tap on the gold line.');
  radioFrame=replace(radioFrame,`    <button id="left" aria-label="Steer left">◀</button><button id="send" aria-label="Hold to charge and release to send">SEND</button>
    <button id="right" aria-label="Steer right">▶</button>`,
    `    <button id="left" aria-label="Bass pad">◆ BASS</button><button id="send" aria-label="Bubble pad">● BUR</button>
    <button id="right" aria-label="Bell pad">▲ BELL</button><button id="echo" disabled>♫ ECHO</button>`);
  radioFrame=replace(radioFrame,'</style>',`
header{color:var(--heading-ink,var(--dark))}
.stats{grid-template-columns:repeat(5,minmax(0,1fr))}
.controls{grid-template-columns:repeat(3,minmax(0,1fr))}
#left{background:#eda969}#send{background:#cae99b}#right{background:#93d7e7}
#echo{grid-column:1/3;background:#e8acd5}
#echo:disabled{background:#f0ddc3;color:#6b6061}
#sound{grid-column:3;grid-row:2}
#notice{min-height:32px}
</style>`);
  radioFrame=replace(radioFrame,'<!-- GAME -->',()=>'<script>'+rules.replace('export const','const')+'\n'+actors+'\n'+art+'\n'+play+'</script>');
  template=replace(template,/^const riverFrame=(.*);$/m,(_,source)=>{
    const river=replace(JSON.parse(source),"if(film>=3.8)$('routes-back').hidden=false;",
      "if(film>=4.7&&bridge.continueRadio())return;\n    if(film>=3.8)$('routes-back').hidden=false;");
    return `const riverFrame=${JSON.stringify(river).replaceAll('<','\\u003c')};
const radioFrame=${JSON.stringify(radioFrame).replaceAll('<','\\u003c')};
const radioLevels=${JSON.stringify(radioStages)};
let radioIndex=0,radioRecords;`;
  });
  template=replace(template,'World 2.0 River Post · Team Fever','MAKAN ULAR Family Radio · Three Worlds');
  template=replace(template,'<p class="market-title">World 2.0 · River Post: Team Fever</p>','<p class="market-title">MEH MEH · Family Radio</p>');
  template=replace(template,'The family bus finds a flooded road. MEH MEH has a mailboat. Steer it, charge a parcel, and send on the bell.',
    'From the office to the river to the airwaves. After her crew badge, MEH MEH takes over the neighbourhood radio.');
  template=replace(template,'  <button type="button" data-mode="adventure">Full Adventure <small>World 1.0 → World 2.0</small></button>',
    '  <button type="button" data-mode="radio" disabled>World 3.0 <small id="radio-label">Unlock by completing River Post</small></button>\n  <button type="button" data-mode="adventure">Full Adventure <small>World 1.0 → 2.0 → 3.0 · 13 scenes</small></button>');
  template=replace(template,'</head>',`<style>
#routes button:disabled{color:#6d6260;background:#e3cba8;cursor:default}
@media(max-height:540px){#routes{padding:8px}#routes p{margin:4px 0}#routes button{margin:3px auto;padding:4px 8px}}
</style></head>`);
  template=replace(template,"makanUlar.world-2-doe-04.v1","makanUlar.world-3-five-scene.v1");
  template=replace(template,'riverRecords=saved.riverRecords || {};','riverRecords=saved.riverRecords || {};\nradioRecords=saved.radioRecords || {};');
  template=replace(template,'seen: [...seen], riverRecords}','seen: [...seen], riverRecords, radioRecords}');
  template=replace(template,'  market = selected===\'market\';',"  market = selected==='market';\n  radioIndex=0;");
  template=replace(template,'  if(market) mountRiver();\n  else mount(sourceFor(stops[0]));',
    "  if(market) mountRiver();\n  else if(selected==='radio')mountRadio();\n  else mount(sourceFor(stops[0]));");
  template=replace(template,"  badge.hidden=!riverRecords.mehMeh;",`  badge.hidden=!riverRecords.mehMeh;
  menu.querySelector('[data-mode=radio]').disabled=!riverRecords.mehMeh;
  menu.querySelector('#radio-label').textContent=riverRecords.mehMeh?'Direct Play · five sets':'Unlock by completing River Post';`);
  template=replace(template,"    goMenu(){if(frame.isConnected&&cleared)showRoutes();},",`    goMenu(){if(frame.isConnected&&cleared)showRoutes();},
    continueRadio(){
      if(mode!=='adventure'||!frame.isConnected||!cleared||advanced||finishedRoutes.size!==riverLevels.length)return false;
      advanced=true;
      radioIndex=0;
      mountRadio();
      return true;
    },`);
  template=replace(template,'  frame.srcdoc=riverFrame;\n  stage.replaceChildren(frame);\n}\n</script>',`  frame.srcdoc=riverFrame;
  stage.replaceChildren(frame);
}

function mountRadio(){
  const frame=document.createElement('iframe');
  const level=radioLevels[radioIndex];
  frame.title=level.name;
  worldTitle.textContent='WORLD 3.0 · FAMILY RADIO';
  objective.textContent='SET '+(radioIndex+1)+' / '+radioLevels.length;
  let cleared=false,advanced=false;
  window.worldScene={
    level,floor:radioIndex+1,nextLevel:radioLevels[radioIndex+1],
    score:run.score,life:run.life,best,sound:run.sound,
    setSound(sound){if(frame.isConnected)run.sound=Boolean(sound);},
    clearSet({points,life,sound,ace,combo}){
      if(!frame.isConnected||cleared||!Number.isInteger(points)||points<80+30*level.need||
        points>130+108*level.chart.length||!Number.isInteger(life)||life<1||life>3)return null;
      cleared=true;
      run={score:run.score+points,life,sound:Boolean(sound)};
      saveBest(run.score);
      const record=radioRecords[mode]||(radioRecords[mode]={count:0,best:0,aceSets:[],bestCombo:0});
      if(ace&&!record.aceSets.includes(level.id))record.aceSets.push(level.id);
      record.bestCombo=Math.max(record.bestCombo,Math.min(level.chart.length,Number(combo)||0));
      const final=radioIndex+1===radioLevels.length;
      if(final){record.count++;record.best=Math.max(record.best,run.score);}
      persist();
      return {final,score:run.score,best};
    },
    nextSet(){
      if(!frame.isConnected||!cleared||advanced||radioIndex+1>=radioLevels.length)return;
      advanced=true;radioIndex++;mountRadio();
    },
    goMenu(){if(frame.isConnected&&cleared)showRoutes();},
  };
  frame.srcdoc=radioFrame;
  stage.replaceChildren(frame);
}
</script>`);
  return {scenes,lift,template};
}
