// Lógica WebSocket compartida por el servidor local y la función Vercel.
// Nota: rooms y jugadores están en memoria del proceso. En Vercel el estado
// entre instancias no está garantizado; este MVP es para pruebas iniciales.
const WebSocket = require("ws");

function attachRoomServer(server) {
  const wss = new WebSocket.Server({ server, path: "/api/ws" });
  const rooms = new Map();

  function makeCode() {
    let c;
    do { c = Math.random().toString(36).slice(2, 8).toUpperCase(); }
    while (rooms.has(c));
    return c;
  }
  function send(ws, msg) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
  }
  function broadcast(room, msg, exclude) {
    for (const player of room.players.values()) {
      if (player.ws !== exclude) send(player.ws, msg);
    }
  }
  function snapshot(room, self) {
    return {
      type: "room_joined",
      code: room.code,
      roomName: room.name,
      player: self,
      players: Object.fromEntries([...room.players].map(([id, p]) => [id, p.data])),
      objects: room.objects
    };
  }

  wss.on("connection", (ws) => {
    ws.on("message", (raw) => {
      let m;
      try { m = JSON.parse(raw.toString()); } catch { return; }

      if (m.type === "create_room" || m.type === "join_room") {
        let room, roomCode;
        if (m.type === "create_room") {
          roomCode = makeCode();
          room = { code: roomCode, name: "Casa de " + (m.name || "Jugador"), players: new Map(), objects: [] };
          rooms.set(roomCode, room);
        } else {
          roomCode = (m.code || "").toUpperCase();
          room = rooms.get(roomCode);
          if (!room) {
            send(ws, { type: "error", message: "No se encontró esa sala. Revisa el código." });
            return;
          }
        }
        if (room.players.size >= 2) {
          send(ws, { type: "error", message: "Esta sala ya está llena (máximo 2 en este prototipo)." });
          return;
        }
        const id = "p_" + Math.random().toString(36).slice(2, 10);
        const data = {
          id, name: (m.name || "Jugador").slice(0, 18),
          x: 480 + (room.players.size ? 60 : -60), y: 320,
          color: room.players.size ? "#457ca8" : "#bd4e46"
        };
        const player = { ws, data };
        room.players.set(id, player);
        ws.room = room;
        ws.playerId = id;
        send(ws, snapshot(room, data));
        broadcast(room, { type: "player_update", player: data }, ws);
        return;
      }

      const room = ws.room;
      if (!room) return;
      if (m.type === "move") {
        const p = room.players.get(ws.playerId);
        if (!p) return;
        p.data.x = Math.max(16, Math.min(944, Number(m.x) || p.data.x));
        p.data.y = Math.max(75, Math.min(584, Number(m.y) || p.data.y));
        broadcast(room, { type: "player_move", player: p.data }, ws);
      }
      if (m.type === "object_place") {
        const x = Number(m.x), y = Number(m.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        const id = "obj_" + Math.random().toString(36).slice(2, 10);
        room.objects.push({ instanceId: id, objectId: m.objectId, x, y, rotation: Number(m.rotation) || 0, owner: ws.playerId });
        broadcast(room, { type: "world_update", objects: room.objects });
        send(ws, { type: "world_update", objects: room.objects });
      }
      if (m.type === "object_remove") {
        room.objects = room.objects.filter(o => o.instanceId !== m.instanceId);
        broadcast(room, { type: "world_update", objects: room.objects });
        send(ws, { type: "world_update", objects: room.objects });
      }
      if (m.type === "leave") ws.close();
    });

    ws.on("close", () => {
      const room = ws.room;
      if (!room) return;
      room.players.delete(ws.playerId);
      broadcast(room, { type: "player_left", id: ws.playerId });
      if (room.players.size === 0) rooms.delete(room.code);
    });
  });
  return wss;
}
module.exports = { attachRoomServer };
