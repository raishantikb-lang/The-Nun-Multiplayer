import {initialPuzzle, applyPuzzle} from "./game/puzzle-state.mjs";
import {chooseMarkers} from "./game/original-spawns.mjs";
const MAX_ROOMS=10, EMPTY_ROOM_GRACE_MS=60000;
const quotaPattern=/\b1027\b|daily[^\n]{0,100}(?:limit|quota)[^\n]{0,100}(?:exceed|reach|exhaust)|(?:exceed|reach|exhaust)[^\n]{0,100}(?:daily|free tier|free plan)[^\n]{0,100}(?:limit|quota)|free (?:tier|plan)[^\n]{0,100}(?:limit|quota)[^\n]{0,100}(?:exceed|reach|exhaust)/i;
const quotaResponse=()=>Response.json({code:"DAILY_QUOTA",error:"Server Limit Reached. Please try again after 5:30 AM IST."},{status:503,headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"no-store"}});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if(url.pathname==="/api/version")return Response.json({protocol:3,build:"ritual-42",revision:16},{headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"no-store"}});
    if(url.pathname.startsWith("/api/")&&request.method==="OPTIONS")return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type"}});
    if (url.pathname.startsWith("/api/") || url.pathname === "/ws") {
      const id = env.LOBBY.idFromName("global-lobby");
      let response;
      try{response=await env.LOBBY.get(id).fetch(request);}catch(error){if(quotaPattern.test(String(error?.message||error)))return quotaResponse();return Response.json({code:"SERVER_UNAVAILABLE",error:"Server temporarily unavailable."},{status:503,headers:{"Access-Control-Allow-Origin":"*","Cache-Control":"no-store"}});}
      if(response.status>=400&&quotaPattern.test(await response.clone().text()))return quotaResponse();
      if(url.pathname==="/ws")return response;
      const headers=new Headers(response.headers);headers.set("Access-Control-Allow-Origin","*");return new Response(response.body,{status:response.status,headers});
    }
    return env.ASSETS.fetch(request);
  }
};

export class Lobby {
  constructor(state) {
    this.state = state;
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/api/rooms" && request.method === "GET") {
      const rows = await this.state.storage.list({ prefix: "room:" });
      const rooms = [];
      for (const [key, room] of rows) {
        if (room.private) continue;
        const id = key.slice(5);
        const count = this.players(id).length;
        if (count === 1 && !room.started) rooms.push({ id, name: room.name, players: count, maxPlayers: 2, difficulty:room.difficulty,nunSlot:room.nunSlot||0 });
      }
      return Response.json({ rooms });
    }
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      const result=await this.state.storage.transaction(async tx=>{
        const now=Date.now(),rows=await tx.list({prefix:"room:"});
        let occupied=0;
        for(const [key,room] of rows){
          const id=key.slice(5);
          if(this.players(id).length||now-(room.emptySince??room.created??0)<EMPTY_ROOM_GRACE_MS){occupied++;continue;}
          const keys=[key,"puzzle:"+id];
          if(room.code&&(await tx.get("code:"+room.code))===id)keys.push("code:"+room.code);
          const tokens=await tx.list({prefix:"resume:"+id+":"});
          for(const token of tokens.keys())keys.push(token);
          for(let n=0;n<keys.length;n+=128)await tx.delete(keys.slice(n,n+128));
        }
        if(occupied>=MAX_ROOMS)return {status:409,body:{code:"ROOM_CAPACITY",error:"The server is currently full. Please try again later."}};
        let roomId;
        do{roomId=crypto.randomUUID().slice(0,8);}while(await tx.get("room:"+roomId));
        const isPrivate=body.private===true;
        let code=null;
        if(isPrivate){
          const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
          for(let attempt=0;attempt<20;attempt++){
            let candidate="";
            for(const b of crypto.getRandomValues(new Uint8Array(6)))candidate+=chars[b%chars.length];
            if(!(await tx.get("code:"+candidate))){code=candidate;break;}
          }
          if(!code)return {status:503,body:{error:"Could not create a unique room code. Try again."}};
        }
        const difficulty=["easy","normal","hard","extreme","ghost"].includes(body.difficulty)?body.difficulty:"normal";
        const nunSlot=body.nunSlot===1||body.nunSlot===2?body.nunSlot:0;const room={name:String(body.name||"School Room").slice(0,24),private:isPrivate,code,difficulty,bot:!nunSlot&&body.bot===true,nunSlot,started:false,created:now,emptySince:now};
        await tx.put("room:"+roomId,room);
        if(code)await tx.put("code:"+code,roomId);
        return {status:200,body:{roomId,code,name:room.name}};
      });
      return Response.json(result.body,{status:result.status});
    }
    if (url.pathname === "/api/join" && request.method === "POST") {
      const body = await request.json().catch(() => ({}));
      let roomId = String(body.roomId || "");
      if (body.code) roomId = await this.state.storage.get("code:" + String(body.code).toUpperCase()) || "";
      const room = roomId ? await this.state.storage.get("room:" + roomId) : null;
      if (!room) return Response.json({ error: "Room not found." }, { status: 404 });
      const count = this.players(roomId).length;
      if(!count&&Date.now()-(room.emptySince??room.created??0)>=EMPTY_ROOM_GRACE_MS)return Response.json({error:"Room expired."},{status:404});
      if (room.started) return Response.json({error:"Game already started."},{status:409});
      if (count >= 2) return Response.json({ error: "This room is full (2 players maximum)." }, { status: 409 });
      return Response.json({ roomId, name: room.name });
    }
    if (url.pathname === "/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket required", { status: 426 });
      const roomId = url.searchParams.get("room") || "";
      const room = await this.state.storage.get("room:" + roomId);
      if (!room) return new Response("Room not found", { status: 404 });
      const sockets = this.state.getWebSockets(roomId).filter(s=>s.readyState===1);
      const resume=url.searchParams.get("resume")||"";
      const saved=resume?await this.state.storage.get("resume:"+roomId+":"+resume):null;
      if(!sockets.length&&Date.now()-(room.emptySince??room.created??0)>=EMPTY_ROOM_GRACE_MS)return new Response("Room expired",{status:404});
      if(room.started&&!saved)return new Response("Game already started",{status:409});
      if (sockets.length >= 2) return new Response("Room full", { status: 409 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      const playerId = saved?.playerId||crypto.randomUUID().slice(0, 8);
      const occupiedSlots=new Set(sockets.map(s=>s.deserializeAttachment()?.slot).filter(Boolean));
      const slot=saved?.slot||(occupiedSlots.has(1)?2:1);
      if(room.nunSlot&&(occupiedSlots.has(slot)||sockets.some(s=>s.deserializeAttachment()?.playerId===playerId)))return new Response("Player already connected",{status:409});
      const token=resume&&saved?resume:crypto.randomUUID();
      await this.state.storage.put("resume:"+roomId+":"+token,{playerId,slot});
      const isHost = room.nunSlot?slot===1:sockets.length===0;
      server.serializeAttachment({ roomId, playerId, isHost, slot, token, x: sockets.length ? 11 : 3, y: sockets.length ? 10 : 3 });
      this.state.acceptWebSocket(server, [roomId]);
      const current = this.players(roomId);
      server.send(JSON.stringify({ type: "welcome", playerId, token, isHost, slot, nunSlot:room.nunSlot||0, started: !!room.started, difficulty: room.difficulty || "normal", bot:!!room.bot, players: current.filter(p => p.playerId !== playerId) }));
      this.broadcast(roomId, { type: "presence", players: this.players(roomId), hostId: this.hostId(roomId), difficulty: room.difficulty || "normal", bot:!!room.bot,nunSlot:room.nunSlot||0 });
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response("The Nun Multiplayer server is running.", { status: 200 });
  }

  players(roomId) {
    return this.state.getWebSockets(roomId).filter(ws=>ws.readyState===1).map(ws => ws.deserializeAttachment()).filter(Boolean);
  }

  hostId(roomId) {
    const players=this.players(roomId);const first=players.find(p=>p.isHost);
    return first ? first.playerId : null;
  }

  broadcast(roomId, data, except = null) {
    const message = JSON.stringify(data);
    for (const ws of this.state.getWebSockets(roomId)) {
      if (ws !== except) {
        try { ws.send(message); } catch {}
      }
    }
  }

  async puzzleState(roomId) {
    return this.state.storage.transaction(async tx=>{
      const key="puzzle:"+roomId;
      let puzzle=await tx.get(key);
      if(!puzzle){puzzle=initialPuzzle();puzzle.spawns=chooseMarkers();await tx.put(key,puzzle);}
      return puzzle;
    });
  }

  async webSocketMessage(ws, message) {
    const info = ws.deserializeAttachment();
    if (!info) return;
    let data;
    try { data = JSON.parse(message); } catch { return; }
    if(data.type==="ping"){try{ws.send(JSON.stringify({type:"pong"}));}catch{}const room=await this.state.storage.get("room:"+info.roomId);if(room?.started){const expired=await this.state.storage.transaction(async tx=>{const key="puzzle:"+info.roomId,p=await tx.get(key);if(!p||p.escaped||p.gameOver||!Object.values(p.downed||{}).some(t=>t<=Date.now()))return null;const positions=Object.fromEntries(this.players(info.roomId).filter(a=>a.position).map(a=>[a.playerId,[a.position.x,a.position.y,a.position.z]]));const result=applyPuzzle(p,info.playerId,{type:"revive-tick",positions},false,Date.now());if(result.ok){await tx.put(key,p);return p;}return null;});if(expired)this.broadcast(info.roomId,{type:"puzzle-state",state:expired,serverTime:Date.now()});}return;}
    if(data.type==="bot-pose"||data.type==="bot-command"){const room=await this.state.storage.get("room:"+info.roomId);if(!room?.bot||!room.started)return;if(data.type==="bot-command"){if(typeof data.task==="string"&&["follow","escape","avoid","cable","code","crowbar","goat","blanket","scissors","wings","safeKey","masterKey"].includes(data.task))this.broadcast(info.roomId,{type:"bot-command",task:data.task,requester:info.playerId},ws);return;}if(this.hostId(info.roomId)!==info.playerId||!Array.isArray(data.p)||data.p.length!==3||!data.p.every(v=>Number.isFinite(v)&&Math.abs(v)<500)||!Number.isFinite(data.yaw))return;info.botPosition=data.p;ws.serializeAttachment(info);this.broadcast(info.roomId,{type:"bot-pose",p:data.p,yaw:data.yaw,animation:["idle","walk","crouch","downed"].includes(data.animation)?data.animation:"idle",moving:!!data.moving},ws);return;}
    if(data.type==="hammer-flight"||data.type==="hammer-clear"){
      if(this.hostId(info.roomId)!==info.playerId)return;
      const room=await this.state.storage.get("room:"+info.roomId);
      if(!room?.started||room.nunSlot||!["hard","extreme"].includes(room.difficulty)||!Number.isInteger(data.seq)||data.seq<1||!Number.isInteger(data.day)||data.day<1||data.day>5)return;
      if(data.type==="hammer-clear"){this.broadcast(info.roomId,{type:"hammer-clear",seq:data.seq,day:data.day},ws);return;}
      const point=p=>Array.isArray(p)&&p.length===3&&p.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<500);
      if(!point(data.from)||!point(data.to)||!Number.isFinite(data.duration)||data.duration<.1||data.duration>2)return;
      this.broadcast(info.roomId,{type:"hammer-flight",seq:data.seq,day:data.day,from:data.from,to:data.to,duration:data.duration},ws);return;
    }
    if(data.type==="nun-pose"){
      const room=await this.state.storage.get("room:"+info.roomId);
      if(!room?.started||(room.nunSlot?info.slot!==room.nunSlot:this.hostId(info.roomId)!==info.playerId))return;
      const p=data.p;
      if(!Array.isArray(p)||p.length!==3||!p.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<500)||!Number.isFinite(data.yaw)||!["walking","idle","chasing","searching","inspecting","praying","starting-pray","attacking"].includes(data.mode))return;
      this.broadcast(info.roomId,{type:"nun-pose",day:Number.isInteger(data.day)?Math.max(1,Math.min(5,data.day)):null,p,yaw:data.yaw,mode:data.mode,navStill:!!data.navStill,chaseTarget:typeof data.chaseTarget==="string"&&(this.players(info.roomId).some(p=>p.playerId===data.chaseTarget)||data.chaseTarget==="bot-friend")?data.chaseTarget:null,crawl:!!data.crawl,investigateFast:!!data.investigateFast,idleClip:['idle1','idle2','idle3','idle_pray','start_pray'].includes(data.idleClip)?data.idleClip:'idle1',headLook:Math.max(-1.05,Math.min(1.05,Number(data.headLook)||0)),headPitch:Math.max(-.95,Math.min(.72,Number(data.headPitch)||0)),attackTarget:typeof data.attackTarget==="string"?data.attackTarget.slice(0,32):null,vocal:['hum','hum2','hum3','noiseVoice','speech1','speech2','speech3','speech4'].includes(data.vocal)?data.vocal:null,vocalSeq:Math.max(0,Number(data.vocalSeq)||0),vocalRemaining:Math.max(0,Math.min(30,Number(data.vocalRemaining)||0)),prayerRemaining:Math.max(0,Math.min(40,Number(data.prayerRemaining)||0)),prayerElapsed:Math.max(0,Math.min(40,Number(data.prayerElapsed)||0)),inspectRemaining:Math.max(0,Math.min(10,Number(data.inspectRemaining)||0)),attackDuration:Math.max(0,Math.min(10,Number(data.attackDuration)||0))},ws);return;
    }
    if(data.type==="puzzle-sync" || data.type==="puzzle-action") {
      const room=await this.state.storage.get("room:"+info.roomId);
      if(!room?.started){ws.send(JSON.stringify({type:"puzzle-result",ok:false,message:"Game not started"}));return;}
      if(data.type==="puzzle-sync"){
        ws.send(JSON.stringify({type:"puzzle-state",state:await this.puzzleState(info.roomId),serverTime:Date.now()}));return;
      }
      if(data.action?.type==="disconnect"){return;}
      const result=await this.state.storage.transaction(async tx=>{
        const key="puzzle:"+info.roomId;
        let puzzle=await tx.get(key);
        if(!puzzle){puzzle=initialPuzzle();puzzle.spawns=chooseMarkers();await tx.put(key,puzzle);}
        const players=this.players(info.roomId),positions=Object.fromEntries(players.filter(a=>a.position).map(a=>[a.playerId,[a.position.x,a.position.y,a.position.z]]));const isHost=this.hostId(info.roomId)===info.playerId,botActor=room.bot&&isHost&&data.bot===true;const bp=players.find(p=>p.isHost)?.botPosition;if(room.bot&&bp)positions["bot-friend"]=bp;const action={...data.action};if(["exit-padlock","exit-walk"].includes(action.type)){action.positions=positions;action.exitPlayers=players.filter(p=>!room.nunSlot||p.slot!==room.nunSlot).map(p=>p.playerId);if(room.bot&&bp)action.exitPlayers.push("bot-friend");}if(room.nunSlot){const isNun=info.slot===room.nunSlot;if(action.type==="nun-tag"){const target=players.find(p=>p.slot!==room.nunSlot),a=positions[info.playerId],b=positions[target?.playerId];if(!isNun||!a||!b||target?.animation?.startsWith("hide:")||Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>2||puzzle.nunState==="praying"||action.expectedDay!==puzzle.day)return {ok:false,message:"Tag unavailable",state:puzzle};action.type="next-day";action.positions=positions;}else if(action.type==="floor-fail"&&!isNun){action.type="next-day";action.positions=positions;}else if(isNun&&!["door","nun-state"].includes(action.type)||!isNun&&["next-day","nun-state","down-player","revive","revive-tick"].includes(action.type))return {ok:false,message:"Action unavailable for this role",state:puzzle};}if(["down-player","revive","revive-tick","next-day","floor-fail"].includes(action.type)){action.players=players.map(a=>a.playerId);if(room.bot&&bp)action.players.push("bot-friend");action.positions=positions;}const outcome=applyPuzzle(puzzle,botActor?"bot-friend":info.playerId,action,room.nunSlot?(info.slot===room.nunSlot||action.type==="next-day"):isHost&&!botActor,Date.now());
        if(outcome.ok)await tx.put(key,puzzle);
        return outcome;
      });
      ws.send(JSON.stringify({type:"puzzle-result",ok:result.ok,message:result.message,state:result.state,serverTime:Date.now()}));
      if(result.ok){this.broadcast(info.roomId,{type:"puzzle-state",state:result.state,serverTime:Date.now()},ws);
        if(!room.nunSlot&&result.state.exitUnlocked){const sockets=this.state.getWebSockets(info.roomId).filter(x=>x.readyState===1),current=sockets.find(x=>x.deserializeAttachment()?.isHost),active=sockets.find(x=>!result.state.escapedPlayers?.[x.deserializeAttachment()?.playerId]);if(current&&active&&current!==active&&result.state.escapedPlayers?.[current.deserializeAttachment()?.playerId]){const old=current.deserializeAttachment(),next=active.deserializeAttachment();old.isHost=false;next.isHost=true;current.serializeAttachment(old);active.serializeAttachment(next);this.broadcast(info.roomId,{type:"presence",players:this.players(info.roomId),hostId:next.playerId,difficulty:room.difficulty,bot:!!room.bot,nunSlot:0});}}
      }
      return;
    }
    if(data.type==="room-settings"){const room=await this.state.storage.get("room:"+info.roomId);if(room&&!room.started&&this.hostId(info.roomId)===info.playerId&&["ghost","easy","normal","hard","extreme"].includes(data.difficulty)){room.difficulty=data.difficulty;await this.state.storage.put("room:"+info.roomId,room);this.broadcast(info.roomId,{type:"presence",players:this.players(info.roomId),hostId:info.playerId,difficulty:room.difficulty,bot:!!room.bot,nunSlot:room.nunSlot||0});}return;}
    if (data.type === "start") {
      if (this.hostId(info.roomId) === info.playerId && this.players(info.roomId).length>=2) {
        const room=await this.state.storage.get("room:"+info.roomId);
        if(room&&!room.started&&this.players(info.roomId).length>=2){
          room.started=true;await this.state.storage.put("room:"+info.roomId,room);
          this.broadcast(info.roomId,{type:"game-started",automatic:false});
        }
      }
    } else if (data.type === "state") {
      // Keep legacy 2D coordinates working while also relaying 3D character transforms.
      const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback;
      info.x = Math.max(0, Math.min(19, finite(data.x, info.x || 0)));
      info.y = Math.max(0, Math.min(13, finite(data.y, info.y || 0)));
      const position = data.position && typeof data.position === "object" ? {
        x: finite(data.position.x), y: finite(data.position.y), z: finite(data.position.z)
      } : null;
      const rotation = data.rotation && typeof data.rotation === "object" ? {
        x: finite(data.rotation.x), y: finite(data.rotation.y), z: finite(data.rotation.z)
      } : null;
      const animation = typeof data.animation === "string" ? data.animation.slice(0, 32) : null;
      const movement = typeof data.movement === "string" ? data.movement.slice(0, 24) : null;
      if (position) info.position = position;
      if (rotation) info.rotation = rotation;
      if (animation) info.animation = animation;
      if (movement) info.movement = movement;
      if (Number.isFinite(Number(data.facing))) info.facing = finite(data.facing);
      ws.serializeAttachment(info);
      this.broadcast(info.roomId, {
        type: "peer-state", playerId: info.playerId,
        x: info.x, y: info.y, facing: info.facing || 0,
        position: info.position || null, rotation: info.rotation || null,
        animation: info.animation || null, movement: info.movement || null
      }, ws);
    } else if (data.type === "event" && ["key-picked", "escaped", "caught"].includes(data.event)) {
      this.broadcast(info.roomId, { type: "event", event: data.event, playerId: info.playerId }, ws);
    }
  }

  async webSocketClose(ws) {
    const info = ws.deserializeAttachment();
    if (info) {
      const updated=await this.state.storage.transaction(async tx=>{
        const key="puzzle:"+info.roomId;const puzzle=await tx.get(key);
        if(!puzzle)return null;
        const p=info.position;const result=applyPuzzle(puzzle,info.playerId,{type:"disconnect",position:p?[p.x,p.y+.15,p.z]:null},false,Date.now());
        if(result.ok){await tx.put(key,puzzle);return puzzle;}return null;
      });
      if(updated)this.broadcast(info.roomId,{type:"puzzle-state",state:updated},ws);
      const sockets = this.state.getWebSockets(info.roomId).filter(s=>s!==ws&&s.readyState===1);
      const closingRoom=await this.state.storage.get("room:"+info.roomId);
      if (sockets.length && info.isHost&&!closingRoom?.nunSlot) {
        const next = sockets[0].deserializeAttachment();
        if (next) {
          next.isHost = true;
          sockets[0].serializeAttachment(next);
        }
      }
      if(!sockets.length)await this.state.storage.transaction(async tx=>{
        const key="room:"+info.roomId,room=await tx.get(key);
        if(room&&!this.state.getWebSockets(info.roomId).some(s=>s!==ws&&s.readyState===1)){room.emptySince=Date.now();await tx.put(key,room);}
      });
      this.state.storage.get("room:" + info.roomId).then(room => this.broadcast(info.roomId, { type: "presence", players: this.players(info.roomId), hostId: this.hostId(info.roomId), difficulty: room?.difficulty || "normal", bot:!!room?.bot,nunSlot:room?.nunSlot||0 }));
    }
  }

  webSocketError(ws) {
    return this.webSocketClose(ws);
  }
}

// Deployment retry: Build 38 (no runtime changes).

// Build 38 clean release

// Build 38 deployment retry: expanded support contact and refreshed client assets.

// Retry production deployment for revision 7.

// Retry production build for neck fix, revision 8.

// Retry school navigation production build.

// Retry production deployment for revision 14 capture audio fix.
