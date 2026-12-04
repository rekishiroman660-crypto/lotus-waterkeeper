'use strict';
const el=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),grid=document.querySelector('.pad');
const S=108.8,edge=48, pi=Math.PI, ends=[[0,-.5],[.5,0],[0,.5],[-.5,0]];
let stage=0,board,mode='ready',moves=0,accumulated=0,start=0,focus=0,records=[];
try{const r=JSON.parse(localStorage.getItem('hasuda-record-v1')||'[]');if(Array.isArray(r))records=r.filter(k=>Number.isFinite(k.moves)&&Number.isFinite(k.seconds)).slice(0,5)}catch{}
function time(){return accumulated+(['play','gate'].includes(mode)?(performance.now()-start)/1000:0)}
function petal(x,y,r,bloom){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle=bloom?'#faf4e1':'#e4b49b';ctx.strokeStyle=bloom?'#497b69':'#704c3f';ctx.lineWidth=1.5;
  for(let i=0;i<(bloom?7:3);i++){ctx.save();ctx.rotate(bloom?i*2*pi/7:(i-1)*.34);ctx.beginPath();ctx.ellipse(0,-r*.45,r*.27,r*.53,0,0,2*pi);ctx.fill();ctx.stroke();ctx.restore()}
  ctx.fillStyle='#dba052';ctx.beginPath();ctx.arc(0,0,r*.2,0,2*pi);ctx.fill();ctx.restore();
}
function paint(flow){
  ctx.fillStyle='#203f39';ctx.fillRect(0,0,640,640);
  for(let i=0;i<25;i++){
    const x=edge+(i%5)*S,y=edge+Math.floor(i/5)*S,cx=x+S/2,cy=y+S/2;
    ctx.fillStyle=['#c4c6a6','#b8c1a1','#d0cdb2','#c3c9a8'][(i*11+stage*3+Math.floor(i/5))%4];
    ctx.fillRect(x+2,y+2,S-4,S-4);
    ctx.strokeStyle='rgba(69,91,63,.2)';ctx.lineWidth=1.3;
    for(let k=0;k<6;k++){const gx=x+8+((i*13+k*29)%89),gy=y+10+((i*27+k*17)%85);ctx.beginPath();ctx.moveTo(gx,gy);ctx.lineTo(gx+2,gy-7);ctx.lineTo(gx+5,gy);ctx.stroke()}
    const sides=ends.filter((_,n)=>board.masks[i]&(1<<n)),a=sides[0],b=sides[1];
    function canal(color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(cx+a[0]*S,cy+a[1]*S);ctx.quadraticCurveTo(cx,cy,cx+b[0]*S,cy+b[1]*S);ctx.stroke()}
    canal('#8d946c',33);canal(flow.wet.has(i)?'#378c7a':'#a7ae8b',24);canal(flow.wet.has(i)?'#8bc5a6':'#b9bc93',3);
    if(board.buds.includes(i))petal(cx,cy,22,flow.wet.has(i));
    else {ctx.fillStyle='#657b55';ctx.beginPath();ctx.arc(x+12,y+S-13,4,.5,2*pi);ctx.lineTo(x+12,y+S-13);ctx.fill()}
  }
  [[board.start,19],[board.end,615]].forEach(([id,x])=>{const cy=edge+(Math.floor(id/5)+.5)*S;ctx.fillStyle='#f5d38b';ctx.beginPath();ctx.moveTo(x-8,cy-8);ctx.lineTo(x+7,cy);ctx.lineTo(x-8,cy+8);ctx.closePath();ctx.fill()});
  ctx.fillStyle='#d6dabe';ctx.font='16px Georgia,serif';ctx.fillText('KASUMIGAURA',48,30);ctx.textAlign='right';ctx.fillText('LOTUS FIELD  /  0'+(stage+1),592,619);ctx.textAlign='left';
}
const buttons=Array.from({length:25},(_,i)=>{
  const b=document.createElement('button');b.type='button';b.addEventListener('click',()=>turn(i));
  b.addEventListener('focus',()=>{focus=i;buttons.forEach((v,j)=>v.tabIndex=j===i?0:-1)});
  b.addEventListener('keydown',e=>{let dest=i;
    if(e.key==='ArrowLeft'&&i%5>0)dest--;else if(e.key==='ArrowRight'&&i%5<4)dest++;
    else if(e.key==='ArrowUp'&&i>=5)dest-=5;else if(e.key==='ArrowDown'&&i<20)dest+=5;else return;
    e.preventDefault();buttons[dest].focus()});
  grid.appendChild(b);return b;
});
function showRecords(){
  el('rankTitle').classList.toggle('hidden',records.length===0);
  el('records').replaceChildren(...records.map((r,i)=>{let li=document.createElement('li'),value=document.createElement('span');li.textContent='#'+(i+1);value.textContent=r.moves+' turns · '+r.seconds.toFixed(1)+' s';li.append(value);return li}));
}
function refresh(){
  const f=WaterGarden.flow(board);paint(f);
  el('stage').textContent='Field '+(stage+1)+' of 3 · '+board.name;
  el('moves').textContent=moves;el('clock').textContent=time().toFixed(1);
  el('buds').textContent=f.flowers+'/3';
  buttons.forEach((b,i)=>{b.disabled=mode!=='play';b.tabIndex=i===focus?0:-1;
    const dirs=['north','east','south','west'].filter((_,n)=>board.masks[i]&(1<<n)).join(' and ');
    b.setAttribute('aria-label','Row '+(Math.floor(i/5)+1)+', column '+(i%5+1)+', canal joining '+dirs+(board.buds.includes(i)?', lotus bud':'')+(f.wet.has(i)?', irrigated':''))});
  return f;
}
function ready(){
 stage=0;moves=0;accumulated=0;mode='ready';board=WaterGarden.make(stage);focus=board.start;
 el('lastDrop').classList.add('hidden');
 el('go').textContent='Open the sluice';el('go').classList.remove('hidden');el('retry').classList.add('hidden');
 el('msg').textContent='Water enters at the arrow on the left. Wet canals turn blue-green and lotus buds open.';el('msg').classList.remove('result');refresh();showRecords();
}
function startStage(){
 if(mode==='finished'){ready();return}
 if(mode==='dry'){openLastGate();return}
 if(mode==='between'){stage++;board=WaterGarden.make(stage)}
 mode='play';start=performance.now();focus=board.start;
 el('go').classList.add('hidden');el('retry').classList.remove('hidden');el('msg').classList.remove('result');
 el('msg').textContent=stage===2?'It is nearly dusk. Connect the three buds to reach the gate that feeds the lower bank.':'Link the inlet, all three buds and the outlet with one unbroken canal.';refresh();buttons[focus].focus();
}
function openLastGate(){
 mode='gate';start=performance.now();
 el('lastDrop').classList.remove('hidden');
 el('gateControls').classList.remove('hidden');
 el('go').classList.add('hidden');
 el('retry').classList.add('hidden');
 el('gateTitle').textContent='The last drop';
 el('gateStory').textContent='The upper and middle farms have taken one drop each. The last drop rests at the fork. The lower bank is still dry.';
 el('fields').classList.remove('harvested');
 Array.from(el('fields').children).forEach((field,i)=>field.classList.toggle('watered',i<2));
 el('dropRoute').classList.remove('go-up','go-down');
 el('msg').classList.remove('result');
 el('msg').textContent='The canal is connected. Choose where to send the last drop.';
 refresh();el('keepDrop').focus();
}
function releaseLastDrop(downstream){
 if(mode!=='gate')return;
 accumulated=time();
 mode='release';
 el('gateControls').classList.add('hidden');
 el('dropRoute').classList.add(downstream?'go-down':'go-up');
 el('msg').textContent=downstream?'The last drop is travelling to the lower bank.':'The upper sluice is taking the last drop.';
 const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:(downstream?850:600);
 window.setTimeout(()=>{
   el('go').classList.remove('hidden');el('msg').classList.add('result');
   if(downstream){
     mode='finished';
     el('fields').lastElementChild.classList.add('watered');
     el('fields').classList.add('harvested');
     el('gateTitle').textContent='Harvest on all three banks';
     el('gateStory').textContent='The last drop reaches the lower field. Only now do all three families lift their lotus roots from the mud.';
     el('msg').textContent='Everyone can harvest. '+moves+' turns in '+accumulated.toFixed(1)+' seconds.';
     records.push({moves,seconds:accumulated});records.sort((a,b)=>a.moves-b.moves||a.seconds-b.seconds);records=records.slice(0,5);
     try{localStorage.setItem('hasuda-record-v1',JSON.stringify(records))}catch{}
     el('go').textContent='Start a new run';showRecords();
   }else{
     mode='dry';
     el('gateTitle').textContent='An empty basket downstream';
     el('gateStory').textContent='The upper banks kept all the water. The lower farm has nothing to gather, and the shared harvest cannot begin.';
     el('msg').textContent='Harvest failed. Try the last gate again.';
     el('go').textContent='Try the last gate again';
   }
   refresh();el('go').focus();
 },delay);
}
function turn(i){
 if(mode!=='play')return;
 board.masks[i]=WaterGarden.rotate(board.masks[i]);moves++;
 const f=refresh();
 if(!f.won){el('msg').textContent=f.outlet?'Water reached the outlet. Can you route it through all three buds?':f.flowers+' of 3 buds in bloom. Follow the water to the first dry tile.';return}
 accumulated=time();
 if(stage===2){openLastGate();return}
 mode='between';el('go').classList.remove('hidden');el('msg').classList.add('result');
 el('msg').textContent=board.name+' is in bloom. The next field is ready.';el('go').textContent='Next field';
 refresh();el('go').focus();
}
el('go').addEventListener('click',startStage);el('retry').addEventListener('click',ready);
el('keepDrop').addEventListener('click',()=>releaseLastDrop(false));
el('shareDrop').addEventListener('click',()=>releaseLastDrop(true));
setInterval(()=>{if(mode==='play'||mode==='gate')el('clock').textContent=time().toFixed(1)},100);
ready();
