import { reconcileScenes } from './w1-d03-gameplay.mjs';

const sceneFit = `<style>
html, body { height: 100%; margin: 0 auto; }
body #ular15, body main {
  box-sizing: border-box;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 6px 8px;
}
body #ular15 > *, body main > * { flex: none; }
body #ular15 .world, body main #game { flex: 1 1 0; min-height: 0; }
body #ular15 .world { display: grid; grid-template-rows: minmax(0,1fr); }
body #ular15 #game, body main #game {
  display: block;
  height: 100%;
  width: 100%;
  min-width: 0;
  object-fit: contain;
}
body main #game { height: 0; }
body #ular15 h1, body main h1 { margin: 4px 0; font-size: clamp(18px, 6vw, 28px); }
body #ular15 .slogan { padding: 2px; }
body #ular15 .stats { margin: 3px 0; }
body #ular15 .stats strong { font-size: 20px; margin-top: 2px; }
body #ular15 #life, body main #life { height: 29px; object-fit: contain; }
body main #stats { padding: 2px; }
body #ular15 #msg, body main #msg {
  padding: 3px 0;
  min-height: 20px;
}
body #ular15 .lap { padding: 1px; }
body #ular15 #hunger, body main #lap { height: 27px; object-fit: contain; }
body #ular15 #controls, body main #controls { margin: 4px 0; gap: 3px; }
body #ular15 #controls button, body main #controls button {
  min-width: 44px;
  min-height: 44px;
  padding: 0;
}
body #controls canvas { width: 100%; height: 36px; object-fit: contain; }
body #ular15 .tools, body main section { margin: 3px 0; }
body #ular15 .tools button, body main #mute, body main #start { padding: 3px 7px; min-height: 28px; }
body #ular15 footer, body main small { margin: 2px 0; }
body #ular15 #cover {
  padding: 5px;
  overflow: auto;
  justify-content: safe center;
}
body #ular15 #hero { width: min(140px, 50%); max-height: 29%; object-fit: contain; }
body #ular15 #cover h2 { margin: 2px 0; font-size: clamp(14px, 5vw, 21px); }
body #ular15 #cover p { margin: 2px 0; line-height: 1.2; }
body #ular15 #cover button { padding: 5px; min-height: 44px; }
@media (orientation: landscape) and (max-height: 520px) {
  body { max-width: none; }
  body #ular15, body main {
    max-width: none;
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: repeat(12, auto) minmax(0,1fr);
    column-gap: 6px;
    padding: 3px;
  }
  body #ular15 > *, body main > * { grid-column: 2; }
  body #ular15 .world, body main #game {
    grid-column: 1;
    grid-row: 1 / -1;
  }
  body main #game { height: 100%; }
  body #ular15 h1, body main h1 { font-size: 18px; }
  body #ular15 #down { grid-row: 2; }
}
</style>`;

const liftFit = `<style>
html, body { height: 100%; padding: 0; margin: 0; }
body { display: grid; place-items: center; }
#game { box-sizing: border-box; width: min(100%, 420px, calc(100vh * 360 / 390)); height: auto; }
</style>`;

function fixedFrameSource(source) {
  return source.replace(/<script>\s*new ResizeObserver\(\(\) => parent\.worldScene\.resize\(document\.body\.scrollHeight\)\)\s*\.observe\(document\.body\);\s*<\/script>/, '');
}

export function buildD03({scenes, lift, template, replace}) {
  const pages = scenes.map(source => {
    source = replace(source, /Math\.min\((\.0[45]),\(now-last\)\/1000(?:\|\|0)?\)/,
      'Math.max(0, Math.min($1, (now-last)/1000))');
    return fixedFrameSource(source).replace('</script>', '</script>' + sceneFit);
  });
  lift = replace(lift, 'Math.min(.05,(now-filmLast)/1000)', 'Math.max(0,Math.min(.05,(now-filmLast)/1000))');
  lift = fixedFrameSource(lift) + liftFit;

  template = replace(template, 'iframe { display: block; width: 100%; border: 0; }', `
html { height: 100%; }
body {
  box-sizing: border-box;
  height: 100vh;
  height: 100dvh;
  padding-bottom: env(safe-area-inset-bottom);
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
}
header, #travel { padding: 4px; }
#stage { grid-row: 3; min-height: 0; }
iframe { display: block; width: 100%; height: 100%; border: 0; }
@media (orientation: landscape) and (max-height: 550px) {
  body { max-width: 800px; padding-inline: env(safe-area-inset-left) env(safe-area-inset-right); }
}
`);
  template = replace(template, /    resize\(height\) \{\n.*\n    \},\n/, '');
  template = replace(template, "const storageKey = 'makanUlar.w1-d02';", "const storageKey = 'makanUlar.w1-d03';");
  return reconcileScenes({pages,lift,template,replace});
}
