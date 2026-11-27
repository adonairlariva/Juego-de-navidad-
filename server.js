// Servidor simple de salas compartidas. Requiere Node.js y el paquete ws.
const http=require("http"),WebSocket=require("ws"),fs=require("fs"),path=require("path");
const server=http.createServer((req,res)=>{res.writeHead(200,{"Content-Type":"text/plain"});res.end("Servidor Juego de Navidad funcionando. Abre el cliente en el navegador.")});
const wss=new WebSocket.Server({server});
const rooms=new Map();const sizes={sofa:[3,2],table:[2,2],chair:[1,1],bed:[3,2],tree:[2,2],plant:[1,1],lights:[3,1]};
function box(o,rotation=0){const s=sizes[o.objectId]||[1,1];const w=(rotation%2?s[1]:s[0])*32,h=(rotation%2?s[0]:s[1])*32;return{x:o.x-w/2,y:o.y-h/2,w,h}}
function validPlacement(r,obj,exclude=null){const a=box(obj,obj.rotation||0);
 if(a.x<258||a.y<201||a.x+a.w>702||a.y+a.h>419)return false;
 return !r.objects.some(o=>o.instanceId!==exclude&&(()=>{const b=box(o,o.rotation||0);return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y})());
}
const dataDir=path.join(__dirname,"data","rooms");fs.mkdirSync(dataDir,{recursive:true});
function code(){let c;do{c=Math.random().toString(36).slice(2,8).toUpperCase()}while(rooms.has(c));return c}
function loadRoom(c){try{return JSON.parse(fs.readFileSync(path.join(dataDir,c+".json"),"utf8"))}catch{return null}}
function saveRoom(r){fs.writeFileSync(path.join(dataDir,r.code+".json"),JSON.stringify({code:r.code,name:r.name,objects:r.objects},null,2))}
function send(ws,m){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(m))}
function broadcast(r,m,exclude){for(const p of r.players.values())if(p.ws!==exclude)send(p.ws,m)}
function snapshot(r){return{type:"room_joined",code:r.code,roomName:r.name,player:r.self,players:Object.fromEntries([...r.players].map(([id,p])=>[id,p.data])),objects:r.objects}}
wss.on("connection",ws=>{ws.on("message",raw=>{let m;try{m=JSON.parse(raw)}catch{return}
 if(m.type==="create_room"||m.type==="join_room"){
  let r,roomCode;
  if(m.type==="create_room"){roomCode=code();r={code:roomCode,name:"Casa de "+(m.name||"Jugador"),players:new Map(),objects:[]};rooms.set(roomCode,r)}
  else {roomCode=(m.code||"").toUpperCase();r=rooms.get(roomCode)||loadRoom(roomCode);if(r&&!rooms.has(roomCode)){r.players=new Map();rooms.set(roomCode,r)}if(!r){send(ws,{type:"error",message:"No se encontró esa sala. Revisa el código."});return}}
  if(r.players.size>=2){send(ws,{type:"error",message:"Esta sala ya está llena (máximo 2 en el prototipo)."});return}
  const id="p_"+Math.random().toString(36).slice(2,10),data={id,name:(m.name||"Jugador").slice(0,18),x:480+(r.players.size?60:-60),y:320,color:r.players.size? "#457ca8":"#bd4e46"};
  const p={ws,data};r.players.set(id,p);ws.room=r;ws.playerId=id;r.self=data;
  send(ws,snapshot(r));broadcast(r,{type:"player_update",player:data},ws);
  return;
 }
 const r=ws.room;if(!r)return;
 if(m.type==="move"){const p=r.players.get(ws.playerId);if(!p)return;p.data.x=Math.max(16,Math.min(944,Number(m.x)||p.data.x));p.data.y=Math.max(75,Math.min(584,Number(m.y)||p.data.y));broadcast(r,{type:"player_move",player:p.data},ws)}
 if(m.type==="object_place"){const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y))return;const obj={instanceId:"obj_"+Math.random().toString(36).slice(2,10),objectId:m.objectId,x,y,rotation:Number(m.rotation)||0,owner:ws.playerId};if(!validPlacement(r,obj)){send(ws,{type:"error",message:"Colocación inválida: fuera del área o superpuesta"});return}r.objects.push(obj);saveRoom(r);broadcast(r,{type:"world_update",objects:r.objects})}
 if(m.type==="object_move"){const o=r.objects.find(v=>v.instanceId===m.instanceId);if(!o)return;const candidate={...o,x:Number(m.x),y:Number(m.y),rotation:Number(m.rotation)||0};if(!Number.isFinite(candidate.x)||!Number.isFinite(candidate.y)||!validPlacement(r,candidate,o.instanceId)){send(ws,{type:"error",message:"No se puede mover ahí: fuera del área o superpuesto"});return}Object.assign(o,candidate);saveRoom(r);broadcast(r,{type:"world_update",objects:r.objects})}
 if(m.type==="object_remove"){r.objects=r.objects.filter(o=>o.instanceId!==m.instanceId);saveRoom(r);broadcast(r,{type:"world_update",objects:r.objects})}
 if(m.type==="leave"){ws.close()}
 });
 ws.on("close",()=>{const r=ws.room;if(!r)return;r.players.delete(ws.playerId);broadcast(r,{type:"player_left",id:ws.playerId});if(r.players.size===0){saveRoom(r);rooms.delete(r.code)}});
});
server.listen(8080,()=>console.log("Juego de Navidad WS listo en ws://localhost:8080"));
