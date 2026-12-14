// Reused W1 character primitives and the River Post MEH MEH sprite are injected.
const pads=['#eda969','#cae99b','#93d7e7'];
const marks=['◆','●','▲'];
const lanes=[78,180,282];
const bob=(n=0)=>Math.round(Math.sin(t*8+n)*3);
const hitLine=296;

function glow(x,y,color) {
  r(x-4,y-4,8,8,color);r(x-1,y-11,2,22,color);r(x-11,y-1,22,2,color);
}
function awning(x,y) {
  r(x,y,61,43,'#8f665a');r(x+4,y+9,53,23,'#624f67');
  for(let i=0;i<6;i++)r(x+i*10,y,10,8,i%2?'#e88973':'#ffdb9a');
  r(x,y+32,61,5,'#e2ab75');
}
function backdrop(stage,beat) {
  const [sky,hill,scene,dark,trim,light]=stage.palette;
  r(0,0,360,392,sky);o(282,45,24,24,light);
  for(let i=0;i<6;i++){
    const x=i*72-23;
    p([[x,119],[x+32,58+i%3*17],[x+81,119]],hill);
  }
  r(0,114,360,278,scene);
  switch(stage.id){
    case 'van':
      for(const x of [9,260]){
        r(x,80,77,49,'#ae8164');
        p([[x-8,80],[x+13,60],[x+64,60],[x+84,80]],'#765357');
        r(x+10,89,15,19,light);r(x+39,88,19,22,'#4f4b5c');
      }
      r(109,59,133,67,'#594755');r(114,64,124,53,'#e6bc79');
      r(122,71,72,28,'#8bbdc0');r(200,72,27,41,'#b16f5c');
      txt('ULAR RADIO',165,92,11);o(133,122,11,7,dark);o(214,122,11,7,dark);
      break;
    case 'launderette':
      r(10,58,340,67,'#f5d3a4');r(14,66,332,11,'#6c8298');
      for(let i=0;i<7;i++){r(23+i*46,81,33,33,'#647f8c');o(39+i*46,98,13,13,'#adcfd5');o(39+i*46,98,7+3*Math.abs(Math.sin(t*5+i)),7,'#678fa6');}
      txt('DOBI BUR BUR',180,73,9,'#fff0d0');
      break;
    case 'pasar':
      for(let i=0;i<5;i++)awning(13+i*68,75+Math.sin(i)*5);
      for(let i=0;i<10;i++){r(18+i*35,49,2,15,dark);r(14+i*35,63,10,8,light);}
      break;
    case 'station':{
      r(0,88,360,9,dark);r(0,103,360,8,light);
      const x=((t*78+170)%630)-270;
      r(x,61,250,35,'#a27893');r(x+8,65,231,16,'#e5b9aa');
      for(let i=0;i<6;i++)r(x+15+i*36,67,24,13,'#596984');
      for(let i=0;i<4;i++)o(x+31+i*59,98,9,5,dark);
      r(6,45,110,16,dark);txt('LAST TRAIN',61,56,10,light);
      break;
    }
    case 'field':
      for(let i=0;i<16;i++){r((i*71)%358,14+(i*17)%79,2,2,light);}
      r(63,67,234,55,'#302d4d');r(67,69,226,46,'#815073');
      for(let i=0;i<10;i++){
        const x=72+i*24;r(x,72,5,5,(Math.floor(beat)+i)%3?'#ffca7c':'#a7ece1');
        p([[x,81],[x+5,81],[x+39,120],[x-28,120]],'#ffd79128');
      }
      for(const x of [26,316]){r(x,77,20,44,dark);o(x+10,88,6,6,'#bca1b8');o(x+10,108,6,6,'#bca1b8');}
      break;
  }
  r(0,119,360,7,trim);r(0,366,360,26,trim);
}

function mixers(stage,beat,celebrate=false){
  const bounce=celebrate?Math.round(Math.sin(t*9)*6):bob(2);
  const perfect=stage.id==='field'||celebrate;
  const duo=stage.id;
  if(perfect||duo==='van')snake(69,133+bob(1),'chill',.58,1,Math.sin(t*10)*3);
  if(perfect||duo==='launderette')fish(105,130+bob(3)*2,true);
  if(perfect||duo==='pasar')oyen(253,129+bob(4),'chill',.49,1,Math.sin(t*8)*2);
  if(perfect||duo==='station')boss(295,133+bob(2),celebrate?'good':'kopi',.60);
  sheep(180,113+bounce,.82,true);
  r(135,126,90,22,'#4c435c');r(139,128,82,14,'#b27e88');
  for(let i=0;i<3;i++)r(143+i*27,131,21,7,pads[(Math.floor(beat)+i)%3]);
  r(163,134,35,3,'#f2d3a3');
}

function drawScoreChart(run,stage,held,phaseBeat){
  for(let i=0;i<3;i++){
    const x=lanes[i];
    r(x-40,159,80,198,i%2?'#283448c9':'#222e42d9');
    r(x-39,159,2,198,pads[i]+'72');
    r(x-32,hitLine-15,64,30,held.has(i)?pads[i]:'#586272');
    txt(marks[i],x,hitLine+7,21,held.has(i)?'#243848':pads[i]);
  }
  r(29,hitLine-1,302,3,'#ffdd81');
  const view=142;
  if(!run)return;
  for(const note of run.notes){
    if(note.status!=='waiting'&&note.status!=='held')continue;
    const y=hitLine-(note.at-run.t)*view;
    const tail=note.end===null?y:hitLine-(note.end-run.t)*view;
    if(tail>330||y<157)continue;
    const x=lanes[note.pad],color=pads[note.pad];
    if(note.end!==null){
      r(x-7,Math.max(159,tail),14,Math.min(y,345)-Math.max(159,tail),color+'a0');
      if(tail>=159&&tail<345)r(x-14,tail,28,4,'#fff2ce');
    }
    if(note.status==='held'||y>349)continue;
    r(x-26,y-12,52,24,'#1d2532');r(x-24,y-10,48,20,color);
    txt(note.bonus?'★':marks[note.pad],x,y+6,15);
  }
  // This clock flash lines up with the audible metronome.
  r(28,hitLine+35,304,2,'#647b8d');
  r(28,hitLine+34,(phaseBeat%1)*304,4,'#ffe18d');
}

function transitionArt(stage,next,progress){
  const current=progress<.55?stage:next;
  backdrop(current,progress*4);
  mixers(current,progress*8,true);
  r(23,163,314,166,'#2d344a');r(27,168,306,152,'#fff0ce');
  const x=86+progress*187;
  r(x-31,213,64,25,'#5a4453');r(x-29,215,59,17,'#c1857a');r(x-23,216,29,8,'#99d3d2');
  o(x-15,239,6,5,'#34485c');o(x+20,239,6,5,'#34485c');
  txt(progress<.55?'SET CLEARED · +80':'ON AIR NEXT',180,195,16);
  txt(progress<.55?stage.thanks:next.name.toUpperCase(),180,274,11);
  txt('ULAR GANG · TEAM BUILDING',180,302,11,'#725158');
}

function finalArt(stage,beat){
  backdrop(stage,beat);
  mixers(stage,beat,true);
  for(let i=0;i<60;i++){
    const q=(beat*.09+i*.047)%1, a=i*2.399;
    r(180+Math.cos(a)*q*161,133+Math.sin(a)*q*81,4,3,pads[i%3]);
  }
  r(21,178,318,151,'#2e2b47');r(26,183,308,141,'#4b3e66');
  sheep(180,227+bob(1)*2,1.38,true);
  r(155,194,50,12,'#f8d17d');txt('ON AIR',180,203,9);
  txt('FAMILY FREQUENCY ON!',180,280,18,'#ffe2a8');
  txt('MEH MEH · CLOSING SET',180,301,12,'#fff1d3');
}
