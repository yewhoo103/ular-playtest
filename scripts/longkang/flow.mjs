export const flowEngine = (() => {
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const bit = i => 1 << i;
  const rotate = mask => ((mask << 1) & 15) | (mask >> 3);

  function prepare(level) {
    const {size} = level;
    const index = ([x,y]) => y * size + x;
    const board = Array.from({length:size*size}, () => ({mask:0, solution:0, type:'empty'}));
    for (const trace of level.traces) {
      for (let i=1;i<trace.length;i++) {
        const [x,y]=trace[i-1], [nx,ny]=trace[i];
        const side=directions.findIndex(([dx,dy])=>x+dx===nx&&y+dy===ny);
        if(side<0) throw new Error('Non-adjacent pipe trace');
        for (const [point,port] of [[trace[i-1],side],[trace[i],(side+2)%4]]) {
          const tile=board[index(point)];
          tile.type='pipe';
          tile.solution|=bit(port);
        }
      }
    }
    for (const [points,type] of [[[level.source],'pump'],[level.drains,'drain'],
      [level.optional?[level.optional]:[],'pot'],[level.fixed||[],'fixed'],[level.valves||[],'valve']]) {
      for (const point of points) board[index(point)].type=type;
    }
    for (const tile of board) {tile.mask=tile.solution;tile.open=false;}
    for (const [x,y,turns] of level.turns) {
      const tile=board[index([x,y])];
      for(let i=0;i<turns;i++)tile.mask=rotate(tile.mask);
    }
    return board;
  }

  function inspect(board,size) {
    const wet = new Set(), leaks = new Set();
    const stack=[board.findIndex(tile=>tile.type==='pump')];
    while(stack.length) {
      const i=stack.pop();
      if(wet.has(i))continue;
      wet.add(i);
      const tile=board[i];
      if(tile.type==='valve'&&!tile.open)continue;
      for(let side=0;side<4;side++){
        if(!(tile.mask&bit(side)))continue;
        const [dx,dy]=directions[side], x=i%size+dx,y=Math.floor(i/size)+dy;
        const other=y*size+x;
        if(x<0||x>=size||y<0||y>=size||!(board[other].mask&bit((side+2)%4))){
          leaks.add(i);
        }else if(!wet.has(other))stack.push(other);
      }
    }
    const drains=board.filter((tile,i)=>tile.type==='drain'&&wet.has(i)).length;
    const pot=board.some((tile,i)=>tile.type==='pot'&&wet.has(i));
    return {wet,leaks,drains,pot};
  }

  function reward({drains,pot,moves,par,failed,hints}) {
    return {clear:60, drains:25*drains, pot:pot?30:0,
      clean:failed===0&&hints===0?20:0, efficient:moves<=par?15:0};
  }

  function parFor(level) {
    return prepare(level).reduce((sum,tile)=>{
      if(tile.type==='valve')return sum+1;
      let mask=tile.mask;
      while(mask!==tile.solution){mask=rotate(mask);sum++;}
      return sum;
    },0);
  }
  return {prepare,inspect,reward,rotate,parFor};
})();
