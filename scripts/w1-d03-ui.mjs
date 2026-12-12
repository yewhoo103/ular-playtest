const compactControls = `<style>
body #ular15 { padding: 4px 6px; }
body #ular15 h1 { margin: 1px 0; }
body #ular15 .slogan { padding: 0; }
body #ular15 .stats { margin: 1px 0; }
body #ular15 #life { height: 25px; }
body #ular15 #msg { min-height: 16px; padding: 0; }
body #ular15 #hunger { height: 23px; }
body #ular15 .scene-actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  margin: 3px 0;
}
body #ular15 #controls {
  grid-column: 2;
  grid-row: 1;
  grid-template-columns: repeat(3, clamp(44px, 15vw, 68px));
  grid-template-rows: repeat(2, 44px);
  gap: 2px 4px;
  margin: 0;
}
body #ular15 #controls button {
  width: 100%;
  height: 44px;
}
body #ular15 #controls #up { grid-area: 1 / 2; }
body #ular15 #controls #down { grid-area: 2 / 2; }
body #ular15 #controls #left { grid-area: 1 / 1 / 3 / 2; align-self: center; }
body #ular15 #controls #right { grid-area: 1 / 3 / 3 / 4; align-self: center; }
body #ular15 #controls button:active {
  transform: none;
  box-shadow: 0 4px #365b2c;
  background: #efa54e;
}
body #ular15 #controls button[data-held] {
  transform: translateY(2px);
  box-shadow: 0 1px #365b2c;
  background: #e28a42;
}
body #ular15 .scene-actions .tools {
  grid-column: 3;
  grid-row: 1;
  justify-content: end;
  margin: 0;
}
body #ular15 #status { line-height: 1.15; }
body #ular15 footer { margin: 1px 0 0; }
@media (orientation: landscape) and (max-height: 520px) {
  body #ular15 { padding: 3px; }
}
@media (max-height: 760px) {
  body #ular15 footer { display: none; }
}
</style>`;

export function refineD03UI({scenes, lift, template, replace}) {
  const refinedScenes = scenes.map((source, index) => {
    if (index < 2) return source;
    source = replace(source, '<div id="controls">', '<div class="scene-actions"><div id="controls">');
    source = replace(source, '</button></div> <div id="status">', '</button></div></div> <div id="status">');
    source = replace(source, 'function draw(){g=ctx;', `function draw(){
      for (const [id, pressed] of [['up', U], ['left', L], ['right', R], ['down', D]]) {
        $(id).toggleAttribute('data-held', state==='play' && !job && pressed);
      }
      g=ctx;`);
    return replace(source, '</body>', compactControls + '</body>');
  });
  return {scenes: refinedScenes, lift, template};
}
