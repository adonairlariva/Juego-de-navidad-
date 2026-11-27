const http = require("http");
const { attachRoomServer } = require("../room-server");

// Endpoint WebSocket: wss://TU-PROYECTO.vercel.app/api/ws
// Vercel Functions soporta WebSockets; rooms quedan en memoria solo para el MVP.
const server = http.createServer();
attachRoomServer(server);
module.exports = server;
