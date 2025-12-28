import { io } from "socket.io-client";

// Identité unique par navigateur
const userId = crypto.randomUUID();

// Palette de couleurs
const colors = ["#38bdf8", "#22c55e", "#f97316", "#e879f9", "#f43f5e"];
const userColor = colors[Math.floor(Math.random() * colors.length)];

export const socket = io("http://localhost:5000", {
  auth: {
    userId,
    color: userColor
  }
});

export { userId };
