const http = require("http");
const fs = require("fs");
const path = require("path");
const { attachRoomServer } = require("./room-server");

const root = __dirname;
const types = { ".html":"text/html; charset=utf-8", ".css":"text/css; charset=utf-8", ".js":"application/javascript; charset=utf-8", ".json":"application/json; charset=utf-8" };
const server = http.createServer((req,res) => {
  let requested = decodeURIComponent((req.url || "/").split("?")[0]);
  if (requested === "/") requested = "/index.html";
  const file = path.join(root, requested);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end("Not found"); return;
  }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
attachRoomServer(server);
const port = process.env.PORT || 8080;
server.listen(port, () => console.log(`Juego de Navidad listo en http://localhost:${port}`));
