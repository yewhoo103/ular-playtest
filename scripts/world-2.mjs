import { nightMarket } from './world-2-content.mjs';

const menu = `<nav id="routes" aria-label="Choose an adventure">
  <div class="market-art" aria-hidden="true">✦ ▪ ✦</div>
  <h1>MAKAN ULAR</h1>
  <p class="market-title">World 2.0 · Night Market</p>
  <p>The family bus took a wrong turn. Now there’s kuih to collect, a longkang to clean, and one last BBQ before balik.</p>
  <button type="button" data-mode="original">World 1.0 <small>Original Experience</small></button>
  <button type="button" data-mode="market">World 2.0 <small>Direct Play</small></button>
  <button type="button" data-mode="adventure">Full Adventure <small>World 1.0 → World 2.0</small></button>
  <p class="slogan">Life already susah, ular chill lah.</p>
</nav>`;

const styles = `
header.experiment-header { display:grid; grid-template-columns: auto 1fr; align-items:center; gap:6px; }
header.experiment-header button { padding:5px 7px; min-width:48px; }
#routes {
  width:100%; max-width:420px; box-sizing:border-box; padding:16px;
  margin:0 auto; align-self:center;
  color:#fff1cc; background:#273957; border:3px solid #304b32; border-radius:8px;
  max-height:100%; overflow:auto;
}
#routes h1 { margin:3px 0; font-size:clamp(26px,8vw,39px); color:#d5ed76; }
#routes p { line-height:1.4; margin:7px 0 12px; }
#routes .market-title { font-size:16px; }
#routes button {
  display:block; margin:7px auto; width:100%; text-align:left; padding:7px 12px; color:#304b32;
}
#routes button small { display:block; font-size:12px; margin-top:2px; }
#routes button:focus-visible { outline:3px solid #fff8dd; outline-offset:2px; }
.market-art {
  color:#ffe298; font-size:21px; letter-spacing:.45em;
  border-bottom:3px solid #9b5b45;
  background:repeating-linear-gradient(90deg,#855960 0 28px,#ad735f 28px 56px);
}
header.experiment-header[hidden] { display:none; }
#stage:has(> #routes) { display:grid; align-items:center; padding:8px; }
`;

export function extendWorld({scenes, lift, template, replace}) {
  // Validate the small patches against the exact W1-derived source at build time.
  for (const stop of nightMarket) {
    let source = scenes[stop.source];
    for (const [before, after] of stop.edits) source = replace(source,before,after);
  }

  lift = replace(lift, 'const roof=worldBridge.floor===3;',
    'const roof=worldBridge.floor===3 || (worldBridge.market && worldBridge.floor===2);');
  template = replace(template,'MAKAN ULAR — World 1.0 Family Edition','MAKAN ULAR — World 2.0 Night Market Experiment');
  template = replace(template,'</head>', '<style>'+styles+'</style></head>');
  template = replace(template, '<header>WORLD 1.0 · FAMILY EDITION <div id="objective" aria-live="polite"></div></header>',
    '<header class="experiment-header" hidden><button id="routes-button" type="button">Menu</button><div><span id="world-title"></span><div id="objective" aria-live="polite"></div></div></header>');
  template = replace(template, '<div id="stage"></div>', '<div id="stage">'+menu+'</div>');

  template = replace(template, "const floors = ['CUO', 'BURBUR', 'OYEN', 'BOSS'];", `
const originalStops = ['CUO','BURBUR','OYEN','BOSS'].map((name, source) => ({
  name, source,
  gain:[400,500,600,800][source],
  cheer:['PANNAI ULAR!','PANNAI BURBUR!','PANNAI OYEN!'][source],
  arrival:['JOM BUR BUR!','MIAO MIAO!','BOSS BUSY BBQ!'][source]
}));
const marketStops = ${JSON.stringify(nightMarket).replaceAll('<','\\u003c')};
const menu = document.querySelector('#routes');
const header = document.querySelector('.experiment-header');
const worldTitle = document.querySelector('#world-title');
let mode = 'original';
let market = false;
let stops = originalStops;
let checkpoint = null;
function sourceFor(stop) {
  return (stop.edits || []).reduce((html,[before,after]) => html.replace(before,() => after), scenes[stop.source]);
}
`);
  template = replace(template,'const gains = [400, 500, 600, 800];','');
  template = replace(template,"const storageKey = 'makanUlar.w1-d03';","const storageKey = 'makanUlar.world-2-experiment.v1';");
  template = replace(template,"JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem('makanUlar.w1-d02'))",
    'JSON.parse(localStorage.getItem(storageKey))');
  template = replace(template, 'let best = Number.isFinite(saved.best) ? Math.max(0, saved.best) : 0;',
    'const bestByMode = saved.bestByMode || {};\nlet best = 0;');
  template = replace(template, 'JSON.stringify({best, cuoRounds, seen: [...seen]})','JSON.stringify({bestByMode, cuoRounds, seen: [...seen]})');
  template = replace(template, 'best = score;\n    persist();','best = score;\n    bestByMode[mode] = score;\n    persist();');

  template = replace(template, 'const target = run.score + gains[index];','const stop = stops[index];\n  const target = run.score + stop.gain;');
  template = replace(template, "frame.title = transition ? 'Elevator to ' + floors[index + 1] : floors[index];",
    "frame.title = transition ? 'Elevator to ' + stops[index + 1].name : stop.name;");
  template = replace(template, "'0' + floor + 'F ' + floors[index] + ' · TARGET ' + target + ' (+' + gains[index] + ')'",
    "(market ? 'M' + floor : '0' + floor + 'F') + ' ' + stop.name + ' · TARGET ' + target + ' (+' + stop.gain + ')'");
  template = replace(template, '...run, best, floor, ...transition,','...run, best, floor, market, ...transition,');
  template = replace(template, "fromFloor: '0' + floor + 'F',","fromFloor: market ? 'M'+floor : '0' + floor + 'F',");
  template = replace(template, "toFloor: '0' + (floor + 1) + 'F',","toFloor: market ? 'M'+(floor+1) : '0' + (floor + 1) + 'F',");
  template = replace(template, "cheer: ['PANNAI ULAR!', 'PANNAI BURBUR!', 'PANNAI OYEN!'][index],","cheer: stop.cheer,");
  template = replace(template, "arrival: ['JOM BUR BUR!', 'MIAO MIAO!', 'BOSS BUSY BBQ!'][index],","arrival: stop.arrival,");
  template = replace(template, "showFilm('lift-' + floor);","showFilm((market?'market-':'')+'lift-' + floor);");
  template = replace(template, "showFilm('finale');","showFilm(market?'market-finale':'finale');");
  template = replace(template, 'requestAnimationFrame(() => mount(lift, next));',
    'requestAnimationFrame(() => {if(frame.isConnected) mount(lift, next)});');
  template = replace(template, 'requestAnimationFrame(() => mount(scenes[index]));\n      }', `requestAnimationFrame(() => {if(frame.isConnected) mount(sourceFor(stops[index]))});
      } else if(mode==='adventure' && !market) {
        requestAnimationFrame(() => {
          if(!frame.isConnected) return;
          checkpoint = {...run};
          market = true;
          stops = marketStops;
          index = 0;
          worldTitle.textContent = 'WORLD 2.0 · BUS ARRIVED';
          mount(sourceFor(stops[0]));
        });
      }`);
  template = replace(template, 'run = { score: 0, life: 1, sound: run.sound };\n      index = 0;\n      mount(scenes[0]);',
    "run = checkpoint ? {...checkpoint, sound:run.sound} : {score:0, life:1, sound:run.sound};\n      index = 0;\n      mount(sourceFor(stops[0]));");
  template = replace(template, 'mount(scenes[0]);\n</script>', `function begin(selected) {
  mode = selected;
  market = selected==='market';
  stops = market ? marketStops : originalStops;
  index = 0;
  best = bestByMode[mode] || 0;
  checkpoint = null;
  run = {score:0,life:1,sound:run.sound};
  worldTitle.textContent = market ? 'WORLD 2.0 · NIGHT MARKET' : 'WORLD 1.0 · FAMILY EDITION';
  header.hidden = false;
  mount(sourceFor(stops[0]));
}
for (const button of menu.querySelectorAll('[data-mode]')) {
  button.onclick = () => begin(button.dataset.mode);
}
document.querySelector('#routes-button').onclick = () => {
  film = null;
  travel.hidden = true;
  header.hidden = true;
  stage.replaceChildren(menu);
};
</script>`);
  return {scenes,lift,template};
}
