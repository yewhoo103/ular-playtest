// Stops are spaced around a shared steering, charge, and timed delivery loop.
const config = [
  {
    id:'jetty', name:'Kampung Jetty', subtitle:'MEH MEH · POS MALAM',
    cue:'Steer to the dock lane. Hold SEND to green, release when NOW lights up.',
    intro:'MEH MEH: Pos malam! Kopi for BOSS, no extra flood please.',
    exchange:'BOSS: Kopi sampai! Good good.', window:.8, need:3,
    docks:[[4.8,1],[9.4,0],[14,2],[18.3,1],[22.35,0,true]], logs:[],
    palette:['#a9d4c5','#ffd9a1','#547962','#297a77','#bc9365','#fff1c5'],
  },
  {
    id:'pasar', name:'Pasar Apung', subtitle:'BURBUR · FLOATING MARKET',
    cue:'Give floating crates a wide berth. Yellow docks carry optional express mail.',
    intro:'BURBUR: Bur bur! Mind the crates. I’m the bubble insurance.',
    exchange:'MEH MEH: Satay order delivered. Receipt? Aiyoh.',
    window:.76, need:3, docks:[[4.2,0],[8.2,2],[12,1],[15.2,0,true],[18.8,2]],
    logs:[[6.2,0],[10.1,2],[13.8,1],[16.6,0]],
    palette:['#db9a9f','#ffd9a8','#886b83','#367779','#cf8b63','#ffe782'],
  },
  {
    id:'gorge', name:'Batu Gorge', subtitle:'OYEN · ECHO PASS',
    cue:'The current rocks the boat. Set your lane early and keep the charge in green.',
    intro:'OYEN: Miao, I put arrows on the cliffs. Don’t follow my yarn.',
    exchange:'OYEN: Box received. Finally, a bigger box.', window:.63, need:4, current:8,
    docks:[[4,2],[7.65,0],[11.35,1],[14.35,2,true],[17.65,0],[21,2]],
    logs:[[5.9,2],[9.5,0],[13,1],[15.7,2],[19.1,0]],
    palette:['#adb9db','#ffdfad','#686e91','#436e9b','#8d8599','#d9f1fa'],
  },
  {
    id:'lantern', name:'Lantern Harbour', subtitle:'BOSS · LAST POST',
    cue:'Three clean calls build a streak. The last yellow dock takes the express stamp.',
    intro:'BOSS: Last post, gang! Deliver the report before it becomes a fish.',
    exchange:'BOSS: Report dry! Full marks, lah.', window:.54, need:5, current:11,
    docks:[[3.9,1],[7.05,2],[10.15,0],[12.7,1,true],[15.65,2],[18.8,0],[21.8,1],[24.55,2,true]],
    logs:[[5.7,1],[8.7,2],[11.45,0],[14.15,1],[17.25,2],[20.2,0],[23.15,1]],
    palette:['#393458','#fccb79','#796087','#305277','#9c6b79','#ffd875'],
  },
];
export const ferryLevels = config;
