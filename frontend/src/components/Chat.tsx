import { useEffect, useState } from "react";
import { socket, userId } from "../services/socket";
import "./Chat.css";

type Message = {
  text: string;
  userId: string;
  color: string;
};

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    socket.on("receiveMessage", (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => socket.off("receiveMessage");
  }, []);

  const sendMessage = () => {
    if (!message.trim()) return;
    socket.emit("sendMessage", message);
    setMessage("");
  };

  return (
    <div className="app-bg">
      <div className="chat-glass">
        <header className="chat-header">
          💬 Real-Time Chat
        </header>

        <main className="chat-body">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`bubble ${m.userId === userId ? "mine" : "other"}`}
              style={{ background: m.color }}
            >
              {m.text}
            </div>
          ))}
        </main>

        <footer className="chat-footer">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Écris ton message..."
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />
          <button onClick={sendMessage}>➤</button>
        </footer>
      </div>
    </div>
  );
}
