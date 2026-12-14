// W1 primitives, sound envelope and character sprites are injected above this file.
const horizon=104, waterline=289, center=180;
const bankWidth=y=>61+Math.max(0,y-horizon)*.375;
const laneAt=(lane,y)=>center+(lane-1)*bankWidth(y)*.61;
const progressY=distance=>waterline-distance*52;
const bob=(phase,amplitude=3)=>Math.round(Math.sin(t*4+phase)*amplitude);

function sheep(x,y,scale=1,happy=false,stamp=false) {
  g.save();g.translate(x,y);g.scale(scale,scale);
  const dark='#3f3a51',wool='#fff0ce',shade='#d7b5a6',ear='#e89c9b';
  r(-15,13,7,12,dark);r(8,13,7,12,dark);
  r(-22,-10,44,30,dark);r(-18,-15,34,30,wool);r(-21,-8,38,20,wool);
  for(const [a,b] of [[-18,-14],[-9,-19],[0,-20],[9,-17],[-21,4],[13,6]])r(a,b,10,9,wool);
  r(-13,12,25,6,shade);r(-10,15,22,5,'#4bb7a5');
  r(2,-8,19,18,dark);r(17,-5,9,8,ear);r(21,-3,5,4,shade);
  r(5,-5,4,happy?2:5,'#fff7e4');r(13,-5,4,happy?2:5,'#fff7e4');
  r(10,4,5,2,ear);
  if(happy)r(9,6,7,2,'#e9b98b');
  r(-1,15,7,7,'#ffce69');r(1,16,3,3,dark);
  if(stamp){r(16,11,11,5,wool);r(24,10,7,4,'#946749');r(26,5,3,6,'#f1d584');}
  else if(Math.floor(t*2)%21===0){r(5,-5,4,5,dark);r(13,-5,4,5,dark);r(5,-5,4,1,wool);r(13,-5,4,1,wool);}
  g.restore();
}

function palm(x,y,z) {
  g.save();g.translate(x,y);g.scale(z,z);
  p([[-3,0],[2,0],[7,-47],[2,-47]],'#584942');
  p([[4,-46],[-7,-55],[-25,-51],[-37,-39],[-15,-46]],'#497357');
  p([[4,-46],[9,-58],[30,-55],[38,-43],[18,-48]],'#497357');
  p([[4,-49],[17,-48],[27,-35],[13,-39]],'#6e965e');
  p([[3,-49],[-2,-47],[-9,-33],[-20,-31]],'#6e965e');
  o(4,-45,4,4,'#9d7957');g.restore();
}

function cabin(x,y,z,awning) {
  g.save();g.translate(x,y);g.scale(z,z);
  r(-29,2,4,17,'#55434b');r(24,2,4,17,'#55434b');
  r(-30,-27,60,32,awning?'#e0a67b':'#c89568');
  p([[-39,-24],[-22,-43],[22,-43],[39,-24]],awning?'#ad6158':'#785952');
  for(let j=-24;j<23;j+=10)r(j,-39,7,2,'#ebae82');
  r(-20,-17,16,11,'#fbe5a6');r(10,-18,11,22,'#695060');
  if(awning){
    for(let j=0;j<6;j++)r(-33+j*11,-17,11,7,j%2?'#e07067':'#ffe4a0');
    r(-30,-5,60,5,'#785a5c');r(-19,-9,7,4,'#83ad69');r(-3,-8,5,4,'#f5d283');
  }
  g.restore();
}

function lantern(x,y,z,lit=true) {
  g.save();g.translate(x,y);g.scale(z,z);
  r(-1,-15,2,10,'#594756');r(-7,-5,14,13,lit?'#d97459':'#a86162');
  r(-4,-3,8,9,'#ffcf7d');r(-2,-2,4,7,'#ffeac0');r(-8,-6,16,2,'#553e56');r(-4,8,8,2,'#553e56');
  g.restore();
}

function background(level,travel=0) {
  const [sky,glow,hill,river,bank,light]=level.palette;
  r(0,0,360,392,sky);
  for(let i=0;i<5;i++)r(0,22+i*12,360,4,i%2?sky:glow+'4d');
  o(277,49,level.id==='lantern'?20:23,level.id==='lantern'?20:23,glow);
  for(let i=0;i<8;i++){const x=i*53-28; p([[x,110],[x+21,53+(i%3)*14],[x+50,110]],hill);}
  if(level.id==='lantern'){
    for(let i=0;i<22;i++)r((i*67)%354,13+(i*29)%65,2,2,i%4===Math.floor(t*2)%4?'#fff2a7':'#bfa2bc');
  }else{
    for(let i=0;i<3;i++){const x=((46+i*127+t*3)%426)-35;r(x,35+i*8,41,3,'#fff2d8a0');r(x+5,31+i*8,29,4,'#fff2d8a0');}
  }
  r(0,104,360,288,bank);
  p([[119,104],[241,104],[360,392],[0,392]],river);
  p([[117,104],[123,104],[11,392],[0,392]],light+'9f');
  p([[237,104],[243,104],[360,392],[349,392]],light+'9f');

  for(let i=0;i<24;i++){
    const y=110+(i*15+travel)%280;
    const breadth=bankWidth(y)*.83, x=180+Math.sin(i*31)*breadth;
    r(x,y,9+i%7+(y-105)*.04,2,i%3?'#e5f5dc36':'#fef6d780');
  }
  for(let i=0;i<8;i++){
    const y=120+(i*39+travel*.67)%293;
    const w=bankWidth(y);
    r(180-w-29,y,16,2,'#57485f64');r(180+w+5,y+8,17,2,'#57485f64');
    for(const lane of [0,2]){
      const x=laneAt(lane,y);
      r(x-2,y,4,3,light+'48');
    }
  }
  if(level.id==='jetty'){
    palm(32,173,1.04);palm(319,207,1.15);cabin(44,133,.83,false);
    cabin(304,129,.78,false);palm(93,118,.63);
    for(let i=0;i<6;i++)r(16+i*5,185,3,16,'#795948');
  }else if(level.id==='pasar'){
    cabin(40,150,1,true);cabin(317,172,1.08,true);cabin(70,114,.54,true);
    for(let i=0;i<7;i++)lantern(38+i*46,84+Math.sin(i)*6,.65);
    r(7,183,67,7,'#795957');r(285,203,71,7,'#795957');
  }else if(level.id==='gorge'){
    for(const side of [-1,1]){
      g.save();g.translate(180+side*180,0);g.scale(-side,1);
      p([[0,77],[67,124],[39,165],[10,193],[0,264]],'#626584');
      p([[0,80],[51,124],[29,160],[0,194]],'#888ca5');
      for(let i=0;i<5;i++)r(7+i*4,125+i*14,21-i*3,3,'#adb2c7');
      g.restore();
    }
    for(let i=0;i<9;i++)r(38+i*2,128+(i*9+t*58)%70,2,9,'#ddf1ee');
    for(let i=0;i<6;i++)o(47+i*4,200+bob(i),5,2,'#d8eefe');
  }else{
    cabin(39,149,1.0,true);cabin(320,168,.95,true);
    for(let i=0;i<9;i++)lantern(18+i*40,87+Math.sin(i*.8)*8+bob(i,1),.85);
    for(let i=0;i<4;i++){r(22+i*6,179,3,27,'#c58a73');r(319+i*6,193,3,26,'#c58a73');}
  }
  const y=waterline;
  for(let i=0;i<11;i++)r(40+i*26,y-1,11,2,'#f9efbfc9');
}

function ferry(x,y,charge,celebrate=false,stamp=false) {
  const waves=bob(0,2);
  g.save();g.translate(x,y+waves);
  for(let i=0;i<7;i++)r(-42+i*13,33+i%2*4,12,3,'#d7f3e7aa');
  p([[-48,5],[42,5],[54,16],[32,28],[-35,28],[-53,17]],'#333e45');
  p([[-48,8],[47,8],[43,16],[30,22],[-34,22],[-48,15]],'#b06959');
  r(-31,8,65,6,'#f2c680');r(-21,14,38,3,'#ffe5a1');
  r(-49,3,4,10,'#ffe59a');r(45,3,4,10,'#ffe59a');
  snake(-15,-11,celebrate?'kiss':'chill',.64,1,Math.sin(t*10)*3);
  sheep(26,-7,.72,celebrate||stamp,stamp);
  r(29,-38,2,12,'#59495b');r(30,-39,12,6,'#f8cf78');
  if(charge>0){
    r(-49,-48,98,10,'#304b32');r(-47,-46,94,6,'#b1a79c');
    r(-47+Math.round(.38/1.2*94),-46,Math.round((.95-.38)/1.2*94),6,'#b8d96c');
    r(-47,-46,Math.round(Math.min(charge/1.2,1)*94),6,charge<.38?'#f6b567':charge>.95?'#dd775e':'#b8d96c');
    r(-48+Math.round(Math.min(charge/1.2,1)*94),-49,3,12,'#fff7d9');
  }
  g.restore();
}

function dockArt(dock,y,active) {
  const x=laneAt(dock.lane,y), scale=clamp((y-72)/200,.32,1.05);
  g.save();g.translate(x,y);g.scale(scale,scale);
  r(-29,-14,58,26,'#71504e');r(-26,-12,52,19,dock.bonus?'#b6834c':'#a6755c');
  for(let j=-24;j<26;j+=10)r(j,-11,2,17,'#dba37c');
  r(-26,-19,4,27,'#69484e');r(22,-19,4,27,'#69484e');
  const glowing=active?'#d7ed88':dock.bonus?'#ffc976':'#f3e1b4';
  r(-16,-19,32,12,'#393747');r(-15,-18,30,10,glowing);
  if(dock.status==='hit')txt('✓',0,-9,10);
  else txt(dock.bonus?'✦':'POS',0,-10,9);
  lantern(27,-20,.56,active);
  g.restore();
}

function crate(x,y) {
  r(x-13,y-8,26,16,'#805946');r(x-11,y-6,22,12,'#c6895d');
  r(x-10,y-4,20,2,'#9e614c');r(x-3,y-6,4,12,'#e4b079');
}

function packet(x,y,express) {
  r(x-8,y-5,16,11,'#594855');r(x-7,y-4,14,9,express?'#fbbd65':'#fff2d0');
  p([[x-7,y-4],[x,y+1],[x+7,y-4]],'#bd866e');
}

function finaleArt(level,time) {
  background(level,time*25);
  r(0,0,360,392,'#15173755');
  for(let i=0;i<58;i++) {
    const q=(time*.7+i*.03)%1, a=i*2.399;
    r(180+Math.cos(a)*q*164,111+Math.sin(a)*q*80,3,3,['#ffe086','#a5e3c6','#ecaaa5','#cdd7ff'][i%4]);
  }
  o(180,225,132,62,'#bb8260');r(48,198,264,48,'#bb8260');r(59,242,240,5,'#743f56');
  fish(87,207+bob(1,7),true);
  snake(131,201+bob(2,5),'kiss',.68);
  sheep(181,201+bob(3,6),1.22,true);
  oyen(227,201+bob(4,5),'chill',.69,1,Math.sin(t*8)*3);
  boss(274,199+bob(5,5),'good',.68);
  r(157,147,46,34,'#433349');r(160,150,40,29,'#f3ca6f');txt('✦',180,171,21,'#754456');
  txt('POS MALAM COMPLETE!',180,54,19,'#fff1ce');
  txt('MEH MEH — 咩咩',180,284,21,'#ffdeb2');
  txt('CREW BADGE · WORLD 3.0 UNLOCK',180,308,11,'#fff0d7');
  txt('PASSPORT STAMPED, LAH!',180,335,12,'#ffe09a');
}
