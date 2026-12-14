import assert from 'node:assert/strict';
import {ferryRules} from '../scripts/ferry/rules.mjs';
import {ferryLevels} from '../scripts/ferry/routes.mjs';
import {advancedRiver} from '../scripts/ferry/advanced.mjs';
import {advancedLevels} from '../scripts/ferry/doe-04-routes.mjs';

const upgraded=advancedRiver(ferryRules);

function rng(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
}

function randomPlay(rules,level,seed){
  const random=rng(seed);
  const run=rules.create(level,1);
  let steerAt=0,sendAt=0,releaseAt=Infinity;
  while(run.state==='play'){
    if(run.t>=steerAt){rules.steer(run,random()<.5?-1:1);steerAt=run.t+.1+random()*.8;}
    if(run.t>=sendAt){rules.hold(run);releaseAt=run.t+.05+random()*1.15;sendAt=releaseAt+.12+random()*.8;}
    if(run.t>=releaseAt){rules.release(run);releaseAt=Infinity;}
    rules.step(run,.025);rules.drain(run);
  }
  return run;
}

function intentionalPlay(rules,level,seed,skilled,life=1){
  const random=rng(seed);
  const run=rules.create(level,life);
  const agenda=[];
  for(const dock of run.docks){
    if(random()<(skilled?.015:dock.bonus?.46:.08))continue;
    const lane=dock.alt!==undefined&&dock.alt!==null&&random()<(skilled?.65:.2)?dock.alt:dock.lane;
    const jitter=(random()-.5)*(skilled?.25:1.1);
    const hold=.61+(random()-.5)*(skilled?.15:.49);
    const releaseAt=dock.at+jitter;
    agenda.push([dock.at-(skilled?1.12:.95), 'steer',lane],
      [releaseAt-hold,'hold'],[releaseAt,'release']);
  }
  for(const log of run.logs){
    if(random()>(skilled?.99:.70))continue;
    const predicted=rules.obstacleX?rules.obstacleX(log,log.at):ferryRules.laneX[log.lane];
    agenda.push([log.at-.37,'dodge',predicted]);
  }
  agenda.sort((a,b)=>a[0]-b[0]);
  while(run.state==='play'){
    while(agenda.length&&agenda[0][0]<=run.t){
      const [,action,value]=agenda.shift();
      if(action==='steer')while(run.lane!==value)rules.steer(run,Math.sign(value-run.lane));
      if(action==='hold')rules.hold(run);
      if(action==='release')rules.release(run);
      if(action==='dodge'&&Math.abs(ferryRules.laneX[run.lane]-value)<42)
        rules.steer(run,run.lane===0?1:-1);
    }
    rules.step(run,.025);rules.drain(run);
  }
  return run;
}

const trials=400;
function measure(rules,levels,profile){
  return levels.map(level=>{
    let clears=0,points=0,fevers=0,perfects=0;
    for(let n=0;n<trials;n++){
      const seed=89123+9997*n;
      const run=profile==='random'?randomPlay(rules,level,seed):intentionalPlay(rules,level,seed,profile==='skilled');
      if(run.partyUsed)fevers++;
      if(run.perfectClear)perfects++;
      if(run.state!=='clear')continue;
      clears++;points+=run.points;
    }
    return {clears,mean:clears?Math.round(points/clears):0,fevers,perfects};
  });
}

const results={};
for(const profile of ['random','novice','skilled']){
  const before=measure(ferryRules,ferryLevels,profile);
  const after=measure(upgraded,advancedLevels,profile);
  results[profile]=after;
  console.log(profile,JSON.stringify({before,after}));
}
function fullClears(rules,levels,skilled){
  let wins=0;
  for(let seed=0;seed<trials;seed++){
    let life=1,legs=0;
    for(const [i,level] of levels.entries()){
      const result=intentionalPlay(rules,level,89123+9997*seed+i*555,skilled,life);
      if(result.state!=='clear')break;
      life=result.life;
      legs++;
    }
    if(legs===levels.length)wins++;
  }
  return wins;
}
const full={
  novice:[fullClears(ferryRules,ferryLevels,false),fullClears(upgraded,advancedLevels,false)],
  skilled:[fullClears(ferryRules,ferryLevels,true),fullClears(upgraded,advancedLevels,true)],
};
console.log('Full river without retries, carrying LIFE',JSON.stringify(full));
assert(full.novice[1]>full.novice[0]);
assert(full.skilled[1]>trials*.9);
assert(results.random[3].clears<=2);
assert(results.novice[0].clears>=trials*.75);
assert(results.novice[3].clears<results.novice[0].clears);
assert(results.skilled.every(result=>result.clears>=trials*.90));
assert(results.skilled[3].mean>results.novice[3].mean);
assert(results.skilled.some(result=>result.fevers>0));

const [level,,forkLevel]=advancedLevels;
const sample=upgraded.create(level,1);
const first=sample.docks[0];
sample.t=first.at;
sample.charge=sample.t-.62;
upgraded.release(sample);
assert.equal(sample.points,65);
assert.equal(sample.grades.PERFECT,1);
upgraded.release(sample);
assert.equal(sample.points,65);
assert.equal(upgraded.grading(.48,.61),'GREAT');
assert.equal(upgraded.grading(.92,.61),'GOOD');
assert.equal(upgraded.grading(.15,.61),'PERFECT');
const fork=upgraded.create(forkLevel,2);
fork.docks[0].status='miss';
fork.docks[1].status='miss';
const forked=fork.docks[2];
fork.t=forked.at;
fork.lane=forked.alt;
fork.x=ferryRules.laneX[forked.alt];
fork.charge=fork.t-.61;
upgraded.release(fork);
assert.equal(fork.points,90);
assert.equal(fork.delivery,1);
assert(fork.shield);
assert.equal(fork.docks[2].status,'hit');
fork.lane=forked.lane;
fork.x=ferryRules.laneX[forked.lane];
fork.charge=fork.t-.61;
upgraded.release(fork);
assert.equal(fork.points,90);
assert.equal(fork.delivery,1);

const collision=upgraded.create(advancedLevels[1],2);
collision.shield=true;
collision.t=collision.logs[0].at-.001;
collision.x=upgraded.obstacleX(collision.logs[0],collision.logs[0].at);
collision.lane=collision.logs[0].lane;
upgraded.step(collision,.005);
assert.equal(collision.life,2);
assert.equal(collision.shield,false);
assert(upgraded.drain(collision).some(e=>e.type==='shield'));
collision.t=collision.logs[1].at-.001;
collision.lane=collision.logs[1].lane;
collision.x=upgraded.obstacleX(collision.logs[1],collision.logs[1].at);
upgraded.step(collision,.005);
assert.equal(collision.life,1);
assert(upgraded.drain(collision).some(e=>e.cause==='crate'));

const misses=upgraded.create(level,2);
while(misses.t<level.docks[1][0]+level.window+.1)upgraded.step(misses,.04);
assert.equal(misses.life,1);
assert(upgraded.drain(misses).some(e=>e.cause==='misses'));

const correct=upgraded.create(level,1);
for(const dock of correct.docks){
  correct.t=dock.at;
  while(correct.lane!==dock.lane)upgraded.steer(correct,Math.sign(dock.lane-correct.lane));
  correct.x=ferryRules.laneX[dock.lane];
  correct.charge=correct.t-.61;
  upgraded.release(correct);
}
while(correct.state==='play')upgraded.step(correct,.04);
assert.equal(correct.state,'clear');
assert(correct.perfectClear);
assert(correct.partyUsed);
assert.equal(correct.points,520);
console.log('PASS grades, fork idempotence, shield and both LIFE loss paths, team activation, Perfect Clear');
