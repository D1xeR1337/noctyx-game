import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { randomInt } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
app.use(cors({ origin: true }));
app.get("/health", (_req, res) => res.json({ ok: true, game: "NOCTYX" }));
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, methods: ["GET", "POST"] }});
const rooms = new Map();
const MAX_PLAYERS = 6;

function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[randomInt(alphabet.length)];
  return code;
}

function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    players: [...room.players.values()],
    maxPlayers: MAX_PLAYERS,
    status: room.status
  };
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.leave(code);
  socket.data.roomCode = null;
  if (!room) return;

  room.players.delete(socket.id);
  if (room.players.size === 0) {
    rooms.delete(code);
    return;
  }
  if (room.hostId === socket.id) {
    room.hostId = room.players.keys().next().value;
  }
  io.to(code).emit("room:updated", publicRoom(room));
}

io.on("connection", (socket) => {
  socket.on("room:create", ({ playerName }, callback) => {
    leaveCurrentRoom(socket);
    let code;
    do { code = makeCode(); } while (rooms.has(code));

    const safeName = String(playerName || "Игрок").trim().slice(0, 18) || "Игрок";
    const room = {
      code,
      hostId: socket.id,
      status: "waiting",
      players: new Map([[socket.id, { id: socket.id, name: safeName, isHost: true }]])
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    callback?.({ ok: true, room: publicRoom(room) });
  });

  socket.on("room:join", ({ code, playerName }, callback) => {
    leaveCurrentRoom(socket);
    const normalized = String(code || "").trim().toUpperCase();
    const room = rooms.get(normalized);
    if (!room) return callback?.({ ok: false, error: "Комната не найдена." });
    if (room.status !== "waiting") return callback?.({ ok: false, error: "Игра уже началась." });
    if (room.players.size >= MAX_PLAYERS) return callback?.({ ok: false, error: "Комната заполнена." });

    const safeName = String(playerName || "Игрок").trim().slice(0, 18) || "Игрок";
    room.players.set(socket.id, { id: socket.id, name: safeName, isHost: false });
    socket.join(normalized);
    socket.data.roomCode = normalized;
    io.to(normalized).emit("room:updated", publicRoom(room));
    callback?.({ ok: true, room: publicRoom(room) });
  });

  socket.on("room:start", (callback) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return callback?.({ ok: false, error: "Комната не найдена." });
    if (room.hostId !== socket.id) return callback?.({ ok: false, error: "Только создатель комнаты может начать игру." });
    if (room.players.size < 2) return callback?.({ ok: false, error: "Для начала нужно минимум 2 игрока." });
    room.status = "playing";
    io.to(room.code).emit("game:start", { room: publicRoom(room), levelId: "abandoned-station" });
    callback?.({ ok: true });
  });

  socket.on("room:leave", () => leaveCurrentRoom(socket));
  socket.on("disconnect", () => leaveCurrentRoom(socket));
});
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.join(__dirname, "../client/dist");

app.use(express.static(clientDist));
app.get("*", (_req, res) => {
  res.sendFile(path.join(clientDist, "index.html"));
});
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT,"0.0.0.0", () => console.log(`NOCTYX server: http://0.0.0.0:${PORT}`));
