import {readFile} from 'node:fs/promises';
import {ferryLevels} from './ferry/routes.mjs';
import {addTeamFever} from './ferry/round-04.mjs';

export async function integrateRiverPost({scenes,lift,template,replace,teamFever=false}) {
  const read=name=>readFile(new URL('./ferry/'+name,import.meta.url),'utf8');
  const [baseShell,baseRules,baseArt,basePlay]=await Promise.all(['frame.html','rules.mjs','art.js','play.js'].map(read));
  const base={shell:baseShell,rules:baseRules,art:baseArt,play:basePlay,levels:ferryLevels};
  const {shell,rules,art,play,levels}=teamFever?await addTeamFever({...base,replace}):base;
  const boss=scenes[3];
  function excerpt(from,to){
    const start=boss.indexOf(from);
    const end=boss.indexOf(to,start);
    if(start<0||end<=start)throw new Error('Pinned W1 sprite boundary unavailable: '+from);
    return boss.slice(start,end);
  }
  const cast=excerpt('function r(x,y,w,h,c){','function cloud(')+excerpt('function catDraw(x,y){','function pow(');
  const riverFrame=shell.replace('<!-- GAME -->',()=>'<script>'+rules.replace('export const','const')+'\n'+cast+'\n'+art+'\n'+play+'</script>');
  lift=replace(lift,'const roof=worldBridge.floor===3 || (worldBridge.market && worldBridge.floor===2);','const roof=worldBridge.floor===3;');
  template=replace(template,/^const marketStops = .*;$/m,`const riverLevels=${JSON.stringify(levels)};
const riverFrame=${JSON.stringify(riverFrame).replaceAll('<','\\u003c')};
const riverCrew={mehMeh:{name:'MEH MEH — 咩咩',playableFromWorld:3,ability:'Echo Bell (planned)'}};
const finishedRoutes = new Set();
let riverIndex=0, riverRecords;`);
  template=replace(template,'World 2.0 Night Market Experiment','World 2.0 River Post');
  template=replace(template,'World 2.0 · Night Market','World 2.0 · River Post');
  template=replace(template,'The family bus took a wrong turn. Now there’s kuih to collect, a longkang to clean, and one last BBQ before balik.',
    'The family bus finds a flooded road. MEH MEH has a mailboat. Steer it, charge a parcel, and send on the bell.');
  template=replace(template,'<p class="slogan">','<p id="crew-status" hidden></p><p class="slogan">');
  template=replace(template,'makanUlar.world-2-experiment.v1','makanUlar.world-2-doe-03.v1');
  template=replace(template,'const seen = new Set','riverRecords=saved.riverRecords || {};\nconst seen = new Set');
  template=replace(template,'JSON.stringify({bestByMode, cuoRounds, seen: [...seen]})',
    'JSON.stringify({bestByMode, cuoRounds, seen: [...seen], riverRecords})');
  template=replace(template,"          stops = marketStops;\n          index = 0;\n          worldTitle.textContent = 'WORLD 2.0 · BUS ARRIVED';\n          mount(sourceFor(stops[0]));",
    "          worldTitle.textContent = 'WORLD 2.0 · BUS ARRIVED';\n          mountRiver();");
  template=replace(template,'  stops = market ? marketStops : originalStops;',
    '  stops = originalStops;\n  riverIndex=0;\n  finishedRoutes.clear();');
  template=replace(template,"worldTitle.textContent = market ? 'WORLD 2.0 · NIGHT MARKET'", "worldTitle.textContent = market ? 'WORLD 2.0 · RIVER POST'");
  template=replace(template,'  header.hidden = false;\n  mount(sourceFor(stops[0]));',
    '  header.hidden = false;\n  if(market) mountRiver();\n  else mount(sourceFor(stops[0]));');
  template=replace(template,`document.querySelector('#routes-button').onclick = () => {
  film = null;
  travel.hidden = true;
  header.hidden = true;
  stage.replaceChildren(menu);
};`,`function showRoutes(){
  film=null;
  travel.hidden=true;
  header.hidden=true;
  stage.replaceChildren(menu);
  const badge=document.querySelector('#crew-status');
  badge.hidden=!riverRecords.mehMeh;
  if(riverRecords.mehMeh){
    const entry=riverCrew.mehMeh;
    badge.textContent='🐑 '+entry.name+' unlocked for World '+entry.playableFromWorld+'.0';
  }
}
document.querySelector('#routes-button').onclick=showRoutes;
showRoutes();

function mountRiver(){
  const frame=document.createElement('iframe');
  const level=riverLevels[riverIndex];
  frame.title=level.name;
  objective.textContent='ROUTE '+(riverIndex+1)+' / '+riverLevels.length;
  let cleared=false,advanced=false;
  window.worldScene={
    level,floor:riverIndex+1,nextLevel:riverLevels[riverIndex+1],
    score:run.score,life:run.life,best,sound:run.sound,
    setSound(sound){if(frame.isConnected)run.sound=Boolean(sound);},
    clearRoute({points,life,sound}){
      if(!frame.isConnected||cleared||finishedRoutes.has(level.id)||
        !Number.isInteger(points)||points<60+40*level.need||points>60+100*level.docks.length||
        !Number.isInteger(life)||life<1||life>3)return null;
      cleared=true;
      finishedRoutes.add(level.id);
      run={score:run.score+points,life,sound:Boolean(sound)};
      saveBest(run.score);
      const final=finishedRoutes.size===riverLevels.length;
      if(final){
        const prior=riverRecords[mode];
        riverRecords[mode]={count:(prior?.count||0)+1,best:Math.max(prior?.best||0,run.score)};
        riverRecords.mehMeh=true;
        persist();
      }
      return {final,score:run.score,best};
    },
    nextRoute(){
      if(!frame.isConnected||!cleared||advanced||riverIndex+1>=riverLevels.length)return;
      advanced=true;
      riverIndex++;
      if(worldTitle.textContent.endsWith('BUS ARRIVED'))worldTitle.textContent='WORLD 2.0 · RIVER POST';
      mountRiver();
    },
    goMenu(){if(frame.isConnected&&cleared)showRoutes();},
  };
  frame.srcdoc=riverFrame;
  stage.replaceChildren(frame);
}`);
  if(teamFever){
    template=replace(template,'World 2.0 River Post','World 2.0 River Post · Team Fever');
    template=replace(template,'World 2.0 · River Post','World 2.0 · River Post: Team Fever');
    template=replace(template,'makanUlar.world-2-doe-03.v1','makanUlar.world-2-doe-04.v1');
    template=replace(template,'clearRoute({points,life,sound})','clearRoute({points,life,sound,perfectClear,bestCombo})');
    template=replace(template,'points>60+100*level.docks.length','points>110+120*level.docks.length');
    template=replace(template,'      const final=finishedRoutes.size===riverLevels.length;',`      const final=finishedRoutes.size===riverLevels.length;
      const awards=riverRecords.achievements || (riverRecords.achievements={});
      const record=awards[mode] || (awards[mode]={perfectRoutes:[],bestCombo:0});
      record.bestCombo=Math.max(record.bestCombo,Math.min(level.docks.length,Number(bestCombo)||0));
      if(perfectClear&&!record.perfectRoutes.includes(level.id))record.perfectRoutes.push(level.id);
      persist();`);
  }
  return {scenes,lift,template};
}
