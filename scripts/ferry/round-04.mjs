import {readFile} from 'node:fs/promises';
import {advancedLevels} from './doe-04-routes.mjs';

const styles=`
header #floor{display:none}
.stats{grid-template-columns:repeat(5,minmax(0,1fr))}
.controls{grid-template-columns:1fr 1.3fr 1fr}
#sound{grid-column:2;grid-row:2}
.world[data-splash] {border-color:#b55458}
.world[data-fever] {border-color:#eebf65}
`;

export async function addTeamFever({shell,rules,art,play,replace}){
  const module=await readFile(new URL('./advanced.mjs',import.meta.url),'utf8');
  rules=replace(rules,'export const ferryRules','const baseFerryRules')+
    '\n'+module.replace('export const','const')+'\nconst ferryRules=advancedRiver(baseFerryRules);';
  shell=replace(shell,'</style>',styles+'</style>');
  shell=replace(shell,'<span>BEST<b id="best"></b></span><span>DOCKS<b id="deliveries"></b></span>',
    '<span>BEST<b id="best"></b></span><span>DOCKS<b id="deliveries"></b></span><span>COMBO<b id="combo"></b></span>');

  art=replace(art,'  r(-1,15,7,7,\'#ffce69\');r(1,16,3,3,dark);',`  r(-1,15,7,7,'#ffce69');r(1,16,3,3,dark);
  // The approved white sheep keeps its face and scarf under the DJ cans.
  r(-10,-22,21,4,'#51405c');r(-12,-19,5,9,'#4e3d62');r(7,-20,5,11,'#4e3d62');
  r(-14,-14,7,7,'#c47aad');r(9,-15,6,7,'#c47aad');`);
  art=replace(art,"  txt('PASSPORT STAMPED, LAH!',180,335,12,'#ffe09a');",
    "  txt(session?.perfectClear?'PERFECT CLEAR · DJ STAMP!':'TEAM BUILDING, NOT TEAM BORING!',180,335,11,'#ffe09a');");

  play=replace(play,"let packetFlight=null, particles=[], dockSignal=false, awarded=false;",
    `let packetFlight=null, particles=[], dockSignal=false, awarded=false;
let buddyCall=null, beats=0, nextBeat=0, splashUntil=0;
const buddyLines={
  cuo:'CUO: Lane lined up, boss!',
  bur:'BURBUR: Bur bur! Route safe.',
  boss:'BOSS: Good good. Chop approved!',
  meh:'DJ MEH MEH: Three in a row, lah!',
};`);
  play=replace(play,'phase=\'play\';film=0;awarded=false;packetFlight=null;particles=[];dockSignal=false;',
    "phase='play';film=0;awarded=false;packetFlight=null;particles=[];dockSignal=false;buddyCall=null;nextBeat=0;beats=0;splashUntil=0;");
  play=replace(play,`        sparkle(ferryRules.laneX[event.dock.lane],waterline-45,event.perfect?'#ffde74':'#d2f09d');
        tone(event.perfect?[660,880,1047]:[523,783]);
        announce((event.perfect?'CLEAN STAMP! ':event.dock.bonus?'EXPRESS! ':'DELIVERED! ')+'+'+event.points+(event.dock.bonus?' · Bubble shield':''),1.8);`,`
        const gradeColors={GOOD:'#d2f09d',GREAT:'#9cdfec',PERFECT:'#ffde74'};
        sparkle(ferryRules.laneX[event.dock.lane],waterline-45,gradeColors[event.grade]);
        tone(({GOOD:[523],GREAT:[587,784],PERFECT:[660,880,1047]})[event.grade]);
        announce(event.grade+' +'+event.points+' · ×'+event.combo+
          (event.dock.bonus?' · Bubble shield':'')+(event.bonus?' · DJ +10':''),1.8);`);
  play=replace(play,`    case 'danger': tone([180,120]);announce(event.reason,2);sparkle(session.x,waterline-5,'#ed927d');break;`,`
    case 'danger':
      tone(event.cause==='crate'?[180,104]:[392,247,165]);
      announce(event.reason,2.5);splashUntil=session.t+.6;
      sparkle(session.x,waterline-5,'#ed927d');break;
    case 'expressMiss':announce(event.reason,1.2);break;
    case 'assist': buddyCall={speaker:event.name,line:buddyLines[event.name],until:session.t+2};break;
    case 'fever':
      tone([523,659,784,1047]);announce('DJ MEH MEH · TEAM FEVER! Next two stamps +10',2.6);
      sparkle(session.x,waterline-42,'#efd6ff');nextBeat=session.t+.18;beats=0;break;
`);
  play=replace(play,"points:session.points,life:session.life,sound","points:session.points,life:session.life,sound,perfectClear:session.perfectClear,bestCombo:session.bestCombo");
  play=replace(play,"  $('deliveries').textContent=(session?.delivery||0)+'/'+level.need;",
    `  $('deliveries').textContent=(session?.delivery||0)+'/'+level.need;
  $('combo').textContent='×'+(session?.combo||0);
  const world=$('game').parentElement;
  world.toggleAttribute('data-splash',phase==='play'&&session.t<splashUntil);
  world.toggleAttribute('data-fever',phase==='play'&&ferryRules.fever(session));`);
  play=replace(play,"      if(y>122&&y<344&&other.status!=='miss')dockArt(other,y-38,other===dock&&Math.abs(other.at-time)<=level.window);",
    `      if(y>122&&y<344&&other.status==='open'){
        dockArt(other,y-38,other===dock&&session.lane===other.lane&&ferryRules.ready(session,other));
        if(other.alt!==null)dockArt({...other,lane:other.alt,bonus:true},y-38,
          other===dock&&session.lane===other.alt&&ferryRules.ready(session,other));
      }`);
  play=replace(play,"      if(y>117&&y<390&&!log.used)crate(laneAt(log.lane,y),y);",
    "      if(y>117&&y<390&&!log.used)crate(180+(ferryRules.obstacleX(log,time)-180)*bankWidth(y)/bankWidth(waterline),y);");
  play=replace(play,`    const until=dock.at-time;
    const lined=session.lane===dock.lane&&Math.abs(x-ferryRules.laneX[dock.lane])<=24;
    const now=Math.abs(until)<=level.window&&lined;
    const lx=ferryRules.laneX[dock.lane];
    r(lx-31,waterline-61,62,3,now?'#fff098':'#e8f9d78a');
    txt(now?'NOW':(['LEFT','CENTRE','RIGHT'][dock.lane]),lx,waterline-67,12,'#fff8c9');`,`
    const now=ferryRules.ready(session,dock);
    for(const lane of dock.alt===null?[dock.lane]:[dock.lane,dock.alt]){
      const lx=ferryRules.laneX[lane], express=lane===dock.alt||dock.bonus;
      const hit=now&&session.lane===lane;
      r(lx-31,waterline-61,62,3,hit?'#fff098':'#e8f9d78a');
      txt(hit?'NOW':express?'EXPRESS':['LEFT','CENTRE','RIGHT'][lane],lx,waterline-67,11,'#fff8c9');
    }`);
  play=replace(play,"  ferry(x,waterline+12,charge,false,Boolean(packetFlight?.hit));",
    `  const party=session&&phase==='play'&&ferryRules.fever(session);
  if(party){
    for(let i=0;i<12;i++)r((i*71+time*23)%358,52+(i*16+time*36)%186,3,4,['#ffcb82','#ef9ece','#b9f5dd'][i%3]);
    r(76,31,208,18,'#30434a');r(78,33,204,14,'#51405c');
    txt('♫ DJ MEH MEH · TEAM FEVER ♫',180,44,11,'#fff2bd');
    oyen(42,155+bob(4,9),'chill',.55,1,Math.sin(t*12)*4);
    boss(319,164+bob(5,9),'good',.7);
  }
  ferry(x,waterline+12+(party?bob(4,5):0),charge,Boolean(party),Boolean(packetFlight?.hit));
  if(session&&phase==='play'){
    const names=['CUO','BUR','BOSS','MEH'];
    let i=0;
    for(const ready of Object.values(session.crew)){
      const xpos=12+i*48;
      r(xpos,8,43,17,ready?'#d0e477':'#30434a');
      txt(names[i],xpos+21,20,9,ready?'#30434a':'#fff0cd');
      i++;
    }
    if(buddyCall&&session.t<buddyCall.until){
      const anchor={cuo:x-20,bur:fishFollow,boss:312,meh:x+25}[buddyCall.speaker];
      dialogue(clamp(anchor,24,336),party?55:69,buddyCall.line);
    }
    const current=ferryRules.currentAt(session);
    if(Math.abs(current)>3){
      const side=Math.sign(current);
      for(let i=0;i<4;i++){
        const y=151+(i*29+time*34)%110;
        const xx=180+(i%2===0?-1:1)*39;
        p([[xx-7*side,y-3],[xx+7*side,y],[xx-7*side,y+3]],'#bfecdfac');
      }
    }
  }`);
  play=replace(play,"  txt(film<1.35?'GOOD GOOD! +60 ROUTE CLEAR':'JOM! '+next.name.toUpperCase(),180,334,14);",
    "  txt(film<1.35?(session.perfectClear?'PERFECT CLEAR +110':'GOOD GOOD! +60 ROUTE CLEAR'):'JOM! '+next.name.toUpperCase(),180,334,14);");
  play=replace(play,"    for(const event of ferryRules.drain(session))eventFeedback(event);",
    `    for(const event of ferryRules.drain(session))eventFeedback(event);
    if(ferryRules.fever(session)&&session.t>=nextBeat){
      const notes=[392,523,659,784,523,660,880,1047];
      beep(notes[beats%notes.length],.12,.025);
      if(beats%2===0)beep(130,.07,.01);
      beats++;nextBeat=session.t+.25;
    }`);
  return {shell,rules,art,play,levels:advancedLevels};
}
