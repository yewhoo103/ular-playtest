const bridge=parent.worldScene;
const level=bridge.level;
const $=id=>document.getElementById(id);
const g=$('game').getContext('2d');
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
let t=0,audio=null,sound=bridge.sound, last=0;
let session=null, phase='ready', film=0, notice='', noticeTimer=0, animation;
let packetFlight=null, particles=[], dockSignal=false, awarded=false;
let initialScore=bridge.score, banked=initialScore, entryLife=bridge.life, best=bridge.best;
const activePointers=new Map();
const activeKeys=new Set();

$('floor').textContent='RIVER POST · '+bridge.floor+' / 4';
$('scene').textContent=level.name;
$('cover-title').textContent=level.subtitle;
$('cover-text').textContent=level.cue;
$('sound').textContent=sound?'♫ ON':'♫ OFF';
document.documentElement.style.setProperty('--bank',level.palette[0]);
document.documentElement.style.setProperty('--dark','#30434a');
if(level.id==='lantern')document.documentElement.style.setProperty('--heading-ink','#fff0cd');

function announce(text,duration=1.7){
  notice=text;noticeTimer=duration;$('notice').textContent=text;
}
function restart(){
  session=ferryRules.create(level,entryLife);
  phase='play';film=0;awarded=false;packetFlight=null;particles=[];dockSignal=false;
  $('cover').hidden=true;
  announce(level.intro,2.6);
  beep(523,.12);
}
function tone(notes) {notes.forEach((n,i)=>setTimeout(()=>beep(n,.17,.026),i*120));}
function sparkle(x,y,color){
  for(let i=0;i<12;i++){
    const angle=i*2.399;
    particles.push({x,y,dx:Math.cos(angle)*43,dy:Math.sin(angle)*36,age:.8,color});
  }
}

function eventFeedback(event){
  switch(event.type){
    case 'weak':
      announce(event.power<ferryRules.chargeMin?'Hold SEND until the bar turns green.':'Too much charge! Release in the green.',1.1);
      beep(180,.07,.008);break;
    case 'throw':
      packetFlight={age:0,x:session.x,dock:event.dock,hit:event.hit};
      if(event.hit){
        sparkle(ferryRules.laneX[event.dock.lane],waterline-45,event.perfect?'#ffde74':'#d2f09d');
        tone(event.perfect?[660,880,1047]:[523,783]);
        announce((event.perfect?'CLEAN STAMP! ':event.dock.bonus?'EXPRESS! ':'DELIVERED! ')+'+'+event.points+(event.dock.bonus?' · Bubble shield':''),1.8);
      }else{beep(220,.12);announce('Splash! Match the lane and release on NOW.',1.25);}
      break;
    case 'heart': tone([587,784,988]);sparkle(session.x,waterline-32,'#e88086');break;
    case 'danger': tone([180,120]);announce(event.reason,2);sparkle(session.x,waterline-5,'#ed927d');break;
    case 'miss': announce(event.reason,1.2);break;
    case 'shield': tone([430,750]);announce('BURBUR bubble saved you!',1.6);sparkle(session.x,waterline-25,'#bce8ed');break;
  }
}

function changePhase(){
  if(session.state==='play')return;
  releaseAll();
  if(session.state==='clear'){
    if(awarded)return;
    const cleared=bridge.clearRoute({points:session.points,life:session.life,sound});
    if(!cleared)return;
    awarded=true;
    banked=cleared.score;
    best=cleared.best;
    phase=cleared.final?'finale':'land';
    film=0;
    announce(cleared.final?'MEH MEH: Crew badge! My turn to paddle one day, lah.':level.exchange,3);
    tone(cleared.final?[523,659,784,1047,1319]:[523,659,784]);
    return;
  }
  phase='retry';
  $('cover-title').textContent=session.state==='dead'?'MAILBOAT KAPUT!':'TIDE TURNED!';
  $('cover-text').textContent='Delivered '+session.delivery+' / '+level.need+' · Retry starts this route with its entry LIFE and SCORE.';
  $('start').textContent='Retry route';
  $('cover').hidden=false;
  beep(145,.3);
}

function stats(){
  const score=phase==='play'&&session?initialScore+session.points:banked;
  $('score').textContent=score;
  $('best').textContent=best;
  $('life').textContent='♥ '.repeat(session?session.life:entryLife).trim()||'0';
  $('deliveries').textContent=(session?.delivery||0)+'/'+level.need;
}

function dialogue(x,y,text) {
  g.font='bold 9px monospace';
  const width=Math.min(308,Math.max(76,g.measureText(text).width+14));
  const xx=clamp(x-width/2,8,352-width);
  r(xx-1,y-1,width+2,18,'#394452');r(xx,y,width,16,'#fff3d4');
  p([[x-4,y+15],[x+5,y+15],[x,y+23]],'#394452');
  txt(text,xx+width/2,y+11,9);
}

function drawRun() {
  const time=session?.t||0;
  background(level,time*50);
  const x=session?.x||180;
  const dock=session&&ferryRules.nextDock(session);
  if(session){
    for(const other of [...session.docks].reverse()){
      const y=progressY(other.at-time);
      if(y>122&&y<344&&other.status!=='miss')dockArt(other,y-38,other===dock&&Math.abs(other.at-time)<=level.window);
    }
    for(const log of session.logs){
      const y=progressY(log.at-time);
      if(y>117&&y<390&&!log.used)crate(laneAt(log.lane,y),y);
    }
  }
  // Buddies take positions in the scene. BURBUR's express bubble is a one-hit shield.
  boss(326,157+bob(1,2),session?.combo?'good':'kopi',.72);
  const fishFollow=session?.shield?clamp(x-68,27,310):24;
  fish(fishFollow,(session?.shield?258:216)+bob(2,7),true);
  if(level.id==='gorge'||level.id==='lantern')oyen(36,149+bob(3,3),'chill',.47,1,Math.sin(t*8));
  if(session?.shield){
    g.strokeStyle='#c7f9ee';g.lineWidth=3;g.beginPath();g.ellipse(x,waterline+4,54,40,0,0,Math.PI*2);g.stroke();
  }
  if(dock&&phase==='play'){
    const until=dock.at-time;
    const lined=session.lane===dock.lane&&Math.abs(x-ferryRules.laneX[dock.lane])<=24;
    const now=Math.abs(until)<=level.window&&lined;
    const lx=ferryRules.laneX[dock.lane];
    r(lx-31,waterline-61,62,3,now?'#fff098':'#e8f9d78a');
    txt(now?'NOW':(['LEFT','CENTRE','RIGHT'][dock.lane]),lx,waterline-67,12,'#fff8c9');
    if(now&&!dockSignal)beep(700,.05,.012);
    dockSignal=now;
  }
  const charge=session?.charge!==null&&session?.charge!==undefined?time-session.charge:0;
  ferry(x,waterline+12,charge,false,Boolean(packetFlight?.hit));
  if(packetFlight){
    const q=Math.min(1,packetFlight.age/.36), end=packetFlight.dock?ferryRules.laneX[packetFlight.dock.lane]:packetFlight.x+38;
    packet(packetFlight.x+(end-packetFlight.x)*q,waterline+3-38*q-42*Math.sin(q*Math.PI),packetFlight.dock?.bonus);
  }
  for(const part of particles){
    g.globalAlpha=Math.min(1,part.age*2);r(part.x,part.y,3,3,part.color);
  }
  g.globalAlpha=1;
  if(phase==='ready')dialogue(181,222,'MEH MEH · RIVER POST');
  else if(session?.combo>0&&noticeTimer>0&&notice.includes('+'))dialogue(x,333,notice.split(' · ')[0]);
}

function drawLanding(){
  const q=Math.min(1,film/2.45);
  const next=bridge.nextLevel;
  background(film<1.35?level:next,film*145);
  ferry(180+Math.sin(film*3)*17,274-117*q,0,true);
  fish(96+q*51,267-q*127+bob(2),true);
  boss(308,164+bob(3),'good',.82);
  oyen(51,143+bob(4),'chill',.59);
  r(20,305,320,59,'#3e374d');r(23,308,314,53,'#fff0cf');
  txt(film<1.35?'GOOD GOOD! +60 ROUTE CLEAR':'JOM! '+next.name.toUpperCase(),180,334,14);
  txt(film<1.35?level.exchange:next.subtitle,180,352,9);
}

function frame(now){
  const dt=last?clamp((now-last)/1000,0,.05):0;
  last=now;
  t+=dt;
  if(phase==='play'){
    ferryRules.step(session,dt);
    for(const event of ferryRules.drain(session))eventFeedback(event);
    if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0)announce('Move to the marked lane. Hold SEND, release on NOW.',0);}
    if(packetFlight){packetFlight.age+=dt;if(packetFlight.age>.38)packetFlight=null;}
    for(const part of particles){part.age-=dt;part.x+=part.dx*dt;part.y+=part.dy*dt;}
    particles=particles.filter(part=>part.age>0);
    changePhase();
  }
  if(phase==='land'){
    film+=dt;
    drawLanding();
    if(film>=2.45){bridge.nextRoute();return;}
  }else if(phase==='finale'){
    film+=dt;
    finaleArt(level,film);
    if(film>=3.8)$('routes-back').hidden=false;
  }else drawRun();
  stats();
  animation=requestAnimationFrame(frame);
}

function press(action){
  if(phase!=='play')return;
  if(action==='send')ferryRules.hold(session);
  else ferryRules.steer(session,action==='left'?-1:1);
}
function release(action,cancelled){
  if(action==='send'&&session){
    if(cancelled)ferryRules.cancel(session);
    else ferryRules.release(session);
  }
}
function refreshControls(){
  for(const action of ['left','send','right']){
    $(action).toggleAttribute('data-held',[...activePointers.values(),...activeKeys].includes(action));
  }
}
function releaseAll(){
  activePointers.clear();activeKeys.clear();
  if(session)ferryRules.cancel(session);
  refreshControls();
}

for(const action of ['left','send','right']){
  const control=$(action);
  control.addEventListener('pointerdown',event=>{
    if(event.button!==0||phase!=='play'||[...activePointers.values()].includes(action))return;
    event.preventDefault();
    activePointers.set(event.pointerId,action);
    try{control.setPointerCapture(event.pointerId)}catch{}
    press(action);refreshControls();
  });
  const end=(event,cancelled)=>{
    if(activePointers.get(event.pointerId)!==action)return;
    activePointers.delete(event.pointerId);
    release(action,cancelled);refreshControls();
  };
  control.addEventListener('pointerup',event=>end(event,false));
  control.addEventListener('pointercancel',event=>end(event,true));
  control.addEventListener('lostpointercapture',event=>end(event,true));
}
const keys={ArrowLeft:'left',ArrowRight:'right',' ':'send'};
window.addEventListener('keydown',event=>{
  const action=keys[event.key];
  if(!action||phase!=='play'||event.repeat||event.target.closest('button:not(#left,#right,#send)'))return;
  event.preventDefault();
  activeKeys.add(action);press(action);refreshControls();
});
window.addEventListener('keyup',event=>{
  const action=keys[event.key];
  if(!action||!activeKeys.delete(action))return;
  release(action,false);refreshControls();
});
window.addEventListener('blur',releaseAll);
document.addEventListener('visibilitychange',()=>{
  releaseAll();
  cancelAnimationFrame(animation);
  last=0;
  if(!document.hidden)animation=requestAnimationFrame(frame);
});
for(const type of ['contextmenu','dragstart','selectstart'])document.addEventListener(type,event=>event.preventDefault());
$('start').onclick=restart;
$('routes-back').onclick=()=>bridge.goMenu();
$('sound').onclick=()=>{
  sound=!sound;
  $('sound').textContent=sound?'♫ ON':'♫ OFF';
  bridge.setSound(sound);
  if(sound)beep(520,.09);
};
requestAnimationFrame(frame);
