import {initialPuzzle,applyPuzzle,assignSpawns} from "./puzzle-state.mjs";
function tests(){
  const assert=(v,m)=>{if(!v)throw Error(m)};
  let s=initialPuzzle(), t=1000;
  const act=(type,extra={},player="a",host=true)=>applyPuzzle(s,player,{type,...extra},host,t);
  assert(act("take",{item:"safeKey"}).message==="Now is not the best time","early key");
  assert(!act("nun-state",{state:"praying"}).ok,"early prayer");
  assert(act("shutter-button").message==="The Current Doesn't Reach","unpowered");
  assert(act("take",{item:"goat"}).ok,"goat pickup");
  assert(act("electrical-box").message==="With this object doesn't work!","wrong object");
  assert(act("skeleton").ok,"goat");
  assert(act("take",{item:"cable"}).ok&&act("electrical-box").ok&&act("shutter-button").ok,"power");
  assert(act("take",{item:"crowbar"}).ok,"crowbar");
  assert(act("remove-nail",{nail:0}).ok&&!s.trapdoor,"first nail");
  assert(act("remove-nail",{nail:1}).ok&&s.trapdoor,"second nail");
  assert(act("drop").ok,"drop crowbar");
  assert(act("take",{item:"code"}).ok&&act("locker").ok&&act("drop").ok,"locker");
  assert(act("take",{item:"scissors"}).ok&&act("cut-rope").ok&&act("drop").ok,"rope");
  assert(act("take",{item:"wings"}).ok&&act("skeleton").ok,"wings");
  assert(act("take",{item:"blanket"}).ok&&act("skeleton").ok,"blanket");
  for(const state of ["walking","idle","chasing","opening-door","closing-door","searching"]){assert(act("nun-state",{state}).ok,"state");assert(!act("take",{item:"safeKey"}).ok,"key denied "+state);}
  assert(!act("nun-state",{state:"praying"},"b",false).ok,"nonhost");
  assert(act("nun-state",{state:"praying"}).ok,"pray");t+=2001;
  assert(!act("take",{item:"safeKey"}).ok,"stale prayer");
  assert(act("nun-state",{state:"praying"}).ok&&act("take",{item:"safeKey"}).ok,"take while praying");
  assert(!act("take",{item:"safeKey"},"b").ok,"no duplicate");
  assert(act("drop").ok&&act("nun-state",{state:"walking"}).ok&&act("take",{item:"safeKey"},"b").ok,"recover dropped key");
  assert(act("safe",{},"b").ok&&act("safe",{},"b").ok,"safe");
  assert(act("take",{item:"masterKey"},"b").ok&&act("exit-padlock",{},"b").ok,"exit");
  const result=assignSpawns({a:["1","2"],b:["1"]},()=>0);
  assert(result.a==="2"&&result.b==="1","spawn backtracking");
  s=initialPuzzle();for(let i=0;i<5;i++)assert(act("next-day").ok,"day");assert(s.day===5&&s.gameOver,"five days");
  return "All puzzle regression assertions passed";
}
console.log(tests());
