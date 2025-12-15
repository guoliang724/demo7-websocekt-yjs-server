const http = require("http");
const { Server } = require("socket.io");
const Y = require("yjs");
const { Awareness } = require("y-protocols/awareness");

const server = http.createServer();

const io = new Server(server, {
  cors: "*",
});

const docs = new Map();

io.on("connection", (socket) => {
  let currentRoom = null;

  socket.on("join-room", (roomName) => {
    currentRoom = roomName;

    socket.join(roomName);

    if (!docs.has(roomName)) {
      const doc = new Y.Doc();
      const awareness = new Awareness(doc);
      docs.set(roomName, { doc, awareness });
    }

    const { doc } = docs.get(roomName);
    const state = Y.encodeStateAsUpdate(doc);
    socket.emit("sync-doc", state.buffer);

    socket.on("update", (update) => {
      const binary = new Uint8Array(update);

      Y.applyUpdate(doc, binary);

      socket.to(roomName).emit("update", binary.buffer);
    });

    // cursor sync
    socket.on("awareness-update", (update) => {
      socket.to(roomName).emit("awareness-update", update);
    });

    // disconnect
    socket.on("disconnect", () => {
      if (currentRoom) socket.leave(currentRoom);
    });
  });
});

server.listen("1234", () => {
  console.log("websocket server running...on 1234 port");
});
