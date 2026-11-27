// Server WebSocket para el prototipo 0.3. Salas en memoria (MVP).
const WebSocket = require("ws");
const FOOTPRINTS = { sofa:[3,2], table:[2,2], chair:[1,1], bed:[3,2], tree:[2,2], plant:[1,1], lights:[3,1] };
const GRID=32, BOUNDS={left:258,top:201,right:702,bottom:419};
function footprint(obj){const s=FOOTPRINTS[obj.objectId]||[1,1];const rot=(Number(obj.rotation)||0)%2;return {w:(rot?s[1]:s[0])*GRID,h:(rot?s[0]:s[1])*GRID};}
function valid(room,candidate,excludeId=null){const f=footprint(candidate),x=candidate.x-f.w/2,y=candidate.y-f.h/2;
 if(x<BOUNDS.left||y<BOUNDS.top||x+f.w>BOUNDS.right||y+f.h>BOUNDS.bottom)return false;
 return !room.objects.some(o=>{if(o.instanceId===excludeId)return false;const g=footprint(o),ox=o.x-g.w/2,oy=o.y-g.h/2;return x<ox+g.w&&x+f.w>ox&&y<oy+g.h&&y+f.h>oy;});
}
function attachRoomServer(server){
 const wss=new WebSocket.Server({server,path:"/api/ws"});const rooms=new Map();
 function code(){let c;do{c=Math.random().toString(36).slice(2,8).toUpperCase()}while(rooms.has(c));return c}
 function send(ws,m){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(m))}
 function broadcast(r,m,exclude){for(const p of r.players.values())if(p.ws!==exclude)send(p.ws,m)}
 function snapshot(r,self){return{type:"room_joined",code:r.code,roomName:r.name,player:self,players:Object.fromEntries([...r.players].map(([id,p])=>[id,p.data])),objects:r.objects}}
 wss.on("connection",ws=>{
  ws.on("message",raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return}
   if(m.type==="create_room"||m.type==="join_room"){
    let r,c;
    if(m.type==="create_room"){c=code();r={code:c,name:"Casa de "+(m.name||"Jugador"),players:new Map(),objects:[]};rooms.set(c,r)}
    else {c=(m.code||"").trim().toUpperCase();r=rooms.get(c);if(!r){send(ws,{type:"error",message:"No se encontró esa sala. Revisa el código."});return}}
    if(r.players.size>=2){send(ws,{type:"error",message:"Esta sala ya está llena (máximo 2 jugadores)."});return}
    const id="p_"+Math.random().toString(36).slice(2,10),data={id,name:(m.name||"Jugador").slice(0,18),x:480+(r.players.size?60:-60),y:320,color:r.players.size?"#457ca8":"#bd4e46"};
    r.players.set(id,{ws,data});ws.room=r;ws.playerId=id;send(ws,snapshot(r,data));broadcast(r,{type:"player_update",player:data},ws);return;
   }
   const r=ws.room;if(!r)return;
   if(m.type==="move"){const p=r.players.get(ws.playerId);if(!p)return;p.data.x=Math.max(16,Math.min(944,Number(m.x)||p.data.x));p.data.y=Math.max(75,Math.min(584,Number(m.y)||p.data.y));broadcast(r,{type:"player_move",player:p.data},ws)}
   if(m.type==="object_place"){const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y)||!FOOTPRINTS[m.objectId]){send(ws,{type:"error",message:"Objeto o posición no válida."});return}const obj={instanceId:"obj_"+Math.random().toString(36).slice(2,10),objectId:m.objectId,x,y,rotation:Number(m.rotation)||0,owner:ws.playerId};if(!valid(r,obj)){send(ws,{type:"error",message:"No puedes colocarlo ahí: está fuera del área o se superpone con otro objeto."});return}r.objects.push(obj);broadcast(r,{type:"world_update",objects:r.objects});send(ws,{type:"world_update",objects:r.objects})}
   if(m.type==="object_move"){const o=r.objects.find(v=>v.instanceId===m.instanceId);if(!o)return;const c={...o,x:Number(m.x),y:Number(m.y),rotation:Number(m.rotation)||0};if(!Number.isFinite(c.x)||!Number.isFinite(c.y)||!valid(r,c,o.instanceId)){send(ws,{type:"error",message:"No puedes moverlo ahí: fuera del área o superpuesto."});return}Object.assign(o,c);broadcast(r,{type:"world_update",objects:r.objects});send(ws,{type:"world_update",objects:r.objects})}
   if(m.type==="object_remove"){r.objects=r.objects.filter(o=>o.instanceId!==m.instanceId);broadcast(r,{type:"world_update",objects:r.objects});send(ws,{type:"world_update",objects:r.objects})}
   if(m.type==="leave")ws.close();
  });
  ws.on("close",()=>{const r=ws.room;if(!r)return;r.players.delete(ws.playerId);broadcast(r,{type:"player_left",id:ws.playerId});if(!r.players.size)rooms.delete(r.code)});
 });return wss;
}
module.exports={attachRoomServer};
