// Original-rule adaptation. Geometry, exact scene spawn slots and AI integration are separate.
// Original level3 MonoBehaviour 6801 references two nail transforms: 2840 and 2841.
export function initialPuzzle() {
  return {revision:0,downed:{},floorDowned:{},reviveExit:{},bathroomVent:false,doors:{},positions:{},falls:{},props:{},power:false,shutters:false,shutterStartedAt:null,locker:false,nails:[],trapdoor:false,mascot:false,pieces:[],nunState:"roaming",prayerUntil:0,safeKeyTaken:false,safe:"locked",exitUnlocked:false,escapedPlayers:{},escaped:false,held:{},items:{cable:"scene",code:"scene",crowbar:"scene",goat:"scene",blanket:"scene",scissors:"locker",wings:"mascot",safeKey:"waist",masterKey:"safe",...Object.fromEntries([1873,1955,2049,2051,2480,2484,2633,2748,2781,2884,2940,3079].map(n=>["book:"+n,"scene"]))},day:1,dayStartedAt:0,gameOver:false,gameOverAt:null};
}

export function applyPuzzle(s, player, action, host, now) {
  const fail=message=>({ok:false,message,state:s});
  const success=(message="")=>{s.revision++;return {ok:true,message,state:s};};
  if(!action || typeof action.type!=="string")return fail("Invalid interaction");
  if(s.escaped||s.gameOver)return fail("Game finished");if(s.escapedPlayers?.[player])return fail("Already escaped");
  const held=()=>s.held[player]||null;
  const consume=(item,where)=>{delete s.held[player];s.items[item]=where;};
  s.escapedPlayers ||= {};s.downed ||= {};s.floorDowned ||= {};s.reviveExit ||= {};s.doors ||= {};s.positions ||= {};s.falls ||= {};s.props ||= {};for(const n of [1873,1955,2049,2051,2480,2484,2633,2748,2781,2884,2940,3079]){const k="book:"+n;if(!(k in s.items))s.items[k]="scene";}
  const pos=value=>Array.isArray(value)&&value.length===3&&value.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<500)?value:null;
  const remember=(item,value)=>{const p=pos(value);if(p)s.positions[item]=p;};
  const rememberFall=(item,from,to)=>{const a=pos(from),b=pos(to);if(!b)return false;remember(item,b);delete s.falls[item];if(a&&a[1]>=b[1]&&a[1]-b[1]<30&&Math.hypot(a[0]-b[0],a[2]-b[2])<3){s.falls[item]={from:a,to:b,at:now,duration:Math.max(150,Math.min(1600,Math.sqrt(2*Math.max(0,a[1]-b[1])/9.81)*1000))};}return true;};
  const positions=action.positions||{};const dropFor=id=>{const item=s.held[id];if(item){const at=pos(positions[id]);if(at)rememberFall(item,[at[0],at[1]+1,at[2]],[at[0],at[1]+.13,at[2]]);s.items[item]="dropped";delete s.held[id];}};
  const nextDay=()=>{for(const id of Object.keys(s.held))dropFor(id);s.downed={};s.floorDowned={};s.reviveExit={};s.nunState="roaming";s.prayerUntil=0;if(Number(s.day)>=5){s.day=5;s.gameOver=true;s.gameOverAt=now;}else{s.day=Number(s.day)+1;s.dayStartedAt=now;}return success();};
  if(Number.isInteger(action.expectedDay)&&action.expectedDay!==s.day)return fail("Day already changed");
  if(Object.values(s.downed).some(deadline=>deadline<=now))return nextDay();
  if(s.downed[player]&&!["revive-tick","down-player","next-day","nun-state","disconnect","floor-fail"].includes(action.type))return fail("You need to be revived");
  switch(action.type){
    case "floor-fail": {const p=pos(positions[player]);if(s.floorDowned[player])return fail("Already awaiting revival");if(!p||p[0]<-41.40||p[0]>-39.89||p[2]<38.21||p[2]>41.21||p[1]<12.90||p[1]>13.90)return fail("Not at the kitchen opening");if(!Array.isArray(action.players)||action.players.length<2)return nextDay();dropFor(player);s.downed[player]=s.downed[player]||now+240000;s.floorDowned[player]=[-40.65,9.731,41.35];delete s.reviveExit[player];if(action.players.every(id=>s.downed[id]))return nextDay();return success();}
    case "bathroom-vent":if(s.bathroomVent)return fail("Vent already open");if(held()!=="crowbar")return fail("Crowbar required");s.bathroomVent=true;return success("Vent opened");
    case "down-player": {if(!host||!Array.isArray(action.players)||!action.players.includes(action.target)||s.downed[action.target])return fail("Invalid capture");if(action.players.length<2)return nextDay();dropFor(action.target);s.downed[action.target]=now+240000;if(action.players.every(id=>s.downed[id]))return nextDay();return success();}
    case "revive": {const target=action.target;if(target===player||!s.downed[target]||s.downed[player])return fail("Cannot revive");const a=pos(positions[player]),b=pos(s.floorDowned[target]||positions[target]);if(!a||!b||Math.abs(a[1]-b[1])>.65||Math.hypot(a[0]-b[0],a[2]-b[2])>1.7)return fail("Move closer to your teammate");delete s.downed[target];if(s.floorDowned[target]){delete s.floorDowned[target];s.reviveExit[target]={at:now,position:[-44.1,13.285,40.65]};}return success();}
    case "revive-tick":return fail("");
    case "prop": {const id=action.id,p=pos(action.position);if(!p||typeof id!=="string"||!(/^(box:(1756|2481|3102|3105)|picture:(1732|1779|2020|2162|2164|2179|2248|2319|2547|2566|2650|2822|2926|2958|3034|3066|3129))$/.test(id)))return fail("Invalid object");if(id.startsWith("picture:")&&s.props[id])return fail("");s.props[id]={p,fallen:id.startsWith("picture:")};return success();}
    case "door": {
      if(typeof action.group!=="string"||!(/^(door:[0-9]+|lockerDoor)$/.test(action.group)))return fail("Invalid door");
      if(["door:2266","door:1900"].includes(action.group))return fail("This door is locked");
      if(action.group==="lockerDoor"&&!s.locker)return fail("Locker Code required");
      const isTrap=["door:2014","door:3113","door:2896","door:3200"].includes(action.group);
      if(isTrap){if(s.doors[action.group])return fail("Already opened");s.doors[action.group]=true;return success();}
      const open=action.group==="lockerDoor"?s.doors[action.group]!==false:!!s.doors[action.group];
      s.doors[action.group]=typeof action.open==="boolean"?action.open:!open;return success();
    }
    case "nun-state": {
      if(!host || !["roaming","walking","idle","chasing","praying","opening-door","closing-door","searching","attacking"].includes(action.state))return fail("Invalid Nun state");
      if(action.state==="praying"&&(s.pieces.length!==3))return fail("Skeleton incomplete");
      s.nunState=action.state;
      // The authoritative AI must renew this short lease while genuinely praying.
      s.prayerUntil=action.state==="praying"?now+2000:0;
      return success();
    }
    case "take": {
      const item=action.item;
      if(typeof item!=="string"||!Object.prototype.hasOwnProperty.call(s.items,item))return fail("Unknown item");
      if(item==="safeKey"&&s.items[item]==="waist"&&(s.nunState!=="praying"||s.prayerUntil<=now))return fail("Now is not the best time");
      if(held())return fail("Drop the object you are holding first");
      if(!["scene","dropped","waist"].includes(s.items[item]))return fail("Object unavailable");if(s.falls[item]&&now<s.falls[item].at+s.falls[item].duration)return fail("Object is falling");delete s.falls[item];
      if(item==="safeKey"&&s.items[item]==="waist")s.safeKeyTaken=true;
      s.items[item]="held";s.held[player]=item;return success();
    }
    case "drop": {
      const item=held();if(!item)return fail("No object held");
      if(!rememberFall(item,action.from,action.position))return fail("Invalid drop position");consume(item,"dropped");return success();
    }
    case "disconnect": {
      if(!held())return fail("");
      remember(held(),action.position);consume(held(),"dropped");return success();
    }
    case "electrical-box":
      if(s.power)return fail("Electricity already restored");
      if(held()!=="cable")return fail("With this object doesn't work!");
      consume("cable","installed");s.power=true;return success("You Have Restored the Electrical Current");
    case "shutter-button":
      if(!s.power)return fail("The Current Doesn't Reach");
      if(s.shutters)return fail("");
      s.shutters=true;s.shutterStartedAt=now+250;return success();
    case "locker":
      if(s.locker)return fail("");
      if(held()!=="code")return fail("Locker Code required");
      s.locker=true;consume("code","installed");s.items.scissors="scene";return success();
    case "remove-nail":
      if(held()!=="crowbar")return fail("Crowbar required");
      if(!Number.isInteger(action.nail)||action.nail<0||action.nail>=2||s.nails.includes(action.nail))return fail("Invalid nail");
      s.nails.push(action.nail);if(s.nails.length===2)s.trapdoor=true;return success();
    case "cut-rope":
      if(held()!=="scissors")return fail("Scissors required");
      if(!s.shutters||s.mascot)return fail("Object unavailable");
      if(!rememberFall("wings",action.from,action.position))return fail("Invalid landing position");s.mascot=true;s.items.wings="scene";s.eagleFellAt=now;return success();
    case "skeleton": {
      const item=held();if(!["goat","blanket","wings"].includes(item)||s.pieces.includes(item))return fail("Incorrect skeleton object");
      consume(item,"installed");s.pieces.push(item);return success(s.pieces.length+"/3");
    }
    case "safe":
      if(s.safe==="locked"){
        if(held()!=="safeKey")return fail("Safe Key required");
        consume("safeKey","installed");s.safe="unlocked";return success();
      }
      if(s.safe==="unlocked"||s.safe==="closed"){
        s.safe="open";if(s.items.masterKey==="safe")s.items.masterKey="scene";return success();
      }
      s.safe="closed";return success();
    case "exit-padlock":
      if(!s.shutters||held()!=="masterKey")return fail("Master Key required");
      consume("masterKey","installed");s.exitUnlocked=true;s.exitPosition=pos(positions[player]);s.escapedPlayers[player]=true;for(const id of action.exitPlayers||[]){const a=pos(positions[id]),b=s.exitPosition;if(a&&b&&Math.abs(a[1]-b[1])<.8&&Math.hypot(a[0]-b[0],a[2]-b[2])<2.2)s.escapedPlayers[id]=true;}return success();
    case "exit-walk": {const a=pos(positions[player]),b=pos(s.exitPosition);if(!s.exitUnlocked||!a||!b||Math.abs(a[1]-b[1])>1||Math.hypot(a[0]-b[0],a[2]-b[2])>3)return fail("Approach the open entrance");dropFor(player);s.escapedPlayers[player]=true;return success();}
    case "next-day":
      if(!host)return fail("Host required");
      return nextDay();
    default:return fail("Unknown interaction");
  }
}

export function assignSpawns(candidates,random=Math.random){
  const entries=Object.entries(candidates).map(([item,places])=>[item,[...new Set(places)]]).sort((a,b)=>a[1].length-b[1].length);
  for(const [,places] of entries)for(let i=places.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[places[i],places[j]]=[places[j],places[i]];}
  const used=new Set(), result={};
  function visit(i){if(i===entries.length)return true;const [item,places]=entries[i];for(const place of places){if(used.has(place))continue;used.add(place);result[item]=place;if(visit(i+1))return true;used.delete(place);delete result[item];}return false;}
  if(!visit(0))throw new Error("No valid unique spawn assignment");
  return result;
}

// Build 17 clean release
