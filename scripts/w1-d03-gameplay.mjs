export function reconcileScenes({pages, lift, template, replace}) {
  // Display strings only. Internal scene IDs and historical source filenames stay stable.
  const displayNames = [
    [/\bAH IKAN\b/g, 'BURBUR'], [/\bIKAN! BOSS BALIK!/g, 'BURBUR! BOSS BALIK!'],
    [/BUR BUR IKAN!/g, 'BURBUR!'], [/LAPAR IKAN/g, 'LAPAR BURBUR'],
    [/IKAN LIFE/g, 'BURBUR LIFE'], [/IKAN S150 · RATIO TRIAL/g, 'BURBUR · GOYANG BUR BUR SPECIALIST'],
    [/MAKAN IKAN!/g, 'MAKAN, BURBUR!'], [/PANNAI IKAN!/g, 'PANNAI BURBUR!'],
  ];
  const rename = source => displayNames.reduce((result, [oldName, name]) => result.replace(oldName, name), source);
  pages = pages.map(rename);
  lift = rename(lift);
  template = rename(template);
  template = replace(template, "const floors = ['CUO', 'IKAN', 'OYEN', 'BOSS'];",
    "const floors = ['CUO', 'BURBUR', 'OYEN', 'BOSS'];");
  template = replace(template, 'JSON.parse(localStorage.getItem(storageKey))',
    "JSON.parse(localStorage.getItem(storageKey) ?? localStorage.getItem('makanUlar.w1-d02'))");

  // Pink/wood furnishing, signage and sprite colors remain in the existing artwork.
  pages[0] = replace(pages[0], "kopiColor('#e6d2aa','#ddc9e8')", "kopiColor('#d6d5d9','#ddc9e8')");
  pages[0] = replace(pages[0], "kopiColor('#cbb48b','#c2a9d1')", "kopiColor('#c2c1c6','#c2a9d1')");
  pages[0] = replace(pages[0], "kopiColor('#c9d0a1','#d4bce3')", "kopiColor('#bdc4bd','#d4bce3')");
  pages[0] = replace(pages[0], 'if(rounds>=40){o(215,82,20,11',
    'if((t>=3&&t%12<2)||rounds>=40){r(213,77,7,15,\'#d58b42\');o(215,82,20,11');
  pages[0] = replace(pages[0], "txt('BACK TO WORK LAH...',180,171,15)",
    "txt('BACK TO WORK LAH...',180,171,15);txt('ESOK MONDAY LAGI...',180,190,10)");
  pages[0] = replace(pages[0], "snake(x+(145-x)*a,315+(89-315)*a,'office');",
    "snake(x+(145-x)*a,315+(89-315)*a,'office');if(a===1){r(134,96,5,2,'#91ccdf');r(153,96,5,2,'#91ccdf')}");

  // Reuse the S150 item and work paths, including their collision radii.
  let fish = pages[1];
  fish = replace(fish, "function food(i){", `function food(i){
    if(i.k==='report'){
      r(i.x-11,i.y-13,22,26,'#fff7df');
      txt('REPORT',i.x,i.y-3,6);
      for(let row=0;row<3;row++)r(i.x-7,i.y+row*3,14,1,'#797b9f');
      return;
    }`);
  fish = replace(fish, "z<.875?'jam':'filter'", "z<.84?'jam':z<.92?'filter':'report'");
  fish = replace(fish, "'jam','filter','trash'", "'report','jam','filter','trash'");
  fish = replace(fish, "'jam','filter','trash'", "'report','jam','filter','trash'");
  fish = replace(fish, "if(i.k==='jam'||i.k==='filter'){", "if(i.k==='report'||i.k==='jam'||i.k==='filter'){");
  fish = replace(fish, "job={age:0,from:x,to:i.k==='filter'?300:65}", "job={age:0,from:x,to:i.k==='report'?206:i.k==='filter'?300:65,kind:i.k}");
  fish = replace(fish, "say(i.k==='filter'?'KUTIP SAMPAH!':'SAPU SAPU!')", "say(i.k==='report'?'REPORT LAHHH!':i.k==='filter'?'KUTIP SAMPAH!':'SAPU SAPU!')");
  fish = replace(fish, 'flow=0;inv=.8;', 'flow=0;inv=1.5;');
  fish = replace(fish, "if(job)workFish(0,0,filter?'tech':'clean',.85);else if(acting){",
    "if(job?.kind==='report'||acting){");
  fish = replace(fish, "}else fish(0,0,false,hunger<3);", "}else if(job)workFish(0,0,filter?'tech':'clean',.85);else fish(0,0,false,hunger<3);");
  fish = replace(fish, "if(job){if(filter){let z=", "if(job?.kind==='report'){txt('REPORT LAHHH!',180,217,12)}else if(job){if(filter){let z=");
  fish = replace(fish, '(bonus?2:1)', '(bonus||guard.feed?2:1)');
  fish = replace(fish, '( (filter?300:65)-305)', '(job.to-305)');
  fish = replace(fish, "if(watched&&!job){g.save();g.strokeStyle=", "if(!job&&!bonus&&!npc.feed&&npc.by>=140){g.save();g.strokeStyle=");
  fish = replace(fish, 'g.lineTo(Math.max(15,npc.bx-125),375);g.lineTo(Math.min(345,npc.bx+125),375);',
    'g.lineTo(Math.max(0,npc.bx-125),340);g.lineTo(Math.min(360,npc.bx+125),340);');
  pages[1] = fish;


  let garden = pages[2];
  garden = replace(garden, "snake(cuX,cuY,'chill',.65", "if(!ending)snake(cuX,cuY,'chill',.65");
  garden = replace(garden, "fish(mode==='away'||Math.hypot", "if(!ending)fish(mode==='away'||Math.hypot");
  garden = replace(garden, 'function cloud(x,y,s=.85){', 'function cloud(x,y,s=.85,dream=false){');
  garden = replace(garden, "oyen(-36,1,'emo',.65);", "oyen(-36,1,dream?'chill':'emo',.65);");
  garden = replace(garden, "if(a===1){gardenDesk(300,152);cloud(260,55);boss(245,155,'good');say('GOOD!',245,119);txt('BACK TO WORK LAH...',180,171,15)}", `if(a===1){
    r(0,0,360,390,'#b5d99b');
    r(20,198,46,21,'#719b68');r(24,201,38,14,'#a5dce1');
    cloud(172,62,.85,true);o(155,86,7,7,'#b795ce');
    oyen(166,240,'office',1.45);
    r(150,244,7,3,'#91ccdf');r(180,244,7,3,'#91ccdf');
    gardenDesk(180,282);
    boss(290,238,'good',.82);say('GOOD GOOD!',290,198);
    txt('BACK TO WORK LAH...',180,331,15);
  }`);
  pages[2] = garden;

  let boss = pages[3];
  boss = replace(boss, 'observer=0;', 'observer=0, nextObserverAt=5;');
  boss = replace(boss, 'serve=[];observer=0}', 'serve=[];observer=0;nextObserverAt=5}');
  boss = replace(boss, "observer=Math.floor(t/5)%3;let leisure=y>310&&Math.abs(x-180)<38;watched=mode!=='away'&&leisure&&Math.abs(buds[observer].x-x)<65&&!job;",
    `if(t>=nextObserverAt){
      observer = (observer + 1 + Math.floor(rand(0,buds.length-1))) % buds.length;
      nextObserverAt = t + rand(4,6);
    }
    const supervising = buds[observer];
    const leisure = y>310 && Math.abs(x-180)<38;
    const cone = supervisorCone(supervising);
    const dx = x - supervising.x, dy = y - supervising.y;
    watched = mode!=='away' && leisure && !job && Math.hypot(dx,dy)<=cone.range &&
      (dx*Math.cos(cone.angle)+dy*Math.sin(cone.angle))>=Math.hypot(dx,dy)*Math.cos(cone.spread);`);
  boss = replace(boss, 'function reset5(){', `function supervisorCone(buddy) {
    return {angle: Math.atan2(330-buddy.y,180-buddy.x),range:245,spread:.42};
  }
  function reset5(){`);
  boss = replace(boss, "if(watched){g.fillStyle='#e6b74b55';g.beginPath();g.moveTo(buds[observer].x,buds[observer].y);g.lineTo(145,345);g.lineTo(215,345);g.closePath();g.fill()}",
    `if(!night){
      const supervisor = buds[observer], cone = supervisorCone(supervisor);
      g.save();
      g.beginPath();g.rect(142,310,76,36);g.clip();
      g.fillStyle=exposure>0?'#e36b3f77':'#e6b74b55';
      g.beginPath();g.moveTo(supervisor.x,supervisor.y);
      g.arc(supervisor.x,supervisor.y,cone.range,cone.angle-cone.spread,cone.angle+cone.spread);
      g.closePath();g.fill();g.restore();
    }`);
  boss = replace(boss, 'grill.forEach((a,i)=>{a.age+=dt;', `grill.forEach((a,i)=>{
    const nearStation = mode==='away' && Math.hypot(buds[i].x-a.x,buds[i].y-210)<85;
    // CUO supplies corn, BURBUR cools hot skewers and OYEN tends the marshmallows.
    const pace = nearStation ? (i===1 && a.age>=2 ? .6 : i!==1 && a.age<2 ? 1.4 : 1) : 1;
    a.age+=dt*pace;`);
  boss = replace(boss, /if\(bus>-80\)\{r\(bus,82,65,15,.*?txt\('BI BI!',bus\+30,77,9,'#fff3df'\)\}/,
    `if(bus>-80){
      r(bus,368,65,13,'#b5dd4d');r(bus+5,370,50,5,'#a6dbe0');
      o(bus+12,381,4,4,'#304b32');o(bus+53,381,4,4,'#304b32');
      txt('ULAR BUS · BI BI!',bus+32,364,8,'#fff3df');
    }`);
  boss = replace(boss, "boss(180,300,'front',1.3);", "boss(180,300,'office',1.3);");
  boss = replace(boss, 'let q=clamp((finalT-3.2-i*.45)/1.4,0,1);',
    `if(finalT>1 && finalT<3.2 && (i===0||i===2)){
      const throwTime=(finalT-1)/2.2, propX=45+i*85+throwTime*25;
      if(i===0){r(propX,173-Math.sin(throwTime*Math.PI)*28,16,4,'#304b32')}
      else {r(propX,174-Math.sin(throwTime*Math.PI)*28,12,10,'#956c43')}
    }
    let q=clamp((finalT-3.2-i*.45)/1.4,0,1);`);
  boss = replace(boss, "boss(21+j*41,20,'front',.46)", `const remaining=Math.ceil(hunger);
    const shake=remaining<=2&&j<remaining?Math.sin(t*30+j)*1.6:0;
    const jump=refill>0?Math.sin(refill/.45*Math.PI)*5:0;
    boss(21+j*41+shake,20-jump,remaining<=3&&j<remaining?'emo':'good',.46);
    if(remaining<=3&&j<remaining){r(16+j*41+shake,22-jump,3,2,'#91ccdf');r(23+j*41+shake,22-jump,3,2,'#91ccdf')}`);
  pages[3] = boss;

  lift = replace(lift, "let filmLast=performance.now(),ding=false;", "let filmLast=performance.now(),ding=false,miao=false;");
  lift = replace(lift, "oyen(mix(roof?110:120,205),mix(roof?315:155,145)+hop,true);", `if(worldBridge.floor===1){
    const xx=mix(65,150)-22, yy=mix(105,155)+hop;
    r(xx-8,yy-5,13,17,'#805c3c');r(xx-6,yy-4,9,13,'#b58659');
    if(!miao&&t>=3){miao=true;beep(540,.14);setTimeout(()=>beep(460,.18),120)}
  }else oyen(mix(roof?110:120,205),mix(roof?315:155,145)+hop,true);`);
  lift = replace(lift, "oyen(205-85*b,145+170*b,true);", `if(worldBridge.floor===1){
    const xx=128-85*b, yy=155+130*b;
    r(xx-8,yy-5,13,17,'#805c3c');r(xx-6,yy-4,9,13,'#b58659');
  }else oyen(205-85*b,145+170*b,true);`);

  // Existing scenes own their audio toggle. Gate optional vibration the same way.
  pages = pages.map((scene, index) => {
    const bridge = 'const worldBridge = parent.worldScene;';
    scene = replace(scene, bridge, bridge + `\nfunction feedback(ms) {
      if(sound && navigator.userActivation?.hasBeenActive && typeof navigator.vibrate==='function') {
        navigator.vibrate(ms);
      }
    }`);
    if (index === 1) {
      scene = replace(scene, 'score+=n;', 'score+=n;feedback(15);');
      scene = replace(scene, "say('+1 LIFE')", "feedback(35);say('+1 LIFE')");
      scene = replace(scene, "say('KANTOI LIAO!');", "feedback(55);say('KANTOI LIAO!');");
    } else {
      scene = replace(scene, 'function die(s){life--;', 'function die(s){life--;feedback(55);');
      scene = replace(scene, "announce('MUACK! +1 LIFE');", "feedback(35);announce('MUACK! +1 LIFE');");
      scene = replace(scene, index===0 ? "score+=mode==='away'?20:10;" : 'score+=points;',
        index===0 ? "score+=mode==='away'?20:10;feedback(15);" : 'score+=points;feedback(15);');
      if(index===3) scene = replace(scene, "announce('SEDAP! +'+points);", "feedback(15);announce('SEDAP! +'+points);");
    }
    return scene;
  });
  return {scenes: pages,lift,template};
}
