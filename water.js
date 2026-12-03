/* Directions are north, east, south and west. Each tile connects two sides. */
const WaterGarden = (() => {
  const sides = [[0,-1],[1,0],[0,1],[-1,0]];
  const courses = [
    {name:"Morning Bank", path:[5,6,11,12,7,8,9], buds:[6,12,8], seed:37},
    {name:"Noon Inlet", path:[15,16,11,6,7,12,17,18,13,8,9], buds:[6,17,8],seed:221},
    {name:"Sunset Shore", path:[10,11,6,1,2,7,12,17,18,13,8,9,14], buds:[1,17,8],seed:491}
  ];
  function direction(a,b){return sides.findIndex(([x,y])=>a%5+x===b%5&&Math.floor(a/5)+y===Math.floor(b/5))}
  function rotate(mask){return ((mask<<1)&15)|(mask>>3)}
  function make(index){
    const spec=courses[index];
    let random=spec.seed;
    function next(){random=(Math.imul(1664525,random)+1013904223)>>>0;return random}
    const masks=Array.from({length:25},()=>[3,6,12,9,5,10][(next()>>>8)%6]);
    const solution=[];
    spec.path.forEach((id,i)=>{
      const from=i===0?3:direction(id,spec.path[i-1]);
      const to=i===spec.path.length-1?1:direction(id,spec.path[i+1]);
      const shape=(1<<from)|(1<<to);
      solution[id]=shape;
      let start=shape;
      for(let n=(next()>>>8)%4;n>0;n--)start=rotate(start);
      masks[id]=start;
    });
    return {masks,solution,start:spec.path[0],end:spec.path[spec.path.length-1],buds:spec.buds,name:spec.name};
  }
  function flow(board){
    const wet=new Set();let id=board.start,enter=3,outlet=false;
    while(!wet.has(id)){
      const mask=board.masks[id];
      if(!(mask&(1<<enter)))break;
      wet.add(id);
      const exit=sides.findIndex((_,i)=>i!==enter&&(mask&(1<<i)));
      if(id===board.end&&exit===1){outlet=true;break}
      const x=id%5+sides[exit][0], y=Math.floor(id/5)+sides[exit][1];
      if(x<0||x>=5||y<0||y>=5)break;
      id=5*y+x;enter=(exit+2)%4;
    }
    const flowers=board.buds.filter(id=>wet.has(id)).length;
    return {wet,flowers,outlet,won:outlet&&flowers===board.buds.length};
  }
  return {make,flow,rotate,courses};
})();
if(typeof module!=='undefined')module.exports=WaterGarden;
