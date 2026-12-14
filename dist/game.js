(()=>{
'use strict';
const $=id=>document.getElementById(id), canvas=$('pitch'),ctx=canvas.getContext('2d');
const W=1000,H=660, left=65,right=935,tryLineY=72,bottom=592;let mode='open',formation='1331',state='ready',players=[],defenders=[],carrier=8,phase=1,tries=0,t=0,keys={},line=[],flight=null,cooldown=0,previous=0,startY=465,paused=false,maul=0,maulIds=[],ruck=null,scrumHalf=8,backReceiver=9,podIds=[],queuedAction=null,runAction=null,route=null,defenceLineY=365,lineBroken=false,trackedCarrier=-1,lastCarrierPosition=null,breakSupportIds=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function say(title,msg){$('headline').textContent=title;$('message').textContent=msg}function call(){return {n:+$('numbers').value,align:$('alignment').value,dir:$('direction').value,delivery:$('delivery').value}}
function updateCall(){let c=call();$('callText').textContent=`${c.n===7?'Full':5}, ${c.align}, Jumper, ${c.dir}, ${c.delivery}`;$('deliveryText').textContent={Silver:'Pass off the top by the jumper.',Gold:'Lifters lower the jumper, then the jumper pops the ball up.',Maul:'Secure the catch, bind together, then drive. Illustrative movement.'}[c.delivery]}
let pattern=null,hands=[],handsDelay=0;
function setup(){pattern=null;hands=[];paused=false;$('pause').textContent='Pause';state='ready';breakSupportIds=[];lineBroken=false;trackedCarrier=-1;lastCarrierPosition=null;ruck=null;queuedAction=null;runAction=null;route=null;phase=1;t=0;maul=0;maulIds=[];flight=null;cooldown=0;startY=465;keys={};makeOpen(465);if(mode==='line')makeLine();
 else if(formation==='1421'){
  pattern={stage:1,front:[4,3,2],crash:1,wide:[5,6],pull:9};
  layoutPattern(500,420);
  players.forEach(p=>{if(p.targetX!==undefined){p.x=p.targetX;p.y=p.targetY}});
 }$('status').textContent='SET YOUR SHAPE';$('start').textContent=mode==='line'?'Run lineout':'Start play';$('modeTitle').textContent=mode==='open'?`${formation.split('').join('–')} attack`:'Lineout play lab';say('Your next play starts here.',mode==='open'?'Choose a shape, then start. Attack towards the top try line.':'Choose a photo preset or build a call. The animation hands off to open play.');refreshPod();updateStats();}
function makeOpen(y){scrumHalf=8;backReceiver=9;let groups=formation.split('').map(Number),xs=[145,365,630,850];players=[];let jersey=1;groups.forEach((n,g)=>{for(let i=0;i<n;i++)players.push({x:xs[g]+(i-(n-1)/2)*37,y:y+25+(i%2)*18,n:jersey++,group:g});});for(let i=0;i<7;i++)players.push({x:130+i*120,y:y+65+(i%2)*22,n:i+9,group:-1});carrier=8;players[carrier].x=500;players[carrier].y=y;defenceLineY=y-100;defenders=Array.from({length:15},(_,i)=>{const home=defenceHome(i,defenceLineY);return {...home,n:i+1,vx:0,vy:0,sprintTime:0,mode:'line'}});}
function makeLine(){
 startY=380;const c=call(),ids=[0,2,3,4,5,6,7].slice(0,c.n);
 const spread=c.n===5?[150,230,310,390,470]:[150,203,256,309,362,415,468];
 const bunch=c.n===5?(c.dir==='RTF'?[150,270,310,350,470]:[150,280,320,360,470]):[150,220,300,340,380,420,470];
 const xs=c.align==='Spread'?spread:bunch,j=c.dir==='RTF'?1:c.n===5?2:4;
 line=xs.map((x,i)=>({id:ids[i],x,y:380,initial:x,role:i===j?'J':Math.abs(i-j)===1?'L':'',n:i+1}));line.j=j;line.target=c.dir==='RTF'?185:c.dir==='RTB'?435:310;
 line.forEach(p=>Object.assign(players[p.id],{x:p.x,y:p.y,role:p.role}));
 Object.assign(players[1],{x:40,y:380,role:'H'});carrier=1;
 for(let i=0;i<15;i++)if(!ids.includes(i)&&i!==1){players[i].x=clamp(550+(i%5)*70,left+20,right-20);players[i].y=460+(i%2)*35;}
 Object.assign(players[8],{x:line.target+35,y:440});Object.assign(players[9],{x:line.target+120,y:485});
 // Stagger the back line from the throw towards the far touchline.
 [9,11,12,13].forEach((id,k)=>Object.assign(players[id],{x:line.target+120+k*(765-line.target)/3,y:475+28*k}));
 Object.assign(players[10],{x:100,y:510});Object.assign(players[14],{x:890,y:565});
 defenceLineY=345;defenders=Array.from({length:15},(_,i)=>({x:i<c.n?xs[i]:defenceHome(i,defenceLineY).x,y:i<c.n?345:defenceHome(i,defenceLineY).y,n:i+1,vx:0,vy:0,sprintTime:0,mode:'line'}));
}

function start(){if(paused){pause();return}if(state==='ready'||state==='end'){if(state==='end')setup();state=mode==='line'?'line':'playing';if(mode==='open')beginRuck(500,420,null,true);t=0;$('start').textContent='Play running';$('status').textContent=mode==='line'?'RACE · LIFT · DELIVER':'LIVE PLAY';say(mode==='line'?'Make the call.':'Attack the space.',mode==='line'?$('callText').textContent:'Move with WASD. Click a receiver or use Q / E to pass.');if(state==='ruck'){$('status').textContent='RUCK · SUPPORT ARRIVING';say('Ball at the ruck.','Support players bind over the ball. Choose a highlighted forward when nine is ready.');}canvas.focus({preventScroll:true});}}
function updateStats(){$('phase').textContent=phase;$('tries').textContent=tries;$('gain').innerHTML=Math.max(0,Math.round((startY-players[carrier].y)/5.2))+'<span>m</span>'}
function end(success){state='end';if(success)tries++;$('status').textContent=success?'TRY · 5 POINTS':'POSSESSION LOST';$('start').textContent='Play again';say(success?'Over the line!':'Possession ended.',success?`Try scored. Session total: ${tries*5} points. Start again with a new shape or lineout.`:'Look for space outside the pods and pass before contact.');updateStats()}
function pass(index){if(state==='ruck'){feedRuck(index);return}if(state!=='playing'||paused||flight||cooldown>0)return;const a=players[carrier],b=players[index];if(!b||index===carrier||b.bound)return;if(b.y<a.y-5){say('Keep it backwards.','That receiver is ahead of the ball. Choose a support runner behind you.');return}hands=[];flight={from:{x:a.x,y:a.y},to:index,time:0,duration:Math.max(.15,dist(a,b)/700)};cooldown=.35;say('Ball away.',`Pass to ${b.n}. Keep moving to create the next opening.`)}
function sidePass(sign){let a=players[carrier];let options=players.map((p,i)=>({p,i})).filter(({p,i})=>i!==carrier&&(p.x-a.x)*sign>12&&p.y>=a.y-5).sort((a1,b)=>dist(a,a1.p)-dist(a,b.p));if(options.length)pass(options[0].i);else say('No receiver on that side.','Move into space or click a supporting teammate.')}
function tackle(){
 phase++;
 if(lineBroken)say('Chased down.','Cover defence makes the tackle. Recycle at the ruck.');const a=players[carrier];beginRuck(a.x,a.y,carrier);
}
function specialTargets(){
 if(!pattern)return [];
 const {stage,front,crash,wide,pull}=pattern;
 if(stage===2 && state==='ruck')return [...wide,crash,pull,front[0]];
 if(stage===1 && state==='playing' && [11,9].includes(carrier) && !flight)return [...wide,crash];
 return [];
}
function chooseTarget(n){
 const choices=specialTargets();
 if(choices.length){if(choices[n-1]!==undefined)pass(choices[n-1]);}
 else if(n<4)feedRuck(podIds[n-1]);
}
function refreshPod(){
 const group=+$('podSide').value||2, nine=players[scrumHalf];
 players.forEach(p=>{p.podRole=null});
 podIds=players.map((p,i)=>({p,i})).filter(({p,i})=>i<8&&p.group===group&&!p.bound).sort((a,b)=>dist(a.p,nine)-dist(b.p,nine)).map(x=>x.i);
 if(formation==='1421')podIds=podIds.slice(0,3);
 if(pattern)podIds=pattern.stage===1?pattern.front:pattern.wide;
 podIds.forEach((id,i)=>players[id].podRole=i+1);updateTactics();
}
function decisionRole(p){return p?.podRole===2?2:pattern?.stage===1&&p?.podRole===3?3:0}
function pullTarget(role){return role===3?11:backReceiver}
function tipTarget(role){return role===3?pattern?.crash:podIds[role]}
function updateTactics(){
 const available=state==='ruck'&&ruck&&ruck.ready&&!paused;
 const choices=specialTargets(),labels=['Outside 1','Outside 2','Crash','Pull','Egg'];
 $('podSide').disabled=!!pattern&&(state==='playing'||pattern.stage===2);
 for(let n=1;n<=5;n++){
  const b=$('feed'+n),id=(choices.length?choices:podIds)[n-1];
  b.hidden=id===undefined||(!choices.length&&pattern?.stage===1&&n===1);
  b.disabled=b.hidden||players[id]?.bound||id===carrier&&state==='playing'||!(available||(choices.length&&state==='playing'&&!paused&&!flight&&cooldown<=0));
  b.textContent=b.hidden?'':(choices.length?labels[n-1]:'Feed '+n)+' · #'+players[id].n;
 }
 const role=decisionRole(players[carrier]),incomingRole=flight?decisionRole(players[flight.to]):0,displayRole=incomingRole||role||2,pulling=runAction?.type==='pull';
 $('tip3').disabled=state!=='playing'||!role||tipTarget(role)===undefined||!!flight||paused||cooldown>0;
 $('tip3').textContent='T · '+displayRole+' tips to '+(displayRole===3?'crash':displayRole+1);
 $('pullBack').disabled=state!=='playing'||(!role&&!incomingRole)||paused||pulling||!!queuedAction||(!incomingRole&&cooldown>0)||players[pullTarget(displayRole)]?.bound;
 $('pullBack').textContent=queuedAction==='pull'?'Pull queued':pulling?'Pulling to back…':'B · '+displayRole+' pulls to '+(displayRole===3?'left back':'back');
 $('hitLine').disabled=state!=='playing'||!!flight||paused;
 $('ruckTitle').textContent=state==='ruck'?(available?'Nine is ready — choose a forward':'Support is securing the ball'):role?'Pod '+role+': hit, tip or pull':'Choose your receiver';
 $('podHint').textContent=podIds.length?'Highlighted roles: '+podIds.map((id,i)=>(i+1)+' = shirt '+players[id].n).join(' · ')+(podIds.length<3?' · This pod has no third receiver.':''):'This pod is committed to the ruck. Select the other pod.';
 if(pattern){
  if(choices.length){
   $('ruckTitle').textContent=state==='ruck'?(available?'Play off nine':'Securing the ball'):'Play off the back';
   $('podHint').textContent=state==='ruck'?'1 / 2 outside · C crash · B pull · G Egg':'1 / 2 outside · C crash';
  }else if(pattern.stage===1){
   $('podHint').textContent='Feed 2 or 3 · C = crash #'+players[pattern.crash].n+' · O1 / O2 outside';
  }
 }
 if(hands.length){$('ruckTitle').textContent='Hands to the edge';$('podHint').textContent='Next pass to #'+players[hands[0]].n+'. Click a teammate to change the play.';}
 $('hitLine').disabled ||= !!hands.length;
 if(choices.length){$('pullBack').disabled=true;$('tip3').disabled=true;}
 for(const name of ['hitLine','tip3','pullBack'])$(name).hidden=choices.length===5||!!hands.length||choices.length===3&&name!=='hitLine';

}
function beginRuck(x,y,downId=null,initial=false){
 hands=[];
 if(!initial && pattern){
  if(pattern.stage===1)pattern.stage=2;
  else pattern=null;
 }
 if((mode==='line'&&phase===2)||pattern?.stage===2)$('podSide').value=x>=500?'1':'2';
 const recoveringBreak=lineBroken,following=[...breakSupportIds];breakSupportIds=[];
 flight=null;maul=0;maulIds=[];queuedAction=null;runAction=null;route=null;keys={};lineBroken=false;trackedCarrier=-1;lastCarrierPosition=null;defenceLineY=clamp(y,120,480)-70;defenders.forEach(d=>{d.vx=0;d.vy=0;d.sprintTime=0;d.mode='line';d.reaction=0});cooldown=0;
 players.forEach(p=>{p.bound=false;p.grounded=false});defenders.forEach(d=>{d.bound=false});
 let group=+$('podSide').value||2;
 const threeCarry=pattern?.stage===2&&downId===pattern.front[2];
 const candidates=players.map((p,i)=>i).filter(i=>i!==downId&&i!==8&&!(downId===8&&i===10));
 // At the starting ruck leave the called forwards available. After contact use proximity.
 const cost=i=>dist(players[i],{x,y})-(recoveringBreak&&following.includes(i)?80:0)
  +(initial&&(pattern?i<8||i===9||i===11:players[i].group===group||i===9)?2000:0)
  +(pattern?.stage===2&&[...pattern.wide,pattern.crash,pattern.pull,pattern.front[0]].includes(i)?500:0);
 candidates.sort((a,b)=>cost(a)-cost(b));
 const support=threeCarry?[pattern.front[1],pattern.crash]:candidates.slice(0,2);
 if(pattern?.stage===2){
  // Fill vacated outside roles if one of the options was tackled.
  const used=new Set([8,downId,...support,pattern.front[0]]);
  const reserve=id=>{if(id===downId||support.includes(id)){
   id=candidates.find(i=>i<8&&!used.has(i)&&!pattern.wide.includes(i)&&i!==pattern.crash);
  }used.add(id);return id};
  pattern.wide=pattern.wide.map(reserve);
  if(!threeCarry)pattern.crash=reserve(pattern.crash);
  if(used.has(pattern.pull))pattern.pull=candidates.find(i=>i>8&&!used.has(i));
 }
 const defendersAtRuck=defenders.map((d,i)=>({d,i})).sort((a,b)=>dist(a.d,{x,y})-dist(b.d,{x,y})).slice(0,2).map(x=>x.i);
 if(downId!==null){players[downId].bound=true;players[downId].grounded=true;}
 support.forEach(i=>players[i].bound=true);defendersAtRuck.forEach(i=>defenders[i].bound=true);
 ruck={x:clamp(x,140,860),y:clamp(y,120,480),time:0,support,downId,defenders:defendersAtRuck};
 scrumHalf=downId===8?10:8;backReceiver=[9,11,12,13,14,10].find(i=>i!==scrumHalf&&!players[i].bound);carrier=scrumHalf;players[scrumHalf].bound=false;players[scrumHalf].grounded=false;
 if(threeCarry)ruck.relief=candidates.find(i=>!support.includes(i)&&![...pattern.wide,pattern.pull,pattern.front[0]].includes(i));
 state='ruck';
 players[scrumHalf].x=ruck.x;players[scrumHalf].y=ruck.y+58;
 if(!players.some(p=>p.group===group&&!p.bound)){group=group===1?2:1;$('podSide').value=String(group)}
 layoutRuck();refreshPod();
 $('status').textContent='RUCK · SUPPORT ARRIVING';say(initial?'Set at the ruck.':'Contact. Build the ruck.', 'Two support players bind against the defenders. Nine will feed the forward you select.');
}
function layoutPattern(x,y){
 const {front,wide,crash,pull,stage}=pattern;
 const sign=stage===1?(+$('podSide').value===1?-1:1):(x<500?1:-1);
 pattern.sign=sign;
 const place=(id,offset,depth)=>{
  if(!players[id].bound)Object.assign(players[id],{targetX:clamp(x+sign*offset,85,915),targetY:Math.min(577,y+depth)});
 };
 if(stage===1){
  front.forEach((id,k)=>place(id,65+k*48,68+k*9));
  place(crash,211,100);place(11,190,151);place(9,111,147);
  place(wide[0],272,111);place(wide[1],329,123);
  place(0,-240,86);place(7,390,140);
 }else{
  place(front[0],-42,69);place(crash,55,72);
  place(wide[0],116,81);place(wide[1],176,89);place(pull,148,146);
 }
}
function layoutRuck(){
 if(!ruck)return;const {x,y}=ruck;
 for(const group of [0,1,2,3]){
 const ids=players.map((p,i)=>({p,i})).filter(({p,i})=>i<8&&p.group===group&&!p.bound).sort((a,b)=>dist(a.p,players[scrumHalf])-dist(b.p,players[scrumHalf])).map(a=>a.i);
 const sign=group<2?-1:1;
 ids.forEach((id,k)=>{players[id].targetX=clamp(x+sign*(group===0||group===3?320:90+k*53),left+20,right-20);players[id].targetY=Math.min(bottom-25,y+68+k*9);});
 }
 for(let i=9;i<15;i++)if(!players[i].bound&&i!==scrumHalf){players[i].targetX=clamp(x+(i-11)*90,left+25,right-25);players[i].targetY=Math.min(bottom-20,y+125+(i%2)*15);}
 const side=(+$('podSide').value===1?-1:1);if(!players[backReceiver].bound){players[backReceiver].targetX=clamp(x+side*150,left+25,right-25);players[backReceiver].targetY=Math.min(bottom-20,y+130);}
 if(pattern){
  layoutPattern(x,y);
  // Give the remaining backs width on the blind side.
  const spare=players.map((p,i)=>i).filter(i=>i>=9&&i!==scrumHalf&&!players[i].bound&&i!==pattern.pull&&!(pattern.stage===1&&i===11));
  spare.forEach((id,k)=>{
   const width=pattern.sign===1?x-85:915-x;
   players[id].targetX=x-pattern.sign*width*(k+1)/(spare.length+1);
   players[id].targetY=Math.min(578,y+140);
  });
 }
}
function ruckTick(dt){
 ruck.time+=dt;const {x,y,support,downId}=ruck;
 players.forEach((p,i)=>{let tx=p.targetX??p.x,ty=p.targetY??p.y;
 if(i===downId){tx=x;ty=y+6}else if(support.includes(i)){tx=x+(support.indexOf(i)?17:-17);ty=y+18}else if(i===scrumHalf){tx=x;ty=y+58}
 p.x=lerp(p.x,tx,dt*4);p.y=lerp(p.y,ty,dt*4);
 });
 defenders.forEach((d,i)=>{let at=ruck.defenders.indexOf(i);const home=defenceHome(i,defenceLineY);let tx=at>=0?x+(at?17:-17):home.x,ty=at>=0?y-9:home.y;d.x=lerp(d.x,tx,dt*3);d.y=lerp(d.y,ty,dt*3)});
 ruck.ready=ruck.relief===undefined&&ruck.time>=1.5&&support.every((id,k)=>dist(players[id],{x:x+(k?17:-17),y:y+18})<12);
 if(ruck.relief!==undefined&&ruck.time>=.85&&dist(players[pattern.crash],{x,y})<35){
  players[pattern.crash].bound=false;
  support[1]=ruck.relief;players[ruck.relief].bound=true;delete ruck.relief;
  layoutRuck();
 }
 if(ruck.ready){$('status').textContent='BALL AVAILABLE · SELECT RECEIVER';}
 refreshPod();updateStats();
}
function feedRuck(id){
 if(state!=='ruck'||paused||!ruck.ready||!players[id]||players[id].bound)return;
 const targets=pattern?.stage===1?pattern.front.slice(1):pattern?specialTargets():podIds;
 if(!targets.includes(id))return;
 const egg=pattern?.stage===2&&id===pattern.front[0];
 state='playing';ruck.release=0;const a=players[scrumHalf],b=players[id];
 flight={from:{x:a.x,y:a.y},to:id,time:0,duration:dist(a,b)/500};cooldown=Math.min(.25,flight.duration);
 route={type:'feed',from:{x:a.x,y:a.y},to:{x:b.x,y:b.y},life:2};
 if(egg)runAction={type:'hit',actor:id,time:0};
 if(!b.podRole){
  $('status').textContent=egg?'EGG · SHORT CARRY':'NINE TO #'+b.n;
  say('Nine to #'+b.n+'.',egg?'Short carry off nine. Steer to change the line.':'Run or pass to a support player.');
  updateTactics();canvas.focus({preventScroll:true});return;
 }
 $('status').textContent='NINE TO POD '+b.podRole;
 say('Nine feeds '+b.podRole+'.',decisionRole(b)?'Choose H to hit, T to tip to '+(b.podRole===3?'crash':b.podRole+1)+', or B to pull to '+(b.podRole===3?'the left back.':'the back.'):'Press H to hit a direct line or steer with WASD.');updateTactics();canvas.focus({preventScroll:true});
}
function podAction(type){
 if(hands.length)return;
 if(type==='pull'&&state==='playing'&&!paused&&flight&&decisionRole(players[flight.to])&&!players[pullTarget(decisionRole(players[flight.to]))].bound){queuedAction='pull';say('Pull queued.','Pod '+players[flight.to].podRole+' will show the hit and pull to the '+(players[flight.to].podRole===3?'left back':'back')+' as soon as the ball arrives.');updateTactics();canvas.focus({preventScroll:true});return}
 if(runAction?.type==='pull')return;
 if(state!=='playing'||paused||flight||cooldown>0)return;
 const a=players[carrier],role=decisionRole(a);
 if(type==='tip'){
 if(!role||tipTarget(role)===undefined)return;const id=tipTarget(role);players[id].y=Math.max(players[id].y,a.y+8);pass(id);
 if(flight){route={type:'tip',from:{x:a.x,y:a.y},to:{x:players[id].x,y:players[id].y},life:2};say(role===3?'Three tips to crash.':'Two tips to three.','Short ball to the outside forward. Press H for the hit line.');}
 }else if(type==='pull'){
 const receiver=pullTarget(role);if(!role||players[receiver].bound)return;const back=players[receiver];back.x=clamp(a.x+(pattern?pattern.sign*42:role===3||+$('podSide').value===1?-70:50),left+15,right-15);back.y=clamp(a.y+65,tryLineY+20,bottom-12);
 runAction={type:'pull',actor:carrier,receiver,time:0,origin:{x:a.x,y:a.y}};
 route={type:'pull',from:{x:a.x,y:a.y},to:{x:back.x,y:back.y},life:3};say('Show the hit. Pull behind.', 'Pod '+role+' attacks the line, then passes behind to the '+(role===3?'left back':'back')+' wearing '+players[receiver].n+'.');
 }else{
 runAction={type:'hit',actor:carrier,time:0,origin:{x:a.x,y:a.y}};route={type:'hit',from:{x:a.x,y:a.y},to:{x:a.x,y:a.y-110},life:2};say('Hit line.', 'Direct carry at the defence. WASD takes over the run; contact creates a ruck.');
 }
 updateTactics();canvas.focus({preventScroll:true});
}

function lineLift(){
 if(t<2)return 0;if(t<3.2)return Math.min(25,(t-2)*30);
 if(call().delivery==='Silver')return 25;
 return 25*(1-clamp((t-3.2)/1.1,0,1));
}
function lineTick(dt){
 t+=dt;const c=call(),j=line.j,target=line.target;
 for(let i=0;i<c.n;i++){const p=players[line[i].id];p.x=lerp(line[i].initial,line[i].role?target+(i-j)*32:line[i].initial,(t-.5)/1.5)}
 $('status').textContent=t<2?(c.dir==='RTF'?'RACE TO FRONT':c.dir==='RTB'?'RACE TO BACK':'SET IN THE MIDDLE'):t<3.2?'LIFT · CATCH':c.delivery==='Silver'?'SILVER · OFF THE TOP':c.delivery==='Gold'?'GOLD · LOWER & POP':'MAUL · BIND';
 const release=c.delivery==='Silver'?3.35:4.45;
 if(t<release)return;
 // Continue from the exact catch positions. Never rebuild the team at delivery.
 carrier=line[j].id;const jumper=players[carrier];const elevation=lineLift();
 state='playing';cooldown=1.1;players.forEach(p=>p.role='');refreshPod();
 if(c.delivery==='Maul'){
 maul=6;maulIds=line.filter(p=>p.role==='L').map(p=>p.id);maulIds.forEach(id=>players[id].bound=true);
 $('status').textContent='MAUL · YOU CONTROL THE DRIVE';say('Catch secured. Drive or release.','Move the jumper with WASD. Lifters bind alongside you. Click a back or use Q / E to release.');
 }else{
 const receiver=$('lineExit').value==='10'?9:8,p=players[receiver];
 flight={from:{x:jumper.x,y:jumper.y-elevation},to:receiver,time:0,duration:Math.max(.4,dist(jumper,p)/300),action:'lineout'};
 route={type:'feed',from:{...flight.from},to:{x:p.x,y:p.y},life:2};
 $('status').textContent=c.delivery.toUpperCase()+' · PASS TO '+p.n;
 say('Play off the lineout.',c.delivery+' delivery to '+p.n+'. Steer the receiver with WASD during the pass, then run or pass from the same position.');
 }
 updateStats();
}

function updateBreakSupport(dt,a){
 if(!lineBroken){breakSupportIds=[];return}
 const candidates=players.map((p,i)=>({p,i})).filter(({p,i})=>i!==carrier&&i!==8&&!p.bound&&!p.grounded);
 // Retain runners until a pass changes the carrier, avoiding flickering assignments.
 breakSupportIds=breakSupportIds.filter(id=>candidates.some(x=>x.i===id)).slice(0,3);
 candidates.sort((x,y)=>dist(x.p,a)-dist(y.p,a));
 for(const {i} of candidates)if(breakSupportIds.length<3&&!breakSupportIds.includes(i))breakSupportIds.push(i);
 breakSupportIds.forEach((id,k)=>{
  const p=players[id],tx=clamp(a.x+[-32,32,0][k],left+18,right-18),ty=clamp(a.y+[42,48,78][k],tryLineY+20,bottom-12);
  const distance=Math.hypot(tx-p.x,ty-p.y)||1,step=Math.min(distance,112*dt);
  p.x+=(tx-p.x)/distance*step;p.y+=(ty-p.y)/distance*step;
 });
}
// Positions are in pitch pixels; sprint/turn values are gameplay tuning.
function defenceHome(i,lineY){
 if(i===14)return {x:500,y:Math.max(tryLineY+10,lineY-165)};
 if(i===10||i===13)return {x:i===10?145:855,y:Math.max(tryLineY+12,lineY-95)};
 const lineIds=[0,1,2,3,4,5,6,7,8,9,11,12];return {x:105+lineIds.indexOf(i)*72,y:Math.max(tryLineY+15,lineY)};
}
function updateDefence(dt,ballCarrier){
 const a=ballCarrier;if(!a)return;
 let vx=0,vy=0;
 if(trackedCarrier===carrier&&lastCarrierPosition&&dt>0){vx=clamp((a.x-lastCarrierPosition.x)/dt,-110,110);vy=clamp((a.y-lastCarrierPosition.y)/dt,-110,110);}
 trackedCarrier=carrier;lastCarrierPosition={x:a.x,y:a.y};
 const passed=defenders.filter((d,i)=>![10,13,14].includes(i)&&!d.bound&&d.y>a.y+14).length;
 if(!lineBroken&&!flight&&a.y<defenceLineY-12&&passed>=3){lineBroken=true;$('status').textContent='LINE BREAK · COVER DEFENCE CHASING';say('Line break! Keep working.','Defenders chase and cover the angle. Teammates track behind you for a pass or clear-out support.');}
 const pressure=.7+.3*+$('difficulty').value;
 defenders.forEach((d,i)=>{
  if(d.bound){d.vx=0;d.vy=0;return}
  const distance=dist(d,a),behind=d.y>a.y+12,isBack=i>=8,deep=[10,13,14].includes(i);
  let mode=lineBroken?(behind?'chase':'cover'):distance<165?'press':deep?'sweep':'line';
  if(d.mode!==mode){if(mode==='chase')d.reaction=isBack?.12:.24;d.mode=mode;}
  d.reaction=Math.max(0,(d.reaction||0)-dt);
  let tx,ty,maxSpeed;
  if(mode==='chase'||mode==='cover'){
   d.sprintTime=(d.sprintTime||0)+dt;
   const lead=mode==='cover'?clamp(distance/220,.15,1.1):.18;
   tx=clamp(a.x+vx*lead,left+12,right-12);ty=clamp(a.y+vy*lead,tryLineY,bottom-10);
   maxSpeed=(isBack?(deep?124:116):89)*pressure*(d.sprintTime>4?.91:1);
  }else if(mode==='press'){
   tx=a.x+vx*.12;ty=a.y+vy*.12;maxSpeed=(isBack?73:64)*pressure;
  }else{
   const home=defenceHome(i,defenceLineY);tx=clamp(home.x+(a.x-500)*(deep?.4:.2),left+12,right-12);ty=home.y;maxSpeed=(deep?65:40)*pressure;
  }
  d.targetX=tx;d.targetY=ty;
  const length=Math.hypot(tx-d.x,ty-d.y)||1;
  if(d.reaction>0)maxSpeed*=.3;
  maxSpeed=Math.min(maxSpeed,length/Math.max(dt,.001));
  const desiredX=(tx-d.x)/length*maxSpeed,desiredY=(ty-d.y)/length*maxSpeed;
  const oldX=d.vx||0,oldY=d.vy||0,difference=Math.hypot(desiredX-oldX,desiredY-oldY)||1,factor=Math.min(1,260*dt/difference);
  d.vx=oldX+(desiredX-oldX)*factor;d.vy=oldY+(desiredY-oldY)*factor;
  d.x=clamp(d.x+d.vx*dt,left+10,right-10);d.y=clamp(d.y+d.vy*dt,tryLineY-10,bottom);
 });
}
function tick(dt){updateTactics();if(paused)return;if(route)route.life-=dt;if(state==='ruck'){ruckTick(dt);return}if(state==='line'){lineTick(dt);return}if(state!=='playing')return;if(ruck){ruck.release=(ruck.release||0)+dt;if(ruck.release>2.5){players.forEach(p=>{p.bound=false;p.grounded=false});defenders.forEach(d=>d.bound=false);ruck=null;}}cooldown=Math.max(0,cooldown-dt);maul=Math.max(0,maul-dt);const controlled=flight?.action==='lineout'?flight.to:carrier;let a=players[controlled];let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0),len=Math.hypot(dx,dy)||1;if((dx||dy)&&runAction?.type!=='pull')runAction=null;if(runAction&&runAction.actor===carrier){runAction.time+=dt;if(!dx&&!dy){dy=-1;dx=0;len=1;}if(runAction.type==='pull'&&runAction.time>.45){cooldown=0;pass(runAction.receiver??backReceiver);if(flight){flight.action='pull';$('status').textContent='PULL · BALL TO BACK';}runAction=null;}else if(runAction.time>1.15)runAction=null;}let speed=maul>0?58:96;a.x=clamp(a.x+dx/len*speed*dt,left+13,right-13);a.y=clamp(a.y+dy/len*speed*dt,tryLineY-8,bottom-10);updateBreakSupport(dt,players[carrier]);players.forEach((p,i)=>{if(i===controlled||i===carrier||p.bound||breakSupportIds.includes(i))return;let targetY=clamp(a.y+48+(i%3)*19,tryLineY+30,bottom-12);if(p.podRole&&players[carrier].podRole){targetY=a.y+(p.podRole-players[carrier].podRole)*12+12;}if(i===backReceiver||i===runAction?.receiver)targetY=a.y+65;
 if(pattern?.stage===1 && [pattern.crash,...pattern.wide].includes(i)){
  const depth=i===pattern.crash?15:32+pattern.wide.indexOf(i)*14;
  if(flight?.action==='pull'||[9,11].includes(carrier)){
   const back=players[flight?.action==='pull'?flight.to:carrier];
   targetY=Math.min(bottom-10,back.y+depth);
   p.y=Math.min(targetY,Math.max(p.y,back.y));
  }
 }
 targetY=Math.min(targetY,bottom-10);p.y+=clamp(targetY-p.y,-65*dt,65*dt);});if(maulIds.length){if(maul>0&&!flight){maulIds.forEach((id,k)=>{players[id].x=lerp(players[id].x,a.x+(k?22:-22),dt*10);players[id].y=lerp(players[id].y,a.y+8,dt*10)})}else{maulIds.forEach(id=>players[id].bound=false);maulIds=[];maul=0;}}if(flight){flight.time+=dt;if(flight.time>=flight.duration){const completedAction=flight.action;carrier=flight.to;flight=null;a=players[carrier];if(mode==='line'&&phase===1&&carrier===8&&completedAction!=='hands'){
 hands=[9,11,12,13];handsDelay=.16;cooldown=0;
 $('status').textContent='HANDS · NINE TO TEN';say('Move it wide.','Nine distributes to 10, then 12, 13 and 14. Pass manually to override.');
 }else if(completedAction==='lineout'){say('Lineout delivery complete.','You control shirt '+a.n+'. Run or pass; the lineout players support from their current positions.');$('status').textContent='LIVE · OFF THE LINEOUT';}if(completedAction==='hands'&&!hands.length){
 runAction={type:'hit',actor:carrier,time:0};
 $('status').textContent='ATTACK THE EDGE';say('Ball wide.','Carry or pass. The next pod sets back infield.');
 }
 if(completedAction==='pull'){cooldown=0;say('Pull complete.','The back wearing '+a.n+' has the ball. Continue with WASD.');$('status').textContent='BACK IN POSSESSION';}if(queuedAction){const action=queuedAction;queuedAction=null;cooldown=0;podAction(action);}}}
if(hands.length&&!flight){
  handsDelay-=dt;
  if(handsDelay<=0){
   const [next,...rest]=hands;
   cooldown=0;players[next].y=Math.max(players[next].y,a.y);
   pass(next);
   if(flight){hands=rest;handsDelay=.14;flight.action='hands';$('status').textContent='HANDS · TO #'+players[next].n;}
  }
 }
 updateDefence(dt,players[carrier]);if(a.y<=tryLineY){end(true);return}if(!hands.length&&cooldown===0&&!flight&&defenders.some(d=>!d.bound&&dist(d,a)<20)){tackle()}updateStats();}
function path(x1,y1,x2,y2,color,dash=[]){ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])}
function dot(p,enemy=false,lift=0){ctx.save();ctx.translate(p.x,p.y-lift);if(p.grounded)ctx.scale(1.7,.65);ctx.fillStyle='#0003';ctx.beginPath();ctx.ellipse(2,8+lift,15,7,0,0,Math.PI*2);ctx.fill();if(p===players[carrier]&&state!=='line'){ctx.strokeStyle='#efd27b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.stroke();}ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fillStyle=enemy?'#e89170':'#e6efd7';ctx.fill();ctx.strokeStyle=enemy?'#8f513e':'#fbfff3';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle=enemy?'#492b24':'#263d2c';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.role||p.n,0,0);if(enemy&&(p.mode==='chase'||p.mode==='cover')){ctx.strokeStyle=p.mode==='cover'?'#ffd6a5':'#ffad8d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.stroke();}ctx.restore();if(!enemy&&p.podRole){ctx.fillStyle='#d9ee84';ctx.beginPath();ctx.arc(p.x,p.y-26,11,0,Math.PI*2);ctx.fill();ctx.fillStyle='#152218';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(p.podRole,p.x,p.y-26)}if(!enemy&&breakSupportIds.includes(players.indexOf(p))){ctx.strokeStyle='#83dbbf';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.stroke();}if(p.bound&&!p.grounded){ctx.strokeStyle=enemy?'#ed9777':'#e2eead';ctx.lineWidth=4;path(p.x-12,p.y+10,p.x+12,p.y+10,ctx.strokeStyle)}}
function ball(x,y){ctx.save();ctx.translate(x,y);ctx.rotate(-.6);ctx.fillStyle='#f2d68c';ctx.strokeStyle='#54492c';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,6,9,0,0,Math.PI*2);ctx.fill();ctx.stroke();path(0,-5,0,5,'#8b7646');ctx.restore()}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle='#264d37';ctx.fillRect(0,0,W,H);for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#2b553c':'#2e593f';ctx.fillRect(left,tryLineY+i*52,right-left,52)}ctx.fillStyle='#224632';ctx.fillRect(left,32,right-left,40);ctx.fillRect(left,bottom,right-left,36);ctx.lineWidth=2;ctx.strokeStyle='#b5c9a78c';ctx.strokeRect(left,tryLineY,right-left,bottom-tryLineY);[tryLineY+114,tryLineY+260,bottom-114].forEach(y=>path(left,y,right,y,'#b5c9a78c'));[tryLineY+208,tryLineY+312].forEach(y=>path(left,y,right,y,'#b5c9a760',[9,12]));[left+62,right-62].forEach(x=>path(x,tryLineY,x,bottom,'#b5c9a750',[9,15]));ctx.fillStyle='#c3d7b688';ctx.textAlign='center';ctx.font='12px sans-serif';ctx.fillText('ATTACKING TRY LINE',500,52);ctx.fillText('22',44,tryLineY+118);ctx.fillText('50',44,tryLineY+264);ctx.fillText('22',44,bottom-110);path(470,tryLineY-13,530,tryLineY-13,'#e5ead4');path(470,tryLineY-29,470,tryLineY+4,'#e5ead4');path(530,tryLineY-29,530,tryLineY+4,'#e5ead4');
if(mode==='open'&&state==='ready'&&!pattern){let groups=formation.split('').map(Number),off=0;groups.forEach((n,g)=>{let ps=players.slice(off,off+n);off+=n;ctx.strokeStyle='#d9ee8455';ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.beginPath();ctx.roundRect(ps[0].x-25,ps[0].y-25,ps.at(-1).x-ps[0].x+50,73,15);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#e0edaf';ctx.font='12px sans-serif';ctx.fillText(n+' FORWARD'+(n>1?'S':''),(ps[0].x+ps.at(-1).x)/2,ps[0].y-38);});}
if(mode==='line'&&(state==='line'||state==='ready')){path(100,310,100,415,'#e0e6ce99',[6,6]);path(510,310,510,415,'#e0e6ce99',[6,6]);ctx.fillStyle='#d9e4cd';ctx.font='12px sans-serif';ctx.fillText('5m',100,435);ctx.fillText('15m',510,435);if(t<2.2){line.forEach(p=>{if(p.role)path(p.initial,405,line.target+(p.n-1-line.j)*32,405,'#d9ee8499',[5,5])})}}
drawTactics();defenders.forEach(p=>dot(p,true));let c=call(),lift=state==='line'?lineLift():0;players.forEach((p,i)=>dot(p,false,state==='line'&&i===line[line.j].id?lift:0));if(state==='line'){const j=players[line[line.j].id];if(t<2)ball(40,380);else if(t<3.2){const f=(t-2)/1.2;ball(lerp(40,j.x,f),380-Math.sin(f*Math.PI)*80-lift*f)}else ball(j.x,j.y-lift-10)}else if(state==='ruck'){ball(ruck.x,ruck.y+32)}else if(flight){let p=players[flight.to],f=flight.time/flight.duration;ball(lerp(flight.from.x,p.x,f),lerp(flight.from.y,p.y,f)-Math.sin(f*Math.PI)*16)}else{let a=players[carrier];ball(a.x+15,a.y-9)}
if(paused){ctx.fillStyle='#0a1a16aa';ctx.fillRect(0,0,W,H);ctx.fillStyle='#eef3dd';ctx.font='bold 36px sans-serif';ctx.fillText('PAUSED',500,320)}}
function pause(){if(state!=='playing'&&state!=='line'&&state!=='ruck')return;paused=!paused;$('pause').textContent=paused?'Resume':'Pause';$('start').textContent=paused?'Resume play':'Play running';if(!paused)canvas.focus()}
let resumeAfterSettings=false;
$('settingsButton').onclick=()=>{
 resumeAfterSettings=!paused && ['playing','line','ruck'].includes(state);
 keys={};
 if(resumeAfterSettings)pause();
 $('settings').showModal();
};
$('settings').addEventListener('close',()=>{
 if(resumeAfterSettings && paused)pause();
 resumeAfterSettings=false;
 canvas.focus({preventScroll:true});
});
$('speed').addEventListener('pointerup',()=>canvas.focus({preventScroll:true}));
$('start').onclick=start;$('reset').onclick=setup;$('pause').onclick=pause;$('help').onclick=()=>{if(!paused&&(state==='playing'||state==='line'||state==='ruck'))pause();$('instructions').showModal()};$('closeHelp').onclick=()=>$('instructions').close();$('instructions').addEventListener('close',()=>keys={});
function setMode(m){mode=m;$('openSettings').hidden=m!=='open';$('lineSettings').hidden=m!=='line';$('openTab').classList.toggle('selected',m==='open');$('lineTab').classList.toggle('selected',m==='line');$('coach').textContent=m==='open'?'The shape distributes eight forwards. Ruck support temporarily leaves that shape. Highlighted pod roles 1–2–3 are ordered from nine; shirt numbers stay inside each player. Feed 2 for tip or pull options.':'H = Hooker · L = Lifter · J = Jumper. The five presets come from your photos. Full is interpreted as seven in the line. Gold, Middle and Maul extend the call structure.';setup()}
$('openTab').onclick=()=>setMode('open');$('lineTab').onclick=()=>setMode('line');document.querySelectorAll('[data-form]').forEach(b=>b.onclick=()=>{formation=b.dataset.form;document.querySelectorAll('[data-form]').forEach(x=>x.classList.toggle('selected',x===b));setup()});$('preset').onchange=()=>{let [n,a,d]=$('preset').value.split(',');$('numbers').value=n;$('alignment').value=a;$('direction').value=d;$('delivery').value='Silver';updateCall();setup()};['numbers','alignment','direction','delivery'].forEach(id=>$(id).onchange=()=>{updateCall();setup()});
window.addEventListener('keydown',e=>{if($('settings').open||$('instructions').open||['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;let k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(e.repeat)return;keys[e.key.startsWith('Arrow')?e.key:k]=true;if(k===' ')start();if(k==='p')pause();if(k==='q')sidePass(-1);if(k==='e')sidePass(1);if(['1','2','3'].includes(k))chooseTarget(+k);if(k==='c'&&specialTargets().length)chooseTarget(3);if(k==='g'&&specialTargets().length===5)chooseTarget(5);if(k==='h')podAction('hit');if(k==='t')podAction('tip');if(k==='b'){if(specialTargets().length===5)chooseTarget(4);else podAction('pull')}});window.addEventListener('keyup',e=>keys[e.key.startsWith('Arrow')?e.key:e.key.toLowerCase()]=false);window.addEventListener('blur',()=>{keys={};if(!paused&&(state==='playing'||state==='line'||state==='ruck'))pause()});canvas.addEventListener('pointerdown',e=>{let r=canvas.getBoundingClientRect(),p={x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};let index=players.findIndex(a=>dist(a,p)<25);if(index>=0)pass(index);canvas.focus()});document.querySelectorAll('[data-key]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();if(state==='ready'||state==='end')start();if(paused)pause();keys[b.dataset.key]=true;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>keys[b.dataset.key]=false;});$('mobilePass').onclick=()=>{let a=players[carrier];sidePass(a.x>500?-1:1)};
function drawTactics(){
 if(mode==='line'&&(state==='line'||state==='ready'))return;
 if(ruck){ctx.fillStyle='#142e2499';ctx.beginPath();ctx.ellipse(ruck.x,ruck.y+8,48,35,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e3ecd1';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('RUCK',ruck.x,ruck.y-43);path(ruck.x-15,ruck.y+35,ruck.x+15,ruck.y+35,'#e5cf87');}
 if(pattern){
  const labels=pattern.stage===1?[[pattern.crash,'C'],[pattern.wide[0],'O1'],[pattern.wide[1],'O2'],[11,'Pull']]:[[pattern.crash,'C'],[pattern.pull,'Pull'],[pattern.front[0],'Egg']];
  ctx.fillStyle='#a7efff';ctx.font='bold 14px sans-serif';ctx.textAlign='center';
  for(const [id,label] of labels){const p=players[id];if(!p.bound)ctx.fillText(label,p.x,p.y-23)}
 }
 const nine=players[scrumHalf];ctx.fillStyle='#d9ee84';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText('9 ROLE · #'+nine.n,nine.x,nine.y+26);
 if(state==='ruck'||state==='ready'){(specialTargets().length?specialTargets():pattern?.stage===1?podIds.slice(1):podIds).forEach(id=>{const p=players[id];path(nine.x,nine.y,p.x,p.y,'#d9ee8477',[5,6]);});}
 if(route&&route.life>0){const {from,to}=route;ctx.lineWidth=3;path(from.x,from.y,to.x,to.y,route.type==='pull'?'#8fd5ec':'#e2ed91',[6,5]);let angle=Math.atan2(to.y-from.y,to.x-from.x);path(to.x,to.y,to.x-12*Math.cos(angle-.45),to.y-12*Math.sin(angle-.45),'#e2ed91');path(to.x,to.y,to.x-12*Math.cos(angle+.45),to.y-12*Math.sin(angle+.45),'#e2ed91');ctx.lineWidth=1;}
}
$('podSide').onchange=()=>{if(state==='ready'&&pattern){setup();return}if(state==='ruck'){layoutRuck();ruck.time=0;ruck.ready=false;}refreshPod();canvas.focus({preventScroll:true})};
for(let n=1;n<=5;n++)$('feed'+n).onclick=()=>chooseTarget(n);
$('hitLine').onclick=()=>podAction('hit');$('tip3').onclick=()=>podAction('tip');$('pullBack').onclick=()=>podAction('pull');
$('lineExit').onchange=()=>{if(mode==='line'&&state==='ready')setup()};
$('speed').oninput=()=>{$('paceValue').textContent=Number($('speed').value).toFixed(2)+'×'};
function frame(now){let dt=Math.min((now-previous)/1000,.04)*+$('speed').value;previous=now;tick(dt);draw();requestAnimationFrame(frame)}updateCall();setup();requestAnimationFrame(frame);

})();
