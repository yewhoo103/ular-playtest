export const radioRules=(()=>{
  const seconds=(stage,beat)=>{
    const {shift,bpm}=stage;
    const before=shift?Math.min(shift.beat,beat):beat;
    const after=shift?Math.max(0,beat-shift.beat):0;
    return before*60/bpm+after*60/(bpm*(shift?.rate||1));
  };
  function create(stage,life){
    const notes=stage.chart.map(([beat,pad,hold,bonus])=>({
      beat,at:2+seconds(stage,beat),end:hold?2+seconds(stage,beat+hold):null,pad,bonus:Boolean(bonus),status:'waiting',
    }));
    return {stage,life,notes,t:0,state:'play',held:new Map(),events:[],points:0,hits:0,perfect:0,
      combo:0,bestCombo:0,missDebt:0,misses:0,restored:false,echoReady:false,echoLeft:0,echoUsed:false,ace:false,
      minJump:.21,lastPress:-10};
  }
  const emit=(run,type,rest={})=>run.events.push({type,...rest});
  function miss(run,note,reason){
    if(run.state!=='play')return;
    if(note)note.status='miss';
    if(note?.bonus){emit(run,'extra');return;}
    run.combo=0;
    run.misses++;
    run.missDebt++;
    emit(run,'miss',{reason});
    if(run.missDebt===2){
      run.missDebt=0;run.life--;
      emit(run,'lifeLost');
      if(run.life<=0)run.state='dead';
    }
  }
  const windowFor=run=>run.stage.window+(run.echoLeft>0?.11:0);
  function finishNote(run,note,error,window){
    note.status='hit';
    const grade=error<=window*.27?'PERFECT':error<=window*.6?'GREAT':'GOOD';
    if(grade==='PERFECT')run.perfect++;
    if(!note.bonus){run.hits++;run.missDebt=0;}
    run.combo++;
    run.bestCombo=Math.max(run.bestCombo,run.combo);
    if(run.echoLeft>0)run.echoLeft--;
    if(!run.echoUsed&&run.combo>=4&&!run.echoReady){run.echoReady=true;emit(run,'ready');}
    if(!run.restored&&run.combo>=7&&run.life<3){run.life++;run.restored=true;emit(run,'heart');}
    const points=({GOOD:30,GREAT:48,PERFECT:65}[grade])+(note.bonus?25:0)+Math.min(18,(run.combo-1)*3);
    run.points+=points;
    emit(run,'hit',{note,grade,points});
  }
  function press(run,pad){
    if(run.state!=='play'||run.held.has(pad)||run.t-run.lastPress<run.minJump)return false;
    run.lastPress=run.t;
    const window=windowFor(run);
    const note=run.notes.find(n=>n.status==='waiting');
    if(!note||Math.abs(note.at-run.t)>window)return false;
    if(note.pad!==pad){miss(run,note,'Wrong pad. Match the colour and symbol.');return false;}
    const error=Math.abs(note.at-run.t);
    if(note.end!==null){
      note.status='held';run.held.set(pad,{note,error,window});emit(run,'hold',{note});return true;
    }
    finishNote(run,note,error,window);return true;
  }
  function release(run,pad,cancelled=false){
    const held=run.held.get(pad);
    if(!held)return;
    run.held.delete(pad);
    if(run.state!=='play')return;
    const error=Math.max(held.error,Math.abs(held.note.end-run.t));
    if(cancelled){miss(run,held.note,'Loop released. Try keeping the pad down until the tail.');return;}
    if(error>held.window){miss(run,held.note,'Loop broke. Release when the tail hits gold.');return;}
    finishNote(run,held.note,error,held.window);
  }
  function echo(run){
    if(run.state!=='play'||!run.echoReady||run.echoUsed)return;
    run.echoReady=false;run.echoUsed=true;run.echoLeft=2;emit(run,'echo');
  }
  function step(run,dt){
    if(run.state!=='play')return;
    run.t+=Math.max(0,Math.min(.05,dt));
    for(const note of run.notes){
      if(run.state!=='play')break;
      if(note.status==='held'&&run.t>note.end+(run.held.get(note.pad)?.window??windowFor(run))){
        release(run,note.pad);continue;
      }
      if(note.status==='waiting'&&run.t>note.at+windowFor(run))miss(run,note,'Missed the beat. Watch the gold line.');
    }
    const last=run.notes.at(-1);
    if(run.state!=='play'||run.t<(last.end||last.at)+.65)return;
    if(run.hits<run.stage.need){run.state='short';return;}
    run.ace=run.perfect===run.notes.length;
    run.points+=80+(run.ace?50:0);
    run.state='clear';
  }
  return {create,press,release,step,echo,seconds,drain:run=>run.events.splice(0)};
})();
