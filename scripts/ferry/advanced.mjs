// Round 04 adds encounter/reward policy to the existing ferry input and session model.
export const advancedRiver = (base) => {
  const {laneX,chargeMin,chargeMax}=base;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const currentAt = s => {
    if(!s.level.current)return 0;
    const wave=Math.sin(s.t*2.25), pulse=Math.sin(s.t*.68);
    return wave*s.level.current+pulse*4;
  };
  const obstacleX=(log,t)=>laneX[log.lane]+(log.sweep||0)*Math.sin((t-log.at)*1.8+.8);
  const event=(s,type,fields={})=>s.events.push({type,...fields});
  const fever=(s)=>s.t<s.feverUntil&&s.feverStamps>0;

  function create(level,life){
    const s=base.create(level,life);
    s.docks.forEach((dock,i)=>dock.alt=level.docks[i][3]??null);
    s.logs.forEach((log,i)=>log.sweep=level.logs[i][2]||0);
    return Object.assign(s,{
      shield:Boolean(level.starterBubble), missDebt:0, strikes:0, feverUntil:0, feverStamps:0, partyUsed:false, perfectClear:false,
      crew:{cuo:false,bur:false,boss:false,meh:false}, grades:{GOOD:0,GREAT:0,PERFECT:0},
      bestCombo:0, recovered:false, steered:false, completedOptional:0,
    });
  }
  function steer(s,direction){
    const lane=s.lane;
    base.steer(s,direction);
    if(lane!==s.lane)s.steered=true;
  }

  function laneOffer(s,dock,lane=s.lane){
    if(!dock)return null;
    if(lane===dock.lane)return {express:dock.bonus,window:s.level.window};
    if(lane===dock.alt)return {express:true,window:s.level.window*.73};
    return null;
  }
  function ready(s,dock){
    const offer=laneOffer(s,dock);
    return Boolean(offer && Math.abs(s.t-dock.at)<=offer.window && Math.abs(s.x-laneX[s.lane])<=24);
  }
  function grading(error,power){
    // The charge floor stays friendly. Narrow timing *and* charge accuracy earn top grades.
    if(error<=.23&&power>=.50&&power<=.72)return 'PERFECT';
    if(error<=.56&&power>=.44&&power<=.82)return 'GREAT';
    return 'GOOD';
  }
  function assist(s,name){
    if(s.crew[name])return;
    s.crew[name]=true;
    event(s,'assist',{name});
  }
  function checkParty(s){
    if(s.partyUsed||!Object.values(s.crew).every(Boolean))return;
    s.partyUsed=true;
    s.feverUntil=s.t+11;
    s.feverStamps=2;
    event(s,'fever');
  }
  function lose(s,cause,reason){
    if(s.state!=='play'||s.t<s.guardUntil)return;
    s.life--;
    s.combo=0;
    s.strikes++;
    s.guardUntil=s.t+.75;
    event(s,'danger',{cause,reason});
    if(s.life<=0)s.state='dead';
  }

  function release(s){
    if(s.charge===null||s.state!=='play')return;
    const power=s.t-s.charge;
    base.cancel(s);
    if(power<chargeMin||power>chargeMax){event(s,'weak',{power});return;}
    const dock=base.nextDock(s);
    if(!ready(s,dock)){event(s,'throw',{hit:false});return;}
    const offer=laneOffer(s,dock);
    const grade=grading(Math.abs(s.t-dock.at)/offer.window,power);
    // A fork represents one parcel, regardless of which dock receives it.
    dock.status='hit';
    const recipient={...dock,lane:s.lane,bonus:offer.express};
    if(!dock.bonus){s.delivery++;s.missDebt=0;}
    if(offer.express)s.completedOptional++;
    s.grades[grade]++;
    s.combo++;
    s.bestCombo=Math.max(s.bestCombo,s.combo);
    const bonus=fever(s)?10:0;
    if(bonus)s.feverStamps--;
    const points=(offer.express?65:40)+({GOOD:0,GREAT:12,PERFECT:25}[grade])
      +Math.min(16,(s.combo-1)*4)+bonus;
    s.points+=points;
    if(s.steered)assist(s,'cuo');
    if(grade!=='GOOD')assist(s,'boss');
    if(offer.express){s.shield=true;assist(s,'bur');}
    if(s.combo>=3)assist(s,'meh');
    if(s.combo>=4&&!s.recovered&&s.life<3){
      s.recovered=true;s.life++;event(s,'heart');
    }
    event(s,'throw',{hit:true,points,grade,perfect:grade==='PERFECT',dock:recipient,combo:s.combo,bonus});
    checkParty(s);
  }

  function step(s,dt){
    if(s.state!=='play')return;
    const elapsed=clamp(dt,0,.05);
    s.t+=elapsed;
    s.x+=(laneX[s.lane]+currentAt(s)-s.x)*Math.min(1,elapsed*11);
    for(const log of s.logs){
      if(log.used||s.t<log.at)continue;
      log.used=true;
      const gap=Math.abs(s.x-obstacleX(log,s.t));
      if(gap>=27){
        if(gap<96&&s.steered)assist(s,'bur');
        continue;
      }
      if(s.t<s.guardUntil)continue;
      if(s.shield){s.shield=false;assist(s,'bur');event(s,'shield');}
      else lose(s,'crate','BONK! BOSS: Crate says no parking. −1 LIFE');
    }
    for(const dock of s.docks){
      if(dock.status!=='open'||s.t<=dock.at+s.level.window)continue;
      dock.status='miss';
      if(dock.bonus){event(s,'expressMiss',{reason:'Express passed · no LIFE lost.'});continue;}
      s.misses++;s.combo=0;s.missDebt++;
      if(s.missDebt===2){
        s.missDebt=0;
        lose(s,'misses','MEH MEH: Two docks in a row! −1 LIFE');
      }else event(s,'miss',{reason:'MEH MEH: One regular dock missed. Another in a row costs LIFE.'});
    }
    checkParty(s);
    if(s.t<s.docks.at(-1).at+s.level.window+.7||s.state!=='play')return;
    if(s.delivery<s.level.need){s.state='short';return;}
    s.perfectClear=s.misses===0&&s.strikes===0&&s.grades.PERFECT===s.docks.length;
    s.points+=60+(s.perfectClear?50:0);
    s.state='clear';
  }
  return {...base,create,steer,release,step,ready,laneOffer,obstacleX,currentAt,fever,grading};
};
