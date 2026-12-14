import { ferryLevels } from './routes.mjs';

const tuning=[
  {window:.86, need:3,
    cue:'Match the dock lane, hold SEND to green, then release on NOW. Aim for the middle of the window.',
    exchange:'BOSS: Kopi sampai! Stamp the receipt before I drink it.',
    docks:[[4.8,1],[9.4,0],[13.4,2,true],[17.9,1],[22.35,0]], logs:[]},
  {window:.78, need:3, starterBubble:true,
    cue:'Crates drift sideways. BURBUR gives you a starter bubble. Express mail refills it.',
    intro:'BURBUR: First bump covered, lah. Read the drifting crates before steering.',
    docks:[[4.2,0],[8.2,2],[12,1,true],[15.2,0],[18.8,2]],
    logs:[[6.2,0,28],[10.1,2,-31],[13.8,1,24],[16.6,0,28]]},
  {window:.69, need:4,
    cue:'The tide pulses. At two marked piers, choose regular mail or the tighter yellow express window.',
    docks:[[4,2],[7.65,0],[11.35,1,false,2],[14.35,2,true],[17.65,0,false,1],[21,2]],
    logs:[[5.9,2,-30],[9.5,0,28],[13,1,22],[15.7,2,-34],[19.1,0,28]]},
  {window:.59, need:5,
    cue:'Read the tide, drifting crates and forked piers together. A four-Buddy chain can start DJ Fever.',
    docks:[[3.9,1],[7.05,2],[10.15,0,false,1],[12.7,1,true],[15.65,2],[18.8,0,false,2],[21.8,1],[24.55,2,true]],
    logs:[[5.7,1,34],[8.7,2,-29],[11.45,0,33],[14.15,1,-32],[17.25,2,-31],[20.2,0,36],[23.15,1,29]]},
];

export const advancedLevels=ferryLevels.map((level,i)=>({...level,...tuning[i]}));
