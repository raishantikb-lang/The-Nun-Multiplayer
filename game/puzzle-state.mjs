// Original-rule adaptation. Geometry, exact scene spawn slots and AI integration are separate.
// Nail count is provisional until serialized scene data is recovered.
export function initialPuzzle() {
  return {revision:0,power:false,shutters:false,locker:false,nails:[],trapdoor:false,mascot:false,pieces:[],nunState:"roaming",prayerUntil:0,safeKeyTaken:false,safe:"locked",escaped:false,held:{},items:{cable:"scene",code:"scene",crowbar:"scene",goat:"scene",blanket:"scene",scissors:"locker",wings:"mascot",safeKey:"waist",masterKey:"safe"},day:1,gameOver:false};
}

export function applyPuzzle(s, player, action, host, now) {
  const fail=message=>({ok:false,message,state:s});
  const success=(message="")=>{s.revision++;return {ok:true,message,state:s};};
  if(!action || typeof action.type!=="string")return fail("Invalid interaction");
  if(s.escaped||s.gameOver)return fail("Game finished");
  const held=()=>s.held[player]||null;
  const consume=(item,where)=>{delete s.held[player];s.items[item]=where;};
  switch(action.type){
    case "nun-state": {
      if(!host || !["roaming","walking","idle","chasing","praying","opening-door","closing-door","searching"].includes(action.state))return fail("Invalid Nun state");
      if(action.state==="praying"&&(s.pieces.length!==3||!s.power))return fail("Skeleton or power incomplete");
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
      if(!["scene","dropped","waist"].includes(s.items[item]))return fail("Object unavailable");
      if(item==="safeKey"&&s.items[item]==="waist")s.safeKeyTaken=true;
      s.items[item]="held";s.held[player]=item;return success();
    }
    case "drop": {
      const item=held();if(!item)return fail("No object held");
      consume(item,"dropped");return success();
    }
    case "disconnect": {
      if(!held())return fail("");
      consume(held(),"dropped");return success();
    }
    case "electrical-box":
      if(s.power)return fail("Electricity already restored");
      if(held()!=="cable")return fail("With this object doesn't work!");
      consume("cable","installed");s.power=true;return success("You Have Restored the Electrical Current");
    case "shutter-button":
      if(!s.power)return fail("The Current Doesn't Reach");
      if(s.shutters)return fail("");
      s.shutters=true;return success();
    case "locker":
      if(s.locker)return fail("");
      if(held()!=="code")return fail("Locker Code required");
      s.locker=true;s.items.scissors="scene";return success();
    case "remove-nail":
      if(held()!=="crowbar")return fail("Crowbar required");
      if(!Number.isInteger(action.nail)||action.nail<0||action.nail>=4||s.nails.includes(action.nail))return fail("Invalid nail");
      s.nails.push(action.nail);if(s.nails.length===4)s.trapdoor=true;return success();
    case "cut-rope":
      if(held()!=="scissors")return fail("Scissors required");
      if(!s.shutters||s.mascot)return fail("Object unavailable");
      s.mascot=true;s.items.wings="scene";return success();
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
      consume("masterKey","installed");s.escaped=true;return success();
    case "next-day":
      if(!host)return fail("Host required");
      for(const id of Object.keys(s.held)){s.items[s.held[id]]="dropped";delete s.held[id];}
      s.nunState="roaming";s.prayerUntil=0;
      if(s.day===5)s.gameOver=true;else s.day++;
      return success();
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
