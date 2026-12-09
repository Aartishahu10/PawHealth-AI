import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import PetPageLayout from "../components/PetPageLayout";
import { useAuth } from "../context/AuthContext";
import { clearChatHistory, getChatHistory, sendChatMessage } from "../services/chatService";
import type { ChatMessage } from "../types/chat";
import "../App.css";

const suggestions = [
  "My pet is not eating. What should I do?",
  "When should my pet get vaccinated?",
  "What should I do about a skin problem?",
  "When should I visit a veterinarian?",
];

const welcomeMessage: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm PawHealth AI's veterinary care assistant. I can share general pet-care information and help you decide what to ask your veterinarian.",
  timestamp: "Now",
};

function VetChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [draft, setDraft] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getChatHistory().then((history) => {
      if (history.length > 0) {
        setMessages([welcomeMessage, ...history]);
      }
    });
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [isTyping, messages]);

  async function sendMessage(message: string) {
    const text = message.trim();
    if (!text || isTyping) return;
    const optimisticUser: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    };
    setMessages((current) => [...current, optimisticUser]);
    setDraft("");
    setIsTyping(true);
    try {
      const res = await sendChatMessage(text);
      setMessages((current) => [
        ...current.filter((m) => m.id !== optimisticUser.id),
        res.userMessage,
        res.assistantMessage,
      ]);
    } catch (err) {
      setMessages((current) => [
        ...current,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : "Could not reach VetChat service.",
          timestamp: "Now",
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  async function clearChat() {
    await clearChatHistory();
    setMessages([welcomeMessage]);
    setDraft("");
    setIsTyping(false);
  }

  return (
    <PetPageLayout>
      <section className="pet-page-heading chat-heading">
        <div>
          <p className="dashboard-eyebrow">GENERAL PET CARE</p>
          <h1>VetChat</h1>
          <p>Ask questions and get veterinary guidance tailored to your pets.</p>
        </div>
        <button type="button" className="quiet-button" onClick={() => void clearChat()}>
          ↺ Clear chat
        </button>
      </section>
      <section className="chat-layout">
        <div className="chat-panel">
          <header className="chat-panel-header">
            <div className="chat-assistant-avatar">✦</div>
            <div>
              <strong>PawHealth Care Assistant</strong>
              <span>
                <i /> Online · AI Veterinary Triage
              </span>
            </div>
            <span className="chat-header-label">LIVE AI</span>
          </header>
          <div className="chat-messages" aria-live="polite">
            {messages.map((message) => (
              <div className={`chat-message-row ${message.role}`} key={message.id}>
                <div className={`chat-message-avatar ${message.role}`}>
                  {message.role === "assistant" ? "✦" : user?.initials || "ME"}
                </div>
                <div className="chat-message-content">
                  {message.isEmergency && (
                    <div className="chat-emergency-alert">⚠ Emergency guidance</div>
                  )}
                  <div className="chat-bubble">{message.text}</div>
                  <time>{message.timestamp}</time>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="chat-message-row assistant">
                <div className="chat-message-avatar assistant">✦</div>
                <div className="chat-message-content">
                  <div className="chat-bubble typing-bubble">
                    <i />
                    <i />
                    <i />
                  </div>
                  <time>Assistant is thinking...</time>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <form className="chat-input-area" onSubmit={handleSubmit}>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask a pet-care question..."
              aria-label="Chat message"
              disabled={isTyping}
            />
            <button
              type="submit"
              className="green-button"
              disabled={!draft.trim() || isTyping}
              aria-label="Send message"
            >
              ↑
            </button>
          </form>
          <p className="chat-disclaimer">
            VetChat provides general information and is not a replacement for professional
            veterinary care.
          </p>
        </div>
        <aside className="chat-side-panel">
          <div className="chat-side-icon">✦</div>
          <h2>Try asking</h2>
          <p>Choose a question to get started, or describe what you are noticing at home.</p>
          <div className="suggestion-list">
            {suggestions.map((suggestion) => (
              <button
                type="button"
                key={suggestion}
                onClick={() => void sendMessage(suggestion)}
                disabled={isTyping}
              >
                <span>“</span>
                {suggestion}
                <b>→</b>
              </button>
            ))}
          </div>
          <Link to="/urgency" className="chat-urgency-link">
            ! Need ML symptom prediction? <span>→</span>
          </Link>
        </aside>
      </section>
    </PetPageLayout>
  );
}

export default VetChat;
