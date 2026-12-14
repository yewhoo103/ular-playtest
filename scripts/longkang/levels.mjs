// Each trace is a connected pipe run; intersections form tees or crosses.
export const levels = [
  {
    id:'bus', name:'Bus Stop Puddle', color:'#f8dfb2', water:'#12685e', size:3,
    intro:'Straighten the pipes so the bus stop drain can take the rain.',
    dialogue:'Kapas: I can hold the umbrella, CUO. You turn the pipes, lah.',
    traces:[[[0,1],[1,1],[1,0],[2,0]]],
    source:[0,1], drains:[[2,0]], turns:[[1,1,1],[1,0,3]],
  },
  {
    id:'market', name:'Pasar Awning', color:'#f7d8bc', water:'#15636c', size:4,
    intro:'Feed the stall drain. Open the purple gate if you also want to fill the optional herb pot.',
    dialogue:'Kapas: BURBUR says herbs need water. The satay uncle says his socks don’t.',
    traces:[[[0,2],[1,2],[2,2],[2,3],[3,3]],[[1,2],[1,1],[1,0]]],
    source:[0,2], drains:[[3,3]], optional:[1,0], valves:[[1,1]],
    turns:[[1,2,1],[2,2,2],[2,3,1]],
  },
  {
    id:'garden', name:'Kebun Split', color:'#e2edc5', water:'#125d72', size:5,
    intro:'Feed both garden drains. The fixed bronze pipes steer the two branches. The lotus pot is optional.',
    dialogue:'Kapas: OYEN tied ribbons to both beds. Follow the bronze pipes, not the cat.',
    traces:[[[0,2],[1,2],[2,2],[3,2],[3,1],[3,0],[4,0]],
      [[2,2],[2,3],[2,4],[3,4],[4,4]],[[1,2],[1,1],[1,0],[0,0]]],
    source:[0,2], drains:[[4,0],[4,4]], optional:[0,0], valves:[[1,1]],
    fixed:[[3,1],[2,3]], turns:[[1,2,2],[2,2,1],[3,2,3],[3,0,2],[2,4,1],[1,0,2]],
  },
  {
    id:'roof', name:'Rooftop Reunion', color:'#efe0ed', water:'#234f82', size:6,
    intro:'Feed all three drains. The lantern pot is optional.',
    dialogue:'Kapas: BOSS brought reports. I brought dry slippers.',
    traces:[[[0,3],[1,3],[2,3],[3,3],[4,3],[4,2],[4,1],[4,0],[5,0]],
      [[2,3],[2,2],[2,1],[2,0],[1,0],[0,0]],
      [[3,3],[3,4],[3,5],[4,5],[5,5]],
      [[1,3],[1,4],[1,5],[0,5]]],
    source:[0,3], drains:[[5,0],[0,0],[5,5]], optional:[0,5], valves:[[1,4]],
    fixed:[[4,1],[2,1],[3,4]], turns:[[1,3,1],[2,3,2],[3,3,1],[4,3,3],[4,0,1],[2,0,2],[3,5,1],[1,5,2]],
  },
];
