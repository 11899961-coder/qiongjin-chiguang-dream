import {createServer} from "node:http";
import {randomBytes, randomInt} from "node:crypto";

const rooms = new Map();
const courseDistance=5000;
const idleLimit = 45_000;
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.lastSeen > idleLimit) rooms.delete(code);
  }
}, 15_000);
sweep.unref();

async function readBody(request) {
  let chunks = "";
  for await (const chunk of request) {
    chunks += chunk;
    if (chunks.length > 4096) throw new Error("请求过大");
  }
  return JSON.parse(chunks);
}

function player() {
  return {token:randomBytes(24).toString("hex"), seen:Date.now(), car:null};
}

function snapshot(room, slot) {
  const other = room.players[1-slot];
  const now = Date.now();
  return {
    slot, code:room.code, distance:courseDistance, now, startAt:room.startAt, winner:room.winner,
    joined:Boolean(other), disconnected:Boolean(other && now-other.seen>15_000),
    opponent:other?.car ?? null
  };
}

const server=createServer(async (request,response)=>{
  const send=(status,value)=>{
    response.writeHead(status,{
      "Content-Type":"application/json; charset=utf-8",
      "Access-Control-Allow-Origin":"*",
      "Access-Control-Allow-Methods":"GET,POST,OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type",
      "Cache-Control":"no-store"
    });
    response.end(status===204 ? undefined : JSON.stringify(value));
  };
  if(request.method==="OPTIONS") return send(204,{});
  if(request.method==="GET" && request.url==="/health") return send(200,{ready:true,protocol:2,distance:courseDistance});
  if(request.method!=="POST") return send(404,{error:"找不到服务接口"});
  try {
    const body=await readBody(request);
    const now=Date.now();
    if((request.url==="/create" || request.url==="/join") && body.distance!==courseDistance) {
      return send(409,{error:"请使用新版 5 公里双人对决客户端"});
    }
    if(request.url==="/create") {
      if(rooms.size>=300) return send(503,{error:"房间已满，请稍后再试"});
      let code;
      do { code=String(randomInt(100000,1000000)); } while(rooms.has(code));
      const host=player();
      const room={code,players:[host],startAt:null,winner:null,lastSeen:now};
      rooms.set(code,room);
      return send(200,{...snapshot(room,0),token:host.token});
    }
    const room=rooms.get(String(body.code));
    if(!room) return send(404,{error:"找不到房间，或房间已过期"});
    if(request.url==="/join") {
      if(room.players.length!==1) return send(409,{error:"房间已有两位玩家"});
      if(now-room.players[0].seen>15_000) return send(409,{error:"房主已离线"});
      const guest=player();
      room.players.push(guest);
      room.startAt=now+6500;
      room.lastSeen=now;
      return send(200,{...snapshot(room,1),token:guest.token});
    }
    const slot=room.players.findIndex(member=>member.token===body.token);
    if(slot<0) return send(403,{error:"房间身份已失效"});
    if(request.url==="/leave") {
      if(room.winner===null) rooms.delete(room.code);
      return send(200,{});
    }
    if(request.url!=="/sync") return send(404,{error:"找不到服务接口"});
    room.players[slot].seen=room.lastSeen=now;
    const {car}=body;
    if(room.startAt && now>=room.startAt && car &&
      [car.s,car.lane].every(Number.isFinite) && car.s>=0 && car.s<=courseDistance && Math.abs(car.lane)<=20) {
      room.players[slot].car={s:car.s,lane:car.lane};
      if(car.s>=courseDistance && room.winner===null) room.winner=slot;
    }
    send(200,snapshot(room,slot));
  } catch {
    send(400,{error:"无法读取请求"});
  }
});

server.listen(Number(process.env.PORT || 8080),"0.0.0.0",()=>{
  console.log("双人对决房间服务已启动");
});
