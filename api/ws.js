const http = require("http");
const { attachRoomServer } = require("../room-server");
// Endpoint WebSocket en /api/ws. Requiere Fluid Compute en Vercel.
const server = http.createServer();
attachRoomServer(server);
module.exports = server;
