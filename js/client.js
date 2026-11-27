(() => {
 const canvas=document.querySelector("#world"),ctx=canvas.getContext("2d");
 const $=id=>document.getElementById(id), menu=$("menu"),game=$("game"),catalog=$("catalog");
 const grid=32;let player={id:null,name:"Jugador",x:480,y:320,speed:2.6},players={},objects=[];
 let roomCode="",ws=null,keys={},chosen=null,rotation=0,gridOn=true,deleteMode=false,hover=null,connected=false;
 const colors=["#bd4e46","#457ca8","#9a6eb1","#4c9674"];
 function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2200)}
 function send(type,data={}){if(ws&&ws.readyState===1)ws.send(JSON.stringify({type,...data}))}
 function createRoom(){connect({type:"create_room",name:$("name").value.trim()||"Jugador"})}
 function joinRoom(){let code=$("code").value.trim().toUpperCase();if(!code){toast("Escribe el código de la sala");return}connect({type:"join_room",name:$("name").value.trim()||"Jugador",code})}
 function connect(payload){
   const protocol = location.protocol === "https:" ? "wss:" : "ws:";
   const wsUrl = location.hostname === "localhost" || location.hostname === "127.0.0.1"
     ? `${protocol}//${location.host}/api/ws`
     : `${protocol}//${location.host}/api/ws`;
   try { if (ws && ws.readyState < 2) ws.close(); ws=new WebSocket(wsUrl); }
   catch(err){ toast("No se pudo iniciar la conexión. Revisa el enlace del juego."); return; }
   let gotRoomReply=false;
   const waitReply=setTimeout(()=>{if(!gotRoomReply){toast("El servidor no respondió. Revisa que Vercel esté desplegado con la versión 0.3.");}},9000);
   ws.onopen=()=>ws.send(JSON.stringify(payload));
   ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
     if(m.type==="room_joined"){gotRoomReply=true;clearTimeout(waitReply);connected=true;roomCode=m.code;player.id=m.player.id;player.name=m.player.name;player.x=m.player.x;player.y=m.player.y;players=m.players||{};objects=m.objects||[];showGame(m.roomName);toast("Entraste a la sala "+roomCode)}
     else if(m.type==="error"){gotRoomReply=true;clearTimeout(waitReply);toast(m.message||"No se pudo completar");ws.close()}
     else if(m.type==="player_update"){players[m.player.id]=m.player}
     else if(m.type==="player_left"){delete players[m.id];toast("Un jugador salió")}
     else if(m.type==="world_update"){objects=m.objects;draw()}
     else if(m.type==="player_move"){players[m.player.id]=m.player}
     else if(m.type==="room_info"){roomCode=m.code;players=m.players;objects=m.objects;draw()}
   };
   ws.onclose=()=>{if(connected){connected=false;toast("Conexión perdida. La sala puede no estar sincronizada.")}};
   ws.onerror=()=>{clearTimeout(waitReply);toast("No se pudo conectar al servidor. Revisa el despliegue de Vercel y vuelve a intentar.");};
 }
 function showGame(name){menu.classList.add("hidden");game.classList.remove("hidden");$("roomTitle").textContent=name||"Casa navideña";$("roomCodeDisplay").textContent="Código: "+roomCode;renderCatalog();draw()}
 $("create").onclick=createRoom;$("join").onclick=()=>$("joinPanel").classList.toggle("hidden");$("joinConfirm").onclick=joinRoom;
 $("settingsBtn").onclick=()=>$("settingsPanel").classList.toggle("hidden");$("gridToggle").onchange=e=>gridOn=e.target.checked;
 $("speed").oninput=e=>player.speed=1.5+Number(e.target.value)*.4;
 $("buildBtn").onclick=()=>setCatalogOpen(catalog.classList.contains("hidden"));$("catClose").onclick=()=>setCatalogOpen(false);
 $("rotate").onclick=()=>rotation=(rotation+1)%4;$("cancel").onclick=()=>{chosen=null;deleteMode=false;setCatalogOpen(false);renderCatalog()};
 $("delete").onclick=()=>{if(chosen?.instanceId){send("object_remove",{instanceId:chosen.instanceId});chosen=null;renderCatalog()}else deleteMode=true};
 $("leave").onclick=()=>{send("leave");if(ws)ws.close();game.classList.add("hidden");menu.classList.remove("hidden");catalog.classList.add("hidden");connected=false;};
 function renderCatalog(){const holder=$("items");holder.innerHTML="";window.FURNITURE.forEach(f=>{let b=document.createElement("button");b.className="item"+(chosen?.id===f.id?" active":"");b.textContent=f.name;b.onclick=()=>{chosen={id:f.id};deleteMode=false;renderCatalog()};holder.appendChild(b)})}
 function snap(p){return{x:Math.floor(p.x/grid)*grid+grid/2,y:Math.floor(p.y/grid)*grid+grid/2}}
 function footprint(id,rot=0){const f=FURNITURE.find(v=>v.id===id);if(!f)return{w:grid,h:grid};return{w:(rot%2?f.h:f.w)*grid,h:(rot%2?f.w:f.h)*grid}}
 function overlaps(a,b,id,rot=0,exclude=null){
   const A=footprint(id,rot), ax=a.x-A.w/2, ay=a.y-A.h/2;
   return objects.some(o=>{if(o.instanceId===exclude)return false;const B=footprint(o.objectId,o.rotation||0);
     return ax<o.x+B.w/2 && ax+A.w>o.x-B.w/2 && ay<o.y+B.h/2 && ay+A.h>o.y-B.h/2});
 }
 function inRoom(p,id,rot=0){const F=footprint(id,rot);return p.x-F.w/2>=258&&p.x+F.w/2<=702&&p.y-F.h/2>=201&&p.y+F.h/2<=419}
 function setCatalogOpen(open){catalog.classList.toggle("hidden",!open);document.querySelector(".worldWrap").classList.toggle("catalog-open",open)}
 function point(e){let r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
 let dragStart=null,dragMoved=false;
 canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture?.(e.pointerId);const p=snap(point(e));
   dragStart=p;dragMoved=false;
   if(chosen?.instanceId){dragMoved=true;hover=p;draw();return}
   if(!chosen&&!deleteMode){const hit=objects.find(o=>{const F=footprint(o.objectId,o.rotation||0);return Math.abs(o.x-p.x)<=F.w/2&&Math.abs(o.y-p.y)<=F.h/2});if(hit){chosen={instanceId:hit.instanceId,id:hit.objectId};dragMoved=true;hover=p;renderCatalog();draw()}}
 });
 canvas.addEventListener("pointermove",e=>{hover=snap(point(e));if(dragStart&&chosen?.instanceId){draw()}});
 canvas.addEventListener("pointerup",e=>{if(!dragStart)return;const p=snap(point(e));dragStart=null;
   if(deleteMode){const o=objects.find(x=>{const F=footprint(x.objectId,x.rotation||0);return Math.abs(x.x-p.x)<=F.w/2&&Math.abs(x.y-p.y)<=F.h/2});if(o)send("object_remove",{instanceId:o.instanceId});deleteMode=false;renderCatalog();return}
   if(chosen?.instanceId){if(inRoom(p,chosen.id,rotation)&&!overlaps(p,objects.find(o=>o.instanceId===chosen.instanceId)?.objectId||chosen.id,chosen.id,rotation,chosen.instanceId)){send("object_move",{instanceId:chosen.instanceId,x:p.x,y:p.y,rotation});chosen=null;renderCatalog()}else toast("No puedes moverlo ahí: está fuera del área o choca con otro mueble");return}
   if(chosen){if(!inRoom(p,chosen.id,rotation)||overlaps(p,null,chosen.id,rotation)){toast("No puedes colocar el objeto ahí: está fuera del área o se superpone");return}send("object_place",{objectId:chosen.id,x:p.x,y:p.y,rotation});return}
 });
 canvas.addEventListener("mousemove",e=>hover=snap(point(e)));
 function drawRoom(){
  ctx.fillStyle="#c8d9c8";ctx.fillRect(0,0,960,600);
  ctx.fillStyle="#9db8a8";ctx.fillRect(0,0,960,62);
  ctx.fillStyle="#d8c9aa";ctx.fillRect(0,62,960,538);
  ctx.fillStyle="#b76e60";ctx.fillRect(242,185,476,250);ctx.fillStyle="#e2b6a1";ctx.fillRect(258,201,444,218);
  for(const x of [110,740]){ctx.fillStyle="#d6f0f4";ctx.fillRect(x,12,110,40);ctx.strokeStyle="#628b92";ctx.lineWidth=4;ctx.strokeRect(x,12,110,40);ctx.beginPath();ctx.moveTo(x+55,12);ctx.lineTo(x+55,52);ctx.stroke()}
  ctx.strokeStyle="#286246";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(20,58);ctx.quadraticCurveTo(240,83,480,55);ctx.quadraticCurveTo(730,82,940,58);ctx.stroke();
  for(let i=0;i<25;i++){ctx.fillStyle=["#e95757","#f5d45f","#4fa9d0","#f5f1d0"][i%4];ctx.beginPath();ctx.arc(22+i*38,60+Math.sin(i*.5)*8,4,0,Math.PI*2);ctx.fill()}
  if(gridOn&&chosen){ctx.strokeStyle="#385d4930";for(let x=0;x<=960;x+=grid){ctx.beginPath();ctx.moveTo(x,62);ctx.lineTo(x,600);ctx.stroke()}for(let y=62;y<=600;y+=grid){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(960,y);ctx.stroke()}}
 }
 function rr(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
 function drawObject(o,ghost=false){
  const f=FURNITURE.find(v=>v.id===o.objectId);if(!f)return;let rot=o.rotation||0,w=(rot%2?f.h:f.w)*grid,h=(rot%2?f.w:f.h)*grid;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(rot*Math.PI/2);ctx.globalAlpha=ghost?.5:1;
  if(f.kind==="tree"){ctx.fillStyle="#714a2d";ctx.fillRect(-5,12,10,18);ctx.fillStyle=f.color;for(let n=0;n<3;n++){ctx.beginPath();ctx.moveTo(0,-h/2+n*20);ctx.lineTo(-w/2+n*3,h/2-n*12);ctx.lineTo(w/2-n*3,h/2-n*12);ctx.closePath();ctx.fill()}["#e54c4c","#f3d45c","#79d6ed","#f8e8c7"].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc((i%2?9:-9),-8+i*12,4,0,Math.PI*2);ctx.fill()});ctx.fillStyle="#f5d35d";ctx.beginPath();ctx.moveTo(0,-h/2-7);ctx.lineTo(7,-h/2+2);ctx.lineTo(-7,-h/2+2);ctx.fill()}
  else if(f.kind==="sofa"){ctx.fillStyle="#82453e";rr(-w/2,-h/2,w,h,8);ctx.fill();ctx.fillStyle=f.color;rr(-w/2+5,-h/2+5,w-10,h-10,7);ctx.fill();ctx.fillStyle="#d18b7e";ctx.fillRect(-w/2+8,0,w-16,5)}
  else if(f.kind==="bed"){ctx.fillStyle="#8c6949";rr(-w/2,-h/2,w,h,5);ctx.fill();ctx.fillStyle="#f1eee5";rr(-w/2+4,-h/2+4,w-8,h-8,4);ctx.fill();ctx.fillStyle="#b6c8df";rr(-w/2+6,-h/2+6,w-12,h*.48,5);ctx.fill();ctx.fillStyle="#fff";rr(-w/2+9,-h/2+8,25,17,4);ctx.fill()}
  else if(f.kind==="table"||f.kind==="chair"){ctx.fillStyle="#785331";rr(-w/2,-h/2,w,h,5);ctx.fill();ctx.fillStyle=f.color;rr(-w/2+4,-h/2+4,w-8,h-8,4);ctx.fill()}
  else if(f.kind==="plant"){ctx.fillStyle="#a86b4c";ctx.fillRect(-w/2+4,h/3,w-8,10);ctx.fillStyle=f.color;for(let a=0;a<5;a++){ctx.beginPath();ctx.ellipse((a-2)*7,-4-(a%2)*5,8,15,a*.3,0,Math.PI*2);ctx.fill()}}
  else if(f.kind==="lights"){ctx.strokeStyle="#277149";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-w/2,0);ctx.quadraticCurveTo(0,14,w/2,0);ctx.stroke();["#e94e50","#f4d34f","#65bfe4","#f4f2d4","#68c87a"].forEach((c,i)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(-w/2+i*(w/4),5+Math.sin(i)*7,5,0,Math.PI*2);ctx.fill()})}
  ctx.restore();
  if(ghost){ctx.strokeStyle="#fff";ctx.setLineDash([5,4]);ctx.strokeRect(o.x-w/2,o.y-h/2,w,h);ctx.setLineDash([])}
 }
 function drawPlayer(p,isSelf=false){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle="#0003";ctx.beginPath();ctx.ellipse(0,10,11,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=isSelf?"#bd4e46":(p.color||"#457ca8");ctx.fillRect(-9,-3,18,15);ctx.fillStyle="#f0c9a2";ctx.beginPath();ctx.arc(0,-9,9,0,Math.PI*2);ctx.fill();ctx.fillStyle="#f0f0e8";ctx.fillRect(-10,-17,20,5);ctx.fillStyle=isSelf?"#bd4e46":"#457ca8";ctx.beginPath();ctx.arc(0,-19,10,Math.PI,0);ctx.fill();ctx.fillRect(-8,-19,16,4);ctx.fillStyle="#1d3438";ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(p.name,0,-28);ctx.restore()}
 function draw(){drawRoom();objects.forEach(o=>drawObject(o));if(chosen&&hover)drawObject({objectId:chosen.id,x:hover.x,y:hover.y,rotation},true);Object.values(players).forEach(p=>drawPlayer(p,false));drawPlayer(player,true)}
 let lastSend=0;
 function loop(){if(!game.classList.contains("hidden")){
   let dx=0,dy=0;if(keys.w||keys.W||keys.ArrowUp||keys.up)dy--;if(keys.s||keys.S||keys.ArrowDown||keys.down)dy++;if(keys.a||keys.A||keys.ArrowLeft||keys.left)dx--;if(keys.d||keys.D||keys.ArrowRight||keys.right)dx++;
   if(dx||dy){let l=Math.hypot(dx,dy);player.x=Math.max(16,Math.min(944,player.x+dx/l*player.speed));player.y=Math.max(75,Math.min(584,player.y+dy/l*player.speed));const now=Date.now();if(now-lastSend>50){send("move",{x:player.x,y:player.y});lastSend=now}}
   draw()
  }requestAnimationFrame(loop)}
 window.addEventListener("keydown",e=>{keys[e.key]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(e.key))e.preventDefault();if(e.key==="Escape"){chosen=null;deleteMode=false;setCatalogOpen(false);renderCatalog()}});
 window.addEventListener("keyup",e=>keys[e.key]=false);
 document.querySelectorAll("[data-dir]").forEach(b=>{const d=b.dataset.dir;b.addEventListener("pointerdown",e=>{e.preventDefault();keys[d]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys[d]=false))});
 $("touchInteract").onclick=()=>toast("Las interacciones con muebles se incorporarán en la siguiente fase.");
 requestAnimationFrame(loop);
})();