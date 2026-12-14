// Apply small content patches to the same engines the original route instantiates.
export const nightMarket = [
  {
    source: 0, name: 'CUO · Rainy Pasar', gain: 180,
    cheer: 'PASAR SETTLED!', arrival: 'JOM LONGKANG!',
    edits: [
      ['♛ MAKAN ULAR', '☂ RAINY PASAR'],
      ['JOM ULAR!', 'PASAR MALAM LAH!'],
      ['Boss buat kerja.<br>Kita buat-buat kerja. 😌', 'Collect kuih between checks.<br>Kopi break makes each pickup worth double.'],
      ['▶ MAKAN ULAR!', '▶ JOM PASAR!'],
      ['V15 FUN LAB', 'WORLD 2.0 · RAINY PASAR'],
      ["life=1;hunger=8;mode='desk';md=3", "score=worldBridge.score;life=worldBridge.life;hunger=8;mode='desk';md=3"],
      ["best = worldBridge.best;", "score=worldBridge.score;life=worldBridge.life;best = worldBridge.best;"],
      ["kopiColor('#d6d5d9','#ddc9e8')", "kopiColor('#9ba6aa','#c6b0db')"],
      ["kopiColor('#fff0d0','#f0e4f6')", "kopiColor('#cad5d1','#e2d0ee')"],
      ["txt('OFFICE',145,123,8);", "txt('KUIH STALL',145,123,8);"],
      ["txt('PANTRY',291,23,11", "txt('KOPI VAN',291,23,11"],
      ["desk(145,111);txt('KUIH STALL',145,123,8);", `desk(145,111);txt('KUIH STALL',145,123,8);
      for(let i=0;i<8;i++)r(100+i*12,62,12,8,i%2?'#f9df9a':'#c86f65');
      for(let i=0;i<12;i++){const yy=(t*46+i*17)%52;r(21+(i*17)%68,20+yy,1,5,'#e8fdff')}
      `],
      ["'+20 SYOK!'","'+20 KUIH SYOK!'"],
      ["'ULAR BUDDY TIME! ☕ · 2X'","'KOPI VAN · BUDDY 2X!'"],
      ["'GOYANG & AUTO MAKAN!'","'DODGE CHECKS · AUTO MAKAN!'"],
    ],
  },
  {
    source: 1, name: 'BURBUR · Longkang', gain: 220,
    cheer: 'LONGKANG BERSIH!', arrival: 'JOM NIGHT STALL!',
    edits: [
      ['<h1>BURBUR!</h1>', '<h1>BURBUR · LONGKANG</h1>'],
      ['BURBUR · GOYANG BUR BUR SPECIALIST · 02F STAFF LOUNGE', 'BURBUR · GOYANG BUR BUR SPECIALIST · LONGKANG'],
      ["txt('02F STAFF LOUNGE'", "txt('LONGKANG LANTERNS'"],
      ["txt('COCONUT BAR'", "txt('AIR KELAPA'"],
      ["r(0,0,360,390,bonus?'#f4f5d9':'#eae5f3')", "r(0,0,360,390,bonus?'#e3edbf':'#d4e3df')"],
      ["r(15,194,330,182,bonus?'#b5d99b':'#a5b5d9')", "r(15,194,330,182,bonus?'#9cd9b6':'#739fa5')"],
      ["txt('AIR KELAPA',277,49,11);", `txt('AIR KELAPA',277,49,11);
      for(let i=0;i<5;i++){r(67+i*64,76,2,14,'#5e6369');o(68+i*64,93,7,5,'#ffe68e')}`],
      ['let patrolPhase=0', 'let lanternChain=0;let patrolPhase=0'],
      ["score+=n;feedback(15);", `lanternChain=i.captured ? lanternChain+1 : 0;
      if(lanternChain===3){n+=15;lanternChain=0;say('LANTERN CHAIN!')}
      score+=n;feedback(15);`],
      ["say('MAKAN! +'+n)", "say(i.captured&&lanternChain===0?'LANTERN CHAIN! +'+n:'MAKAN! +'+n)"],
      ["Hold left/right. Release to ACT BUSY when watched.", "Bubble-catch 3 pickups for +15. Release to ACT BUSY."],
    ],
  },
  {
    source: 3, name: 'BOSS · Balik Rally', gain: 310,
    edits: [
      ['♛ BOSS BUSY BBQ', '♛ BALIK RALLY'],
      ['BOSS D09 · ROOFTOP BBQ', 'WORLD 2.0 · BALIK RALLY'],
      ["'04F ROOFTOP BBQ'", "'BALIK BBQ STALL'"],
      ["night?'#414c76':'#edb18b'", "night?'#273957':'#d8ab82'"],
      ["night?'#303958':'#f9e2ce'", "night?'#1e304e':'#ffe2a7'"],
      ["nextObserverAt=5;", "nextObserverAt=5, lastStation=-1;"],
      ["nextObserverAt=5}", "nextObserverAt=5;lastStation=-1}"],
      ["let points=[10,20,50][a.k]*(mode==='away'?2:1);", `const alternating=lastStation!==-1 && lastStation!==i;
      const points=([10,20,50][a.k]+(alternating?10:0))*(mode==='away'?2:1);
      lastStation=i;`],
      ["announce('SEDAP! +'+points);", "announce((alternating?'STALL SWITCH! +':'SEDAP! +')+points);"],
      ["'GO TO READY BBQ!'", "'SWITCH READY GRILLS FOR +10'"],
      ['HAPPY ULAR FAMILY!', 'PASAR FAMILY, POWER LAH!'],
      ['TEAM BUILDING LAI LIAO!', 'PASAR TUTUP · JOM BALIK!'],
      ['STAY TUNED · WORLD 2.0', 'PANNAI ULAR · NIGHT MARKET COMPLETE'],
      ['WORLD 1.0 · TO BE CONTINUED', 'WORLD 2.0 · NIGHT MARKET COMPLETE'],
    ],
  },
];
