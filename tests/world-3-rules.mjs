import assert from 'node:assert/strict';
import {radioRules as rules} from '../scripts/radio/rules.mjs';
import {radioStages} from '../scripts/radio/tracks.mjs';

let seed=12823;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2**32;
}
function advance(run,until){
  while(run.t<until-1e-8&&run.state==='play'){
    rules.step(run,Math.min(.04,until-run.t));
    rules.drain(run);
  }
}
function intentional(stage,jitter){
  const run=rules.create(stage,2);
  for(const note of run.notes){
    advance(run,note.at+jitter());
    rules.press(run,note.pad);
    if(note.end)advance(run,note.end+jitter());
    rules.release(run,note.pad);
  }
  advance(run,30);
  return run;
}
assert.equal(radioStages.length,5);
for(const stage of radioStages){
  const perfect=intentional(stage,()=>0);
  assert.equal(perfect.state,'clear');
  assert.equal(perfect.ace,true);
  assert.equal(perfect.life,3);
  assert.equal(perfect.points,130+perfect.notes.reduce((score,note,i)=>score+65+Math.min(18,i*3)+(note.bonus?25:0),0));
  rules.press(perfect,2);
  advance(perfect,40);
  const randomWins=Array.from({length:300},()=>{
    const run=rules.create(stage,2);
    for(let t=1.7;t<26&&run.state==='play';t+=.11+random()*.48){
      advance(run,t);
      const pad=Math.floor(random()*3);
      rules.press(run,pad);
      if(random()<.3)advance(run,t+.3);
      rules.release(run,pad);
    }
    return run.state==='clear';
  }).filter(Boolean).length;
  const noviceWins=Array.from({length:300},()=>intentional(stage,()=>.24*(random()-.5)).state==='clear').filter(Boolean).length;
  assert(randomWins<15,stage.id+' random-input win rate');
  assert(noviceWins>=240,stage.id+' cue-following win rate');
  console.log(stage.name+' · perfect '+perfect.points+' · random '+randomWins+'/300 · cue-following with ±120ms jitter '+noviceWins+'/300');
}
