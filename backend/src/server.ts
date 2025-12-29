import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";

/* ================= INIT APP ================= */

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

/* ================= STOCKAGE TEMPORAIRE ================= */

// Réactions par message
const messageReactions: Record<string, { [emoji: string]: number }> = {};

/* ================= SOCKET.IO ================= */

io.on("connection", (socket: Socket) => {

  // Infos envoyées depuis socket.ts (frontend)
  const { userId, color } = socket.handshake.auth as {
    userId: string;
    color: string;
  };

  console.log("Client connecté :", userId, socket.id);

  /* ========= JOIN ROOM ========= */
  socket.on("joinRoom", (room: string) => {
    // Quitter toutes les rooms sauf la room perso (socket.id)
    socket.rooms.forEach((r) => {
      if (r !== socket.id) socket.leave(r);
    });

    socket.join(room);
    console.log(`${userId} rejoint la room ${room}`);
  });

  /* ========= SEND MESSAGE ========= */
  socket.on("sendMessage", (data) => {
    if (!data?.text || !data.room) return;

    const message = {
      id: Date.now().toString(),
      text: data.text,
      userId,
      color,
      room: data.room,
      replyTo: data.replyTo || null,
      reactions: {}
    };

    // 📩 MESSAGE PRIVÉ
    if (data.privateTo) {
      io.to(data.privateTo).emit("receiveMessage", message);

      // 🔔 Notification privée
      io.to(data.privateTo).emit(
        "notify",
        `Nouveau message privé de ${userId}`
      );
    }
    // 📢 MESSAGE DE GROUPE
    else {
      io.to(data.room).emit("receiveMessage", message);

      // 🔔 Notification (sans l’expéditeur)
      socket.to(data.room).emit(
        "notify",
        `Nouveau message dans #${data.room}`
      );
    }

    console.log("Message envoyé :", message.text);
  });

  /* ========= TYPING STATUS ========= */
  socket.on("typing", (user: string) => {
    socket.broadcast.emit("typing", user);
  });

  /* ========= REACTIONS EMOJIS ========= */
  socket.on("addReaction", ({ messageId, emoji, room }) => {
    if (!messageId || !emoji || !room) return;

    if (!messageReactions[messageId]) {
      messageReactions[messageId] = {};
    }

    messageReactions[messageId][emoji] =
      (messageReactions[messageId][emoji] || 0) + 1;

    io.to(room).emit("updateReaction", {
      messageId,
      reactions: messageReactions[messageId]
    });
  });

  /* ========= DISCONNECT ========= */
  socket.on("disconnect", () => {
    console.log("Client déconnecté :", userId);
  });
});

/* ================= SERVER START ================= */

server.listen(5000, () => {
  console.log("✅ Server running on http://localhost:5000");
});
