const touchCSS = `<style>
html, body, body * {
  -webkit-user-select: none !important;
  user-select: none !important;
  -webkit-touch-callout: none !important;
  -webkit-tap-highlight-color: transparent !important;
  -webkit-user-drag: none !important;
}
#controls, #controls button { touch-action: none; }
</style>`;

const touchGuards = `<script>
for (const event of ['contextmenu', 'selectstart', 'dragstart']) {
  document.addEventListener(event, event => event.preventDefault(), true);
}
</script>`;

function protectTouch(html) {
  return html.replace(/<script>/, touchCSS + touchGuards + '<script>');
}

function heldInput(directions, setDirection, canMove = '() => true') {
  return `
const clearHeldInput = (() => {
  let owner = null;
  const apply = ${setDirection};
  const canMove = ${canMove};

  function clear(event) {
    if (event && owner !== event.pointerId) return;
    owner = null;
    apply(null);
  }

  for (const direction of ${JSON.stringify(directions)}) {
    const button = $(direction);
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      if (!canMove()) return;
      owner = event.pointerId;
      apply(direction);
      try { button.setPointerCapture(owner); } catch {}
    });
    button.addEventListener('lostpointercapture', clear);
  }
  window.addEventListener('pointerup', clear, true);
  window.addEventListener('pointercancel', clear, true);
  window.addEventListener('blur', () => clear());
  window.addEventListener('pagehide', () => clear());
  document.addEventListener('visibilitychange', () => clear());
  return clear;
})();
`;
}

export function buildD02({scenes, lift, template, replace}) {
  const horizontal = ['left', 'right'];
  const fourDirections = [...horizontal, 'up', 'down'];
  const xy = "direction => { L = direction === 'left'; R = direction === 'right'; U = direction === 'up'; D = direction === 'down'; v = 0; }";
  const xOnly = "direction => { L = direction === 'left'; R = direction === 'right'; v = 0; }";
  const bindings = [
    heldInput(horizontal, xOnly, "() => state === 'play' && !job"),
    heldInput(horizontal, xOnly),
    heldInput(fourDirections, xy),
    heldInput(fourDirections, xy),
  ];

  const pages = scenes.map((source, index) => {
    const bindingBlock = index === 0
      ? /function bind\(id,d\)\{.*?(?=sound = worldBridge\.sound;)/s
      : /function bind\(id,d\)\{.*?(?=\$\('start'\)\.onclick)/s;
    source = replace(source, bindingBlock, bindings[index]);
    return protectTouch(source);
  });

  let [cuo] = pages;
  cuo = replace(cuo, 'if(active){dir=c<0?-1:1;', 'if(active){if(v*c<0)v=0;dir=c<0?-1:1;');
  cuo = replace(cuo, 'x=clamp(x+v*dt,25,335);',
    'x=clamp(x+v*dt,25,335);if((x===25&&v<0)||(x===335&&v>0))v=0;');
  cuo = replace(cuo, 'job={k:i.k,time:0,from:x,tx:q[0],ty:q[1]};v=0;',
    'job={k:i.k,time:0,from:x,tx:q[0],ty:q[1]};clearHeldInput();');
  cuo = replace(cuo, 'x=job.from;job=null;protect=1.5;v=0;',
    'x=clamp(job.from,25,335);job=null;protect=1.5;clearHeldInput();');
  cuo = replace(cuo, 'Math.abs(i.x-x)<27&&Math.abs(i.y-315)<24',
    "Math.abs(i.x-x)<27&&Math.abs(i.y-315)<24&&(protect<=0||!['report','cloth','books'].includes(i.k))");
  cuo = replace(cuo, 'best = worldBridge.best;', 'best = worldBridge.best; rounds = worldBridge.cuoRounds;');
  cuo = replace(cuo, 'rounds++;', 'rounds++; worldBridge.saveCuoRounds(rounds);');
  pages[0] = cuo;

  template = replace(template, 'const targets = [400, 500, 600, 800];', 'const gains = [400, 500, 600, 800];');
  template = replace(template, "const storageKey = 'makanUlar.w1-d01';", "const storageKey = 'makanUlar.w1-d02';");
  template = replace(template, 'const seen =', 'let cuoRounds = Number.isSafeInteger(saved.cuoRounds) && saved.cuoRounds > 0 ? saved.cuoRounds : 0;\nconst seen =');
  template = replace(template, 'JSON.stringify({best, seen: [...seen]})', 'JSON.stringify({best, cuoRounds, seen: [...seen]})');
  template = replace(template, '...run, best, floor, ...transition,', `...run, best, floor, ...transition,
    cuoRounds,
    saveCuoRounds(rounds) {
      cuoRounds = rounds;
      persist();
    },`);
  template = replace(template, 'const floor = index + 1;', 'const floor = index + 1;\n  const target = run.score + gains[index];');
  template = replace(template, "' · TARGET ' + targets[index]", "' · TARGET ' + target + ' (+' + gains[index] + ')'");
  template = replace(template, 'score >= targets[floor - 1]', 'score >= target');
  return {scenes: pages, lift: protectTouch(lift), template: protectTouch(template)};
}
