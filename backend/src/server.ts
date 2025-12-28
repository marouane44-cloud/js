import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// ✅ Déclaration correcte de io
const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

// ✅ Connexion Socket.IO
io.on("connection", (socket: Socket) => {
  const { userId, color } = socket.handshake.auth as {
    userId: string;
    color: string;
  };

  console.log("Client connecté :", userId, color);

  socket.on("sendMessage", (text: string) => {
    io.emit("receiveMessage", {
      text,
      userId,
      color
    });
  });

  socket.on("disconnect", () => {
    console.log("Client déconnecté :", userId);
  });
});

// ✅ Lancement serveur
server.listen(5000, () => {
  console.log("Server running on port 5000");
});
