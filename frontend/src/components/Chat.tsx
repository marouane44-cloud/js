import { useEffect, useState } from "react";
import { socket, userId } from "../services/socket";
import "./Chat.css";

/* ================= TYPES ================= */

type Message = {
  id: string;
  text: string;
  userId: string;
  color: string;
  room?: string;
  privateTo?: string;
  replyTo?: string;
  reactions?: { [emoji: string]: number };
};

/* ================= COMPONENT ================= */

export default function Chat() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState("general");
  const [typingUser, setTypingUser] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [privateTo, setPrivateTo] = useState("");
  const [notification, setNotification] = useState("");

  /* ================= SOCKET LISTENERS ================= */

  useEffect(() => {
    socket.emit("joinRoom", room);

    socket.off("receiveMessage");
    socket.off("typing");
    socket.off("updateReaction");
    socket.off("notify");

    socket.on("receiveMessage", (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("typing", (user: string) => {
      setTypingUser(user);
      setTimeout(() => setTypingUser(""), 1500);
    });

    socket.on("updateReaction", ({ messageId, reactions }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, reactions } : m
        )
      );
    });

    socket.on("notify", (text: string) => {
      setNotification(text);
      setTimeout(() => setNotification(""), 3000);
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("typing");
      socket.off("updateReaction");
      socket.off("notify");
    };
  }, [room]);

  /* ================= SEND MESSAGE ================= */

  const sendMessage = () => {
    if (!message.trim()) return;

    socket.emit("sendMessage", {
      text: message,
      room,
      privateTo: privateTo || undefined,
      replyTo: replyTo?.id
    });

    setMessage("");
    setReplyTo(null);
    setPrivateTo("");
  };

  /* ================= TYPING ================= */

  const handleTyping = () => {
    socket.emit("typing", userId);
  };

  /* ================= UI ================= */

  return (
    <div className="app-bg">
      <div className="chat-glass">

        <header className="chat-header">
          💬 Chat – Room : {room}
        </header>

        {/* NOTIFICATION */}
        {notification && (
          <div className="notification">
            🔔 {notification}
          </div>
        )}

        {/* ROOMS */}
        <div className="rooms">
          {["general", "dev", "random"].map((r) => (
            <button
              key={r}
              className={room === r ? "active" : ""}
              onClick={() => {
                setMessages([]);
                setRoom(r);
              }}
            >
              #{r}
            </button>
          ))}
        </div>

        {/* MESSAGES */}
        <main className="chat-body">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`bubble ${m.userId === userId ? "mine" : "other"}`}
              style={{ background: m.color }}
              onDoubleClick={() => setReplyTo(m)}
            >
              {m.replyTo && (
                <div className="reply-ref">
                  ↪ {messages.find(x => x.id === m.replyTo)?.text}
                </div>
              )}

              {m.text}

              {/* REACTIONS */}
              <div className="reactions">
                {["👍", "❤️", "😂", "😮"].map((emoji) => (
                  <span
                    key={emoji}
                    className="emoji-btn"
                    onClick={() =>
                      socket.emit("addReaction", {
                        messageId: m.id,
                        emoji,
                        room
                      })
                    }
                  >
                    {emoji}
                    {m.reactions?.[emoji] ? ` ${m.reactions[emoji]}` : ""}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </main>

        {/* TYPING STATUS */}
        {typingUser && (
          <div className="typing">
            ✍ {typingUser} est en train d’écrire...
          </div>
        )}

        {/* REPLY BOX */}
        {replyTo && (
          <div className="reply-box">
            Réponse à : {replyTo.text}
            <button onClick={() => setReplyTo(null)}>✖</button>
          </div>
        )}

        {/* FOOTER */}
        <footer className="chat-footer">
          <input
            placeholder="ID utilisateur (privé)"
            value={privateTo}
            onChange={(e) => setPrivateTo(e.target.value)}
          />

          <input
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Écris ton message..."
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
          />

          <button onClick={sendMessage}>➤</button>
        </footer>

      </div>
    </div>
  );
}
