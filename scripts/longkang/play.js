(() => {
  const bridge = parent.worldScene;
  const {level, score, life: entryLife, best} = bridge;
  const $ = id => document.getElementById(id);
  const canvas = $('guide');
  const ink = canvas.getContext('2d');
  const labels = ['north','east','south','west'];
  const colors = {face:'#61506f', wool:'#fff1c4', shade:'#d7b9b5', muddy:'#9a5d54', light:'#fbd98d'};
  let board, life, turns, tries = 0, hints = 0, changed, preview, marked = -1, complete = false, lost = false;
  let celebration = false, previewLabel = false, animation = 0;
  const buttons = [];
  document.documentElement.dataset.site=level.id;
  document.documentElement.style.setProperty('--bank',level.color);
  document.documentElement.style.setProperty('--flow',level.water);
  $('scene').textContent=level.name;
  $('intro').textContent=level.intro;
  $('dialogue').textContent=level.dialogue;
  $('number').textContent='LONGKANG CREW · '+bridge.floor+' / 4';
  $('best').textContent=best;
  $('board').style.setProperty('--size',level.size);
  function announce(text) { $('feedback').textContent=text; }
  function stamp() {
    // Shared pixel-art rendering convention: integer canvas rectangles, no scaled sprite files.
    const r=(x,y,w,h,c)=>{ink.fillStyle=c;ink.fillRect(x,y,w,h);};
    ink.clearRect(0,0,92,48);
    const bounce=celebration?Math.round(Math.sin(performance.now()/130)*3):0;
    const y=11+bounce;
    r(3,39,58,3,'#817347');r(13,y+26,6,8,colors.face);r(37,y+25,6,9,colors.face);
    r(10,y+5,38,22,colors.face);r(14,y+4,30,21,colors.wool);
    r(11,y+11,13,13,colors.wool);r(17,y,12,9,colors.wool);r(28,y+1,12,9,colors.wool);
    r(30,y+8,19,15,colors.face);r(44,y+10,10,8,colors.shade);
    r(46,y+12,4,3,colors.muddy);
    const blinking=Math.floor(performance.now()/220)%17===0;
    r(35,y+11,3,blinking?1:4,'#fff6d5');r(42,y+11,3,blinking?1:4,'#fff6d5');
    r(39,y+18,4,2,'#dfad9f');r(18,y+25,22,4,'#368883');
    r(26,y+27,6,5,colors.light);
    // A different member of the crew accompanies Kapas at each drain.
    r(60,38,30,3,'#817347');
    const x=62, yy=20-bounce;
    if(level.id==='bus'){
      r(x,yy,23,15,'#577431');r(x+3,yy-2,17,14,'#bdd657');
      r(x+4,yy+2,7,4,'#273344');r(x+13,yy+2,6,4,'#273344');r(x-3,yy+13,25,4,'#789b45');
    }else if(level.id==='market'){
      r(x+4,yy,20,13,'#6cc5ca');r(x,yy+3,5,9,'#50949e');r(x+20,yy+3,2,3,'#273344');
      r(x+23,yy-4,3,3,'#f7f6e1');
    }else if(level.id==='garden'){
      r(x+4,yy-3,4,8,'#af694a');r(x+17,yy-3,4,8,'#af694a');r(x+4,yy+2,17,13,'#eaab6b');
      r(x+3,yy+12,20,6,'#ab7546');r(x+9,yy+6,2,2,'#273344');r(x+15,yy+6,2,2,'#273344');
    }else{
      r(x+5,yy-4,17,5,'#faf1cf');r(x+3,yy+1,21,4,'#815945');r(x+6,yy+5,15,10,'#d8af77');
      r(x+7,yy+7,5,3,'#273344');r(x+14,yy+7,5,3,'#273344');r(x+5,yy+15,16,4,'#faf1cf');
    }
    if(celebration){
      r(5,7,3,4,'#e27a61');r(55,4,4,4,'#e27a61');r(51,21,3,3,'#74bbc7');r(7,28,3,3,'#74bbc7');
    }
    animation=requestAnimationFrame(stamp);
  }
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(animation);
    if(!document.hidden)animation=requestAnimationFrame(stamp);
  });
  if(!document.hidden)animation=requestAnimationFrame(stamp);

  function draw() {
    const check=flowEngine.inspect(board,level.size);
    $('live').textContent=life;
    $('turns').textContent=turns;
    $('water').textContent=preview
      ? check.drains+' / '+level.drains.length+' drains · '+check.leaks.size+' leaks'
      : level.drains.length+' required '+(level.drains.length===1?'drain':'drains')+(level.optional?' + optional pot':'');
    $('pressure').disabled=complete||lost||!changed;
    $('hint').disabled=complete||lost;
    $('preview').disabled=lost||complete;
    for(const id of ['preview','hint','pressure'])$(id).hidden=lost||complete;
    $('preview').setAttribute('aria-pressed',String(preview));
    for(const [i,tile] of board.entries()){
      const button=buttons[i];
      button.dataset.type=tile.type;
      button.dataset.wet=String(preview&&check.wet.has(i));
      button.dataset.leak=String(preview&&check.leaks.has(i));
      button.dataset.marked=String(i===marked);
      button.dataset.open=String(tile.open);
      button.disabled=tile.type==='empty';
      button.setAttribute('aria-disabled',String(complete||lost||!['pipe','valve'].includes(tile.type)));
      const arms=labels.filter((_,index)=>tile.mask&(1<<index));
      for(const [side,arm] of [...button.querySelectorAll('.arm')].entries())arm.hidden=!(tile.mask&(1<<side));
      button.setAttribute('aria-label',tile.type==='empty'?'Blank':`${tile.type}${tile.type==='valve'?', '+(tile.open?'open':'shut'):''}, row ${Math.floor(i/level.size)+1}, column ${i%level.size+1}, ${arms.join(' and ')}`);
    }
  }

  function reset() {
    board=flowEngine.prepare(level);
    life=entryLife;turns=0;changed=true;preview=false;previewLabel=false;marked=-1;lost=false;
    $('retry').hidden=true;
    $('score').textContent=score;
    announce('Tap pipes to turn. Trace is free. Failed tests cost 1 LIFE.');
    draw();
  }

  for(let i=0;i<level.size**2;i++){
    const button=document.createElement('button');
    button.type='button';
    button.className='tile';
    button.innerHTML='<i class="arm north"></i><i class="arm east"></i><i class="arm south"></i><i class="arm west"></i><i class="hub"></i>';
    button.onclick=()=>{
      if(complete||lost)return;
      const tile=board[i];
      if(tile.type==='pipe')tile.mask=flowEngine.rotate(tile.mask);
      else if(tile.type==='valve')tile.open=!tile.open;
      else return;
      turns++; changed=true; marked=-1;
      if(!previewLabel)announce(tile.type==='valve'?(tile.open?'Gate open.':'Gate shut.'): 'Pipe turned.');
      draw();
    };
    buttons.push(button);
    $('board').appendChild(button);
  }
  $('preview').onclick=()=>{
    preview=!preview;previewLabel=preview;
    announce(preview?'Blue pipes carry water. Red marks an open leak.':'Trace hidden. Tap to turn a pipe.');
    draw();
  };
  $('hint').onclick=()=>{
    hints++;
    const index=board.findIndex(t=>t.type==='pipe'&&t.mask!==t.solution);
    marked=index;
    announce(index<0?'Kapas: Check the gate if you want the optional pot.':'Kapas: The marked pipe wants a turn, lah.');
    draw();
  };
  $('pressure').onclick=()=>{
    if(!changed||complete||lost)return;
    const result=flowEngine.inspect(board,level.size);
    preview=true;previewLabel=false;
    if(result.drains!==level.drains.length||result.leaks.size){
      tries++;life--;changed=false;
      lost=life===0;
      $('retry').hidden=!lost;
      announce(lost?'Boots soaked! Retry this board. Earlier points are safe.':'Pressure lost −1 LIFE. Check the red marks and dry drains.');
      draw();
      return;
    }
    const reward=flowEngine.reward({drains:result.drains,pot:result.pot,moves:turns,
      par:flowEngine.parFor(level),failed:tries,hints});
    const points=Object.values(reward).reduce((a,b)=>a+b,0);
    const resultOfClear=bridge.clearFlow({points,life});
    if(!resultOfClear)return;
    complete=true;celebration=true;
    $('score').textContent=resultOfClear.score;
    $('best').textContent=resultOfClear.best;
    $('dialogue').textContent=resultOfClear.final
      ? 'Kapas: Dry slippers for everyone. My first official crew badge, lah!'
      : 'Kapas: Drain clear! Your turn at the next floodgate.';
    $('next').textContent=resultOfClear.final?'Back to routes':'Next drain';
    $('next').hidden=false;
    const details=Object.entries(reward).filter(([,n])=>n>0).map(([label,n])=>label+' '+n);
    announce('+'+points+' · '+details.join(' · ')+(resultOfClear.final?' · KAPAS UNLOCKED':''));
    if(resultOfClear.final)$('number').textContent='🐑 KAPAS UNLOCKED · FUTURE CREW';
    draw();
  };
  $('retry').onclick=reset;
  $('next').onclick=()=>bridge.nextFlow();
  reset();
})();
