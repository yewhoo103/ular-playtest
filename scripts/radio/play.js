const bridge=parent.worldScene;
const stage=bridge.level;
const $=id=>document.getElementById(id);
const g=$('game').getContext('2d');
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
let t=0,audio=null,sound=bridge.sound,last=0,animation;
let phase='ready',run=null,film=0,clockBeat=-1,banked=bridge.score,best=bridge.best;
let flash='',flashTime=0,call=null,callTimer=0;
const pointers=new Map(),keys=new Set();
const frequencies=[262,330,392];
const padNames=['BASS','BUBBLE','BELL'];

$('floor').textContent='FAMILY RADIO · '+bridge.floor+' / 5';
$('scene').textContent=stage.name;
$('cover-title').textContent=stage.caption;
$('cover-text').textContent=stage.cue;
$('sound').textContent=sound?'♫ ON':'♫ OFF';
document.documentElement.style.setProperty('--bank',stage.palette[0]);
if(stage.id==='field')document.documentElement.style.setProperty('--heading-ink','#fff0cd');

function sayLine(text,seconds=2){
  $('notice').textContent=text;
  flashTime=seconds;
}
function chime(notes){for(const [i,n] of notes.entries())setTimeout(()=>beep(n,.16,.025),i*105);}
function start(){
  run=radioRules.create(stage,bridge.life);
  clockBeat=-1;film=0;call=null;callTimer=0;flash='';
  phase='play';$('cover').hidden=true;
  sayLine(stage.hello,4);
  beep(523,.13);
}

function feedback(event){
  switch(event.type){
    case 'hit':
      flash=event.grade+' +'+event.points;
      sayLine(flash+' · ×'+run.combo,1.05);
      beep(frequencies[event.note.pad]*(event.grade==='PERFECT'?2:1),.15,.033);
      if(run.combo%4===0)chime([523,659,784]);
      break;
    case 'hold':beep(frequencies[event.note.pad],.10,.023);sayLine('Hold until the tail reaches gold.',.95);break;
    case 'miss':flash='MISS';beep(152,.11,.016);sayLine(event.reason,1.4);break;
    case 'lifeLost':flash='−1 LIFE';chime([277,185]);sayLine('Two misses in a row. BOSS: Check the cable! −1 LIFE',2.2);break;
    case 'heart':chime([587,784,988]);break;
    case 'ready':sayLine('MEH MEH: Echo Bell charged! Tap ECHO for two wider cues.',2.1);break;
    case 'echo':flash='ECHO BELL';chime([440,659,988]);sayLine('ECHO BELL · two wider timing windows',2.2);break;
    case 'extra':sayLine('Encore passed. LIFE safe, lah.',1.15);break;
  }
}

function metronome(){
  const time=run.t-2;
  if(time<0)return time*stage.bpm/60;
  const {shift}=stage,boundary=shift?radioRules.seconds(stage,shift.beat):Infinity;
  const beat=time<boundary ? time*stage.bpm/60 : shift.beat+(time-boundary)*stage.bpm*shift.rate/60;
  const integer=Math.floor(beat);
  if(integer>clockBeat){
    clockBeat=integer;
    // Short, low-volume sequenced pulse; tap instruments sit above it.
    beep(integer%4===0?131:196,.07,.018);
    if(integer%2===1)beep([262,294,330,392][(integer>>1)%4],.09,.01);
    const question=(stage.calls||[]).find(c=>c.beat===integer);
    if(question){
      call=question.pads.map(i=>marks[i]).join('  ');callTimer=3.2;
      chime(question.pads.map(i=>frequencies[i]*2));
      sayLine('Buddy call: '+question.pads.map(i=>padNames[i]).join(' · '),2.6);
    }
    if(shift&&integer===shift.beat)sayLine('BOSS: Signal green! Tempo up.',2);
  }
  return beat;
}

function updateHUD(){
  $('score').textContent=phase==='play'?bridge.score+run.points:banked;
  $('life').textContent='♥ '.repeat(run?run.life:bridge.life).trim()||'0';
  $('best').textContent=best;
  $('deliveries').textContent=(run?.hits||0)+'/'+stage.need;
  $('echo').disabled=phase!=='play'||!run.echoReady;
  $('echo').textContent=run?.echoLeft?'ECHO '+run.echoLeft:'ECHO';
  $('combo').textContent='×'+(run?.combo||0);
}

function result(){
  if(run.state==='play')return;
  pointers.clear();keys.clear();
  if(run.state==='clear'){
    const saved=bridge.clearSet({points:run.points,life:run.life,sound,ace:run.ace,combo:run.bestCombo});
    if(!saved)return;
    banked=saved.score;best=saved.best;
    phase=saved.final?'finale':'stage';
    film=0;chime([523,659,784,1047,saved.final?1319:1047]);
    sayLine(saved.final?stage.thanks:run.ace?'STUDIO STAMP · PERFECT SET +50':stage.thanks,4);
  }else{
    phase='retry';
    $('cover-title').textContent=run.state==='dead'?'MIC KAPUT!':'SIGNAL TOO WEAK!';
    $('cover-text').textContent='Beats '+run.hits+'/'+stage.need+'. Retry restores this set’s entry SCORE and LIFE.';
    $('start').textContent='Retry set';
    $('cover').hidden=false;
    beep(127,.25);
  }
}

function draw(now){
  const dt=last?clamp((now-last)/1000,0,.05):0;
  last=now;t+=dt;
  let beat=t;
  if(phase==='play'){
    radioRules.step(run,dt);
    for(const event of radioRules.drain(run))feedback(event);
    beat=metronome();
    if(flashTime>0){flashTime-=dt;if(flashTime<=0){flash='';$('notice').textContent='Match the pad when the note touches gold.';}}
    if(callTimer>0)callTimer-=dt;
    result();
  }
  if(phase==='stage'){
    film+=dt;transitionArt(stage,bridge.nextLevel,Math.min(1,film/2.55));
    if(film>=2.55){bridge.nextSet();return;}
  }else if(phase==='finale'){
    film+=dt;finalArt(stage,film*4);
    if(film>=3.7)$('routes-back').hidden=false;
  }else{
    backdrop(stage,beat);mixers(stage,beat,Boolean(run?.echoLeft));
    drawScoreChart(run,stage,new Set([...pointers.values(),...keys]),Math.max(0,beat));
    if(flash&&flashTime>0){r(111,317,138,20,'#354057');txt(flash,180,331,13,'#fff0d1');}
    if(callTimer>0&&call){r(123,150,114,18,'#57415f');txt(call,180,163,13,'#ffeab1');}
  }
  updateHUD();
  animation=requestAnimationFrame(draw);
}

const ids=['left','send','right'];
function preview(){
  for(const [i,id] of ids.entries())$(id).toggleAttribute('data-held',[...pointers.values(),...keys].includes(i));
}
function pressed(pad){if(phase==='play')radioRules.press(run,pad);preview();}
function released(pad,cancel=false){if(phase==='play')radioRules.release(run,pad,cancel);preview();}
function resetInput(){
  for(const pad of new Set([...pointers.values(),...keys]))released(pad,true);
  pointers.clear();keys.clear();preview();
}
for(const [pad,id] of ids.entries()){
  const button=$(id);
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0||phase!=='play'||[...pointers.values()].includes(pad))return;
    e.preventDefault();pointers.set(e.pointerId,pad);
    try{button.setPointerCapture(e.pointerId);}catch{}
    pressed(pad);
  });
  function end(e,cancel){
    if(!pointers.delete(e.pointerId))return;
    released(pad,cancel);
  }
  button.addEventListener('pointerup',e=>end(e,false));
  button.addEventListener('pointercancel',e=>end(e,true));
  button.addEventListener('lostpointercapture',e=>end(e,true));
}
const padKeys={a:0,s:1,d:2,ArrowLeft:0,ArrowDown:1,ArrowRight:2};
window.addEventListener('keydown',e=>{
  if(e.repeat||phase!=='play')return;
  if(e.key===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();radioRules.echo(run);return;}
  const pad=padKeys[e.key];
  if(pad===undefined)return;
  e.preventDefault();keys.add(pad);pressed(pad);
});
window.addEventListener('keyup',e=>{
  const pad=padKeys[e.key];if(keys.delete(pad))released(pad);
});
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{
  resetInput();cancelAnimationFrame(animation);last=0;
  if(!document.hidden)animation=requestAnimationFrame(draw);
});
for(const type of ['contextmenu','dragstart','selectstart'])document.addEventListener(type,e=>e.preventDefault());
$('start').onclick=start;
$('echo').onclick=()=>{if(run)radioRules.echo(run);};
$('routes-back').onclick=()=>bridge.goMenu();
$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'♫ ON':'♫ OFF';bridge.setSound(sound);if(sound)beep(520,.08);};
animation=requestAnimationFrame(draw);
