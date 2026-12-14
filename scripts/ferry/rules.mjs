export const ferryRules = (() => {
  const chargeMin=.38, chargeMax=.95;
  const laneX=[100,180,260];
  const limit=(value,min,max)=>Math.max(min,Math.min(max,value));

  function create(level,life) {
    return {
      level,life,t:0,x:180,lane:1,delivery:0,points:0,combo:0,misses:0,shield:false,
      charge:null,guardUntil:0,
      docks:level.docks.map(([at,lane,bonus])=>({at,lane,bonus:Boolean(bonus),status:'open'})),
      logs:level.logs.map(([at,lane])=>({at,lane,used:false})),
      state:'play', events:[],
    };
  }

  const lanePosition=(s)=>laneX[s.lane]+Math.sin(s.t*2.25)*(s.level.current||0);
  const nextDock=s=>s.docks.find(d=>d.status==='open');
  const steer=(s,direction)=>{if(s.state==='play')s.lane=limit(s.lane+direction,0,2);};
  const hold=s=>{if(s.state==='play'&&s.charge===null)s.charge=s.t;};
  const cancel=s=>{s.charge=null;};

  function lose(s,reason) {
    if(s.state!=='play')return;
    s.combo=0;
    s.guardUntil=s.t+.75;
    s.life--;
    s.events.push({type:'danger',reason});
    if(s.life<=0)s.state='dead';
  }

  function release(s) {
    if(s.charge===null||s.state!=='play')return;
    const power=s.t-s.charge;
    cancel(s);
    if(power<chargeMin||power>chargeMax){s.events.push({type:'weak',power});return;}
    const dock=nextDock(s);
    const delta=dock?Math.abs(s.t-dock.at):Infinity;
    if(!dock||delta>s.level.window||s.lane!==dock.lane||Math.abs(s.x-laneX[dock.lane])>24) {
      s.events.push({type:'throw',hit:false});return;
    }
    dock.status='hit';
    if(!dock.bonus)s.delivery++;
    const perfect=delta<=s.level.window*.42&&power>=.48&&power<=.76;
    s.combo++;
    const points=(dock.bonus?65:40)+(perfect?20:0)+(s.combo%3===0?15:0);
    s.points+=points;
    if(dock.bonus)s.shield=true;
    if(s.combo%3===0&&s.life<3){
      s.life++;
      s.events.push({type:'heart'});
    }
    s.events.push({type:'throw',hit:true,points,perfect,dock});
  }

  function step(s,dt) {
    if(s.state!=='play')return;
    s.t+=limit(dt,0,.05);
    s.x+=(lanePosition(s)-s.x)*Math.min(1,limit(dt,0,.05)*11);
    for(const log of s.logs){
      if(log.used||s.t<log.at)continue;
      log.used=true;
      if(Math.abs(s.x-laneX[log.lane])>=28||s.t<s.guardUntil)continue;
      if(s.shield){s.shield=false;s.events.push({type:'shield'});}
      else lose(s,'CRATE! −1 LIFE');
    }
    for(const dock of s.docks){
      if(dock.status!=='open'||s.t<=dock.at+s.level.window)continue;
      dock.status='miss';
      if(!dock.bonus){
        s.combo=0;
        s.misses++;
        s.events.push({type:'miss',reason:'Dock missed · next one, lah!'});
        if(s.misses%2===0)lose(s,'TWO DOCKS MISSED · −1 LIFE');
      }
    }
    const finish=s.docks.at(-1).at+s.level.window+.7;
    if(s.t>=finish&&s.state==='play'){
      if(s.delivery>=s.level.need){
        s.points+=60;
        s.state='clear';
      }else s.state='short';
    }
  }

  const drain=s=>s.events.splice(0);
  return {create,step,steer,hold,release,cancel,drain,nextDock,chargeMin,chargeMax,laneX};
})();
