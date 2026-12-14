const vm=require('node:vm'),fs=require('node:fs');
const events={},els={},defaults={numbers:'5',alignment:'Spread',direction:'RTF',delivery:'Silver',difficulty:'1',speed:'1',podSide:'2',lineExit:'9'};
const ctx=new Proxy({}, {get:()=>()=>{}});const el=id=>els[id]??={value:defaults[id]||'',textContent:'',innerHTML:'',hidden:false,classList:{toggle(){}},addEventListener(name,fn){events[id+':'+name]=fn},focus(){},getBoundingClientRect:()=>({left:100,top:200,width:500,height:330}),getContext:()=>ctx};
const box={document:{getElementById:el,querySelectorAll:()=>[]},window:{addEventListener(name,fn){events['window:'+name]=fn}},requestAnimationFrame(){},console,events};vm.createContext(box);vm.runInContext(fs.readFileSync('dist/game.js','utf8').replace('(()=>{','').replace(/\}\)\(\);\s*$/, ''),box);
vm.runInContext(`
function check(ok,msg){if(!ok)throw Error(msg)}
function secure(){for(let i=0;i<100;i++)tick(.02)}
function receive(){for(let i=0;i<100&&flight;i++)tick(.02)}
for(const shape of ['1331','1421'])for(const side of ['1','2']){
 formation=shape;$('podSide').value=side;setup();check(players.length===15&&defenders.length===15,'team count');start();check(state==='ruck','starts from ruck');check(ruck.support.length===2&&ruck.defenders.length===2,'ruck participants');check(ruck.support.every(i=>players[i].bound),'supports bound');
 let expected=shape==='1331'?3:3;check(podIds.length===expected,'correct pod size');feedRuck(podIds[0]);check(state==='ruck','early release blocked');secure();
 for(let i=1;i<podIds.length;i++)check(dist(players[podIds[i-1]],players[8])<=dist(players[podIds[i]],players[8]),'distance role order');
 let chosen=podIds[1];feedRuck(chosen);receive();check(carrier===chosen,'nine feeds chosen forward');
 podAction('tip');if(expected>=3){check(flight&&flight.to===podIds[2],'2 tips to 3');receive();}else check(!flight,'no nonexistent receiver');
 setup();start();secure();feedRuck(podIds[1]);receive();cooldown=0;podAction('pull');for(let i=0;i<40;i++)tick(.02);check(flight?.to===9||carrier===9,'pull pass behind pod');receive();check(carrier===9,'back receives pull');
 setup();start();secure();feedRuck(podIds[shape==='1421'?2:0]);receive();cooldown=0;let y=players[carrier].y;podAction('hit');tick(.1);check(players[carrier].y<y,'hit line runs forward');let down=carrier;tackle();check(state==='ruck'&&players[down].grounded,'tackled carrier on ground');check(ruck.support.length===2,'support in recycled ruck');check(!podIds.includes(down),'bound carrier cannot receive');
}
formation='1331';$('podSide').value='2';setup();start();secure();let receiver=players[podIds[1]],choice=podIds[1];events['pitch:pointerdown']({clientX:100+receiver.x/2,clientY:200+receiver.y/2});check(flight?.to===choice,'scaled click selects ruck receiver');receive();events['window:keydown']({key:'w',target:{tagName:'BUTTON'},preventDefault(){},repeat:false});check(keys.w,'button focus movement');pause();check(paused,'pause');start();check(!paused,'resume');
for(const value of ['0.15','0.85','1.35','2']){$('speed').value=value;$('speed').oninput();check($('paceValue').textContent===Number(value).toFixed(2)+'×','pace output');}
for(const n of [5,7])for(const align of ['Spread','Bunch'])for(const dir of ['RTF','Middle','RTB'])for(const delivery of ['Silver','Gold','Maul']){mode='line';$('numbers').value=n;$('alignment').value=align;$('direction').value=dir;$('delivery').value=delivery;setup();check(line.length===n&&line.filter(p=>p.role==='J').length===1&&line.filter(p=>p.role==='L').length===2,'line roles');start();for(let i=0;i<400&&state==='line';i++)lineTick(.02);check(state==='playing','lineout handoff');}
mode='open';setup();start();secure();feedRuck(podIds[0]);receive();players[carrier].y=tryLineY;tick(.01);check(tries===1&&state==='end','score');setup();start();for(let i=0;i<30;i++){tackle();secure();check(state==='ruck','phase remains playable');feedRuck(podIds[0]);receive();}check(phase===31&&state==='playing','unlimited phases');
setup();state='playing';carrier=8;tackle();check(players[8].grounded&&ruck.downId===8&&scrumHalf!==8,'nine tackle preserves grounded player');setup();start();secure();for(const id of [...podIds]){setup();start();secure();feedRuck(id);receive();check(carrier===id,'each forward selectable');}console.log('PASS: ruck participants and recycle, role order, both shapes and sides, receiver choices, tip/pull/hit, pointer/keyboard/resume, pace, 36 lineouts, scoring and 31 continuous phases');
`,box);
vm.runInContext(`
mode='open';formation='1331';$('podSide').value='2';setup();start();secure();feedRuck(podIds[1]);receive();keys.w=true;podAction('pull');for(let i=0;i<60;i++)tick(.02);check(carrier===backReceiver,'pull completes while holding run');
`,box);
vm.runInContext(`
for(const shape of ['1331','1421'])for(const side of ['1','2'])for(const movement of ['w','ArrowUp','d']){
 formation=shape;$('podSide').value=side;setup();start();secure();feedRuck(podIds[1]);keys[movement]=true;podAction('pull');check(queuedAction==='pull','pull queues during feed');for(let i=0;i<90&&carrier!==backReceiver&&state==='playing';i++)tick(.02);check(carrier===backReceiver,'queued pull delivers with held movement '+shape+' '+side+' '+movement+' state='+state+' carrier='+carrier+' flight='+JSON.stringify(flight)+' action='+JSON.stringify(runAction));check($('headline').textContent==='Pull complete.','completion feedback');
}
setup();start();secure();feedRuck(podIds[1]);podAction('pull');setup();check(queuedAction===null,'reset clears queued pull');
console.log('PASS: held movement pull regression, queued pulls on both sides and formations, completion feedback and reset');
`,box);
vm.runInContext(`
for(const delivery of ['Silver','Gold','Maul'])for(const exit of ['9','10'])for(const count of [5,7]){
 mode='line';$('numbers').value=count;$('delivery').value=delivery;$('lineExit').value=exit;setup();const team=players;start();const release=delivery==='Silver'?3.35:4.45;while(t<release-.04)lineTick(.01);const before=players.map(p=>({x:p.x,y:p.y}));while(state==='line')lineTick(.01);
 check(players===team,'lineout retains same players');check(players.every((p,i)=>dist(p,before[i])<.01),'no teleport at lineout release');check(new Set(players.map(p=>p.n)).size===15,'unique jerseys');
 if(delivery==='Maul'){check(carrier===line[line.j].id&&!flight&&maulIds.length===2,'control bound maul after catch');let y=players[carrier].y;keys.w=true;tick(.1);check(players[carrier].y<y,'maul drive under user control');keys={};cooldown=0;pass(8);check(flight?.to===8,'release maul to nine');}
 else{check(flight?.to===+exit-1&&carrier===line[line.j].id,'real flight from jumper to chosen back');const id=flight.to,x=players[id].x;keys.d=true;tick(.1);check(players[id].x>x,'steer receiver during lineout pass');keys={};receive();check(players[carrier].n===+exit,'chosen receiver receives');}
}
mode='open';formation='1331';$('podSide').value='2';setup();start();secure();feedRuck(podIds[1]);receive();const xBefore=players[carrier].x;keys.d=true;podAction('pull');tick(.1);check(players[carrier].x>xBefore,'steering works during pull');check(runAction?.type==='pull','steering does not reset pull');for(let i=0;i<90&&carrier!==backReceiver&&state==='playing';i++)tick(.02);check(carrier===backReceiver,'steered pull delivers');
console.log('PASS: lineout position continuity, unique players, actual delivery to 9/10, steering in flight, controlled maul and release, steer-and-pull together');
`,box);
vm.runInContext(`
mode='open';formation='1421';$('podSide').value='1';setup();start();secure();const three=podIds[2],four=pattern.crash;feedRuck(three);receive();check(!$('tip3').disabled||decisionRole(players[carrier])===3,'third forward can decide');podAction('tip');check(flight?.to===four,'3 tips to crash');receive();check(carrier===four,'crash receives tip');
for(const queued of [false,true]){
 setup();start();secure();feedRuck(podIds[2]);if(!queued)receive();keys.d=true;podAction('pull');if(queued)check(queuedAction==='pull','3 queues pull');else check(players[11].x<players[carrier].x&&players[11].y>players[carrier].y,'left back positioned behind and left');for(let i=0;i<100&&carrier!==11&&state==='playing';i++)tick(.02);check(carrier===11,'3 pull reaches left back');
}
formation='1331';setup();start();secure();feedRuck(podIds[2]);receive();check(decisionRole(players[carrier])===0,'no nonexistent 4 in 1331');
console.log('PASS: 1421 pod 3 tips to crash, pulls to left back, queues pull and steers; 1331 role limits preserved');
`,box);
vm.runInContext(`
mode='open';formation='1331';$('difficulty').value='1';setup();state='playing';ruck=null;carrier=8;players[carrier].x=500;players[carrier].y=500;defenceLineY=550;defenders.forEach((d,i)=>{d.x=i===10?500:80;d.y=535;d.bound=false;d.vx=0;d.vy=0});keys.w=true;for(let i=0;i<250&&state==='playing';i++)tick(.02);check(state==='ruck'&&phase===2,'back chases down running carrier and creates ruck');
setup();state='playing';carrier=8;players[carrier].x=500;players[carrier].y=300;lineBroken=true;trackedCarrier=carrier;lastCarrierPosition={x:500,y:302};defenders[14].x=650;defenders[14].y=150;updateDefence(.02,players[carrier]);check(defenders[14].mode==='cover'&&defenders[14].targetY<players[carrier].y,'cover intercepts ahead');
setup();state='playing';carrier=0;lineBroken=true;players[0].x=700;players[0].y=300;players.forEach((p,i)=>{if(i!==0){p.x=200+i;p.y=470}});const origin=players.map(p=>({x:p.x,y:p.y}));updateBreakSupport(.1,players[0]);check(breakSupportIds.length===3,'three support runners');for(const id of breakSupportIds){check(players[id].x>origin[id].x&&players[id].y<origin[id].y,'support follows both axes');check(dist(players[id],origin[id])<=11.21,'support cannot teleport');}const followers=[...breakSupportIds];tackle();check(ruck.support.every(id=>followers.includes(id)),'following runners enter clearout');tick(.1);check(!ruck.ready,'ball waits for support');secure();check(ruck.ready,'support arrival makes ball available');
console.log('PASS: live chase-down tackle, cover intercept angle, three support runners with bounded movement, clear-out selection and arrival gating');
`,box);
vm.runInContext(`
mode='open';formation='1421';
for(const side of ['1','2']){
 $('podSide').value=side;
 for(const n of [1,2,3,4,5]){
  setup();start();secure();check($('feed4').hidden&&$('feed1').hidden,'only 2 and 3 open');
  feedRuck(pattern.crash);feedRuck(pattern.front[0]);check(state==='ruck','no crash or egg direct');
  const {front,crash,wide,pull}=pattern;
  chooseTarget(3);receive();podAction('hit');
  for(let i=0;i<180&&state==='playing';i++)tick(.02);
  check(ruck.downId===front[2]&&ruck.support.includes(front[1])&&ruck.support.includes(crash),'three carry clearout');
  secure();check(ruck.ready&&ruck.support.every(id=>players[id].bound),'relief arrives');
  const target=[...wide,crash,pull,front[0]][n-1];
  chooseTarget(n);check(flight?.to===target&&!players[target].bound,'second phase choice '+n);
  receive();check(carrier===target,'second phase delivered');
  if(n===5){let y=players[target].y;tick(.05);check(players[target].y<y,'egg short carry')}
 }
 for(const n of [1,2,3]){
  setup();start();secure();chooseTarget(3);podAction('pull');
  for(let i=0;i<100&&carrier!==11;i++)tick(.02);
  check(carrier===11,'pull reaches 12');
  for(let i=0;i<12;i++)tick(.02);
  const target=[...pattern.wide,pattern.crash][n-1];
  chooseTarget(n);check(flight?.to===target,'back to runner '+n);receive();check(carrier===target,'pass completes');
 }
}
mode='line';$('lineExit').value='9';
for(const dir of ['RTF','Middle','RTB'])for(const delivery of ['Silver','Gold']){
 $('direction').value=dir;$('delivery').value=delivery;setup();start();
 const seen=[];for(let i=0;i<600&&state!=='ruck';i++){tick(.02);if(state==='playing'&&seen.at(-1)!==carrier)seen.push(carrier)}
 check(seen.slice(-5).join(',')==='8,9,11,12,13','hands chain '+seen);
 check(ruck?.downId===13&&scrumHalf===8&&$('podSide').value==='1','wide tackle and infield reset');secure();check(podIds.length&&ruck.ready,'next feed ready');
}
console.log('PASS: mirrored carry, relief, Egg, crash, outside pair, deep back and hands to far edge');
`,box);
