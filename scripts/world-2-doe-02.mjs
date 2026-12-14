import { readFile } from 'node:fs/promises';
import { levels } from './longkang/levels.mjs';

// The W1 presentation and relay stay in the shared experience shell.
export async function integrateLongkang({scenes,lift,template,replace}) {
  const read = name => readFile(new URL('./longkang/'+name,import.meta.url),'utf8');
  const [frame,engine,play] = await Promise.all(['frame.html','flow.mjs','play.js'].map(read));
  lift=replace(lift, 'const roof=worldBridge.floor===3 || (worldBridge.market && worldBridge.floor===2);', 'const roof=worldBridge.floor===3;');
  const flowFrame=frame.replace('<!-- GAME -->', '<script>'+engine.replace('export const','const')+'\n'+play+'</script>');
  template=replace(template,/^const marketStops = .*;$/m,`const flowLevels=${JSON.stringify(levels)};
const flowFrame=${JSON.stringify(flowFrame).replaceAll('<','\\u003c')};
const crewCatalog={kapas:{name:'Kapas',playableFromWorld:3,ability:'Wool Plug — planned temporary seal'}};
let flowIndex=0;
const stamped=new Set();
const completions=savedCompletions();`);
  template=replace(template,'World 2.0 Night Market Experiment','World 2.0 Longkang Crew');
  template=replace(template,'World 2.0 · Night Market','World 2.0 · Longkang Crew');
  template=replace(template,"The family bus took a wrong turn. Now there’s kuih to collect, a longkang to clean, and one last BBQ before balik.",
    "The rain left the neighbourhood ankle-deep. Help Kapas turn pipes, trace the flow, and open four floodgates.");
  template=replace(template,'<p class="slogan">','<p id="crew-status" hidden></p><p class="slogan">');
  template=replace(template,'makanUlar.world-2-experiment.v1','makanUlar.world-2-doe-02.v1');
  template=replace(template,'JSON.stringify({bestByMode, cuoRounds, seen: [...seen]})',
    'JSON.stringify({bestByMode, cuoRounds, seen: [...seen], completions})');
  template=replace(template,'const completions=savedCompletions();','let completions;');
  template=replace(template,'const seen = new Set', 'completions=saved.completions || {};\nconst seen = new Set');
  template=replace(template, "          stops = marketStops;\n          index = 0;\n          worldTitle.textContent = 'WORLD 2.0 · BUS ARRIVED';\n          mount(sourceFor(stops[0]));",
    "          worldTitle.textContent = 'WORLD 2.0 · BUS ARRIVED';\n          mountFlow();");
  template=replace(template,'  stops = market ? marketStops : originalStops;',
    '  stops = originalStops;\n  flowIndex=0;\n  stamped.clear();');
  template=replace(template,"worldTitle.textContent = market ? 'WORLD 2.0 · NIGHT MARKET'", "worldTitle.textContent = market ? 'WORLD 2.0 · LONGKANG CREW'");
  template=replace(template,'  header.hidden = false;\n  mount(sourceFor(stops[0]));',
    '  header.hidden = false;\n  if(market) mountFlow();\n  else mount(sourceFor(stops[0]));');
  template=replace(template,`document.querySelector('#routes-button').onclick = () => {
  film = null;
  travel.hidden = true;
  header.hidden = true;
  stage.replaceChildren(menu);
};`,`function showRoutes() {
  film = null;
  travel.hidden = true;
  header.hidden = true;
  stage.replaceChildren(menu);
  const badge = document.querySelector('#crew-status');
  badge.hidden = !completions.kapas;
  if(completions.kapas){
    const character=crewCatalog.kapas;
    badge.textContent='🐑 '+character.name+' unlocked for World '+character.playableFromWorld+'.0 · '+character.ability;
  }
}
document.querySelector('#routes-button').onclick = showRoutes;
showRoutes();

function mountFlow() {
  const frame=document.createElement('iframe');
  const level=flowLevels[flowIndex];
  frame.title=level.name;
  objective.textContent='DRAIN '+(flowIndex+1)+' / '+flowLevels.length;
  let cleared=false, advanced=false;
  window.worldScene={
    level, floor:flowIndex+1, score:run.score, life:run.life, best,
    clearFlow({points,life}) {
      if(!frame.isConnected||cleared||stamped.has(level.id)||
        !Number.isInteger(points)||points<60+25*level.drains.length||points>60+25*level.drains.length+(level.optional?30:0)+35||
        !Number.isInteger(life)||life<1||life>run.life)return null;
      cleared=true;
      stamped.add(level.id);
      run.score+=points;
      run.life=life;
      saveBest(run.score);
      const final=stamped.size===flowLevels.length;
      if(final){
        const prior=completions[mode];
        completions[mode]={count:(prior?.count||0)+1,best:Math.max(prior?.best||0,run.score)};
        completions.kapas=true;
        persist();
      }
      return {final,score:run.score,best};
    },
    nextFlow(){
      if(!frame.isConnected||!cleared||advanced)return;
      advanced=true;
      if(flowIndex+1===flowLevels.length)showRoutes();
      else {flowIndex++;mountFlow();}
    },
  };
  frame.srcdoc=flowFrame;
  stage.replaceChildren(frame);
}`);
  return {scenes,lift,template};
}
