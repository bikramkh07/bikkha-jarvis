import { useState, useEffect, useRef, useCallback } from "react";

// ── Styles ────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Share+Tech+Mono&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --cyan: #00d4ff;
    --cyan-dim: #0099bb;
    --cyan-glow: rgba(0, 212, 255, 0.15);
    --red: #ff3b3b;
    --green: #00ff88;
    --yellow: #ffd700;
    --bg: #020c14;
    --bg2: #041520;
    --bg3: #071e2e;
    --border: rgba(0, 212, 255, 0.2);
    --text: #c8eaf5;
    --text-dim: rgba(200, 234, 245, 0.5);
  }

  html, body { height: 100%; background: var(--bg); color: var(--text); font-family: 'Share Tech Mono', monospace; overflow: hidden; }

  #root { height: 100vh; display: flex; flex-direction: column; }

  /* Scanline overlay */
  #root::before {
    content: '';
    position: fixed; inset: 0; pointer-events: none; z-index: 999;
    background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px);
  }

  /* Grid bg */
  #root::after {
    content: '';
    position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background-image:
      linear-gradient(rgba(0,212,255,0.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,212,255,0.04) 1px, transparent 1px);
    background-size: 40px 40px;
  }

  .jarvis-app {
    position: relative; z-index: 1;
    display: flex; flex-direction: column;
    height: 100vh; max-width: 900px; margin: 0 auto; width: 100%;
    padding: 12px;
    gap: 10px;
  }

  /* ── Header ── */
  .header {
    display: flex; align-items: center; justify-content: space-between;
    padding: 10px 16px;
    border: 1px solid var(--border);
    background: linear-gradient(135deg, var(--bg2), var(--bg3));
    position: relative; overflow: hidden;
  }
  .header::before {
    content: '';
    position: absolute; top: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, transparent, var(--cyan), transparent);
    animation: scanH 3s linear infinite;
  }
  @keyframes scanH { 0% { transform: translateX(-100%); } 100% { transform: translateX(100%); } }

  .header-left { display: flex; align-items: center; gap: 12px; }
  .arc-reactor {
    width: 36px; height: 36px; position: relative;
    display: flex; align-items: center; justify-content: center;
  }
  .arc-reactor::before {
    content: '';
    position: absolute; inset: 0; border-radius: 50%;
    border: 2px solid var(--cyan);
    box-shadow: 0 0 12px var(--cyan), inset 0 0 12px rgba(0,212,255,0.3);
    animation: pulse 2s ease-in-out infinite;
  }
  .arc-reactor::after {
    content: '';
    position: absolute; width: 14px; height: 14px; border-radius: 50%;
    background: var(--cyan);
    box-shadow: 0 0 16px var(--cyan), 0 0 32px var(--cyan);
    animation: pulse 2s ease-in-out infinite reverse;
  }
  @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }

  .title-group h1 {
    font-family: 'Orbitron', monospace;
    font-size: 18px; font-weight: 900; letter-spacing: 6px;
    color: var(--cyan);
    text-shadow: 0 0 20px var(--cyan);
  }
  .title-group p {
    font-size: 10px; color: var(--text-dim); letter-spacing: 3px; margin-top: 1px;
  }

  .header-right { display: flex; align-items: center; gap: 12px; }
  .status-badge {
    display: flex; align-items: center; gap: 6px;
    padding: 4px 10px; border: 1px solid var(--border);
    font-size: 10px; letter-spacing: 2px;
  }
  .status-dot {
    width: 7px; height: 7px; border-radius: 50%;
    background: var(--green);
    box-shadow: 0 0 8px var(--green);
    animation: blink 1.5s step-end infinite;
  }
  .status-dot.offline { background: var(--red); box-shadow: 0 0 8px var(--red); animation: none; }
  .status-dot.connecting { background: var(--yellow); box-shadow: 0 0 8px var(--yellow); }
  @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }

  .time-display { font-size: 12px; color: var(--cyan-dim); letter-spacing: 2px; min-width: 60px; text-align: right; }

  /* ── Stats Bar ── */
  .stats-bar {
    display: flex; gap: 8px;
  }
  .stat-card {
    flex: 1; padding: 6px 10px;
    border: 1px solid var(--border);
    background: var(--bg2);
    display: flex; flex-direction: column; gap: 3px;
  }
  .stat-label { font-size: 9px; color: var(--text-dim); letter-spacing: 2px; }
  .stat-value { font-size: 13px; color: var(--cyan); font-family: 'Orbitron', monospace; }

  /* ── Messages ── */
  .messages {
    flex: 1; overflow-y: auto; overflow-x: hidden;
    display: flex; flex-direction: column; gap: 10px;
    padding: 4px 2px;
    scrollbar-width: thin; scrollbar-color: var(--cyan-dim) transparent;
  }
  .messages::-webkit-scrollbar { width: 4px; }
  .messages::-webkit-scrollbar-thumb { background: var(--cyan-dim); border-radius: 2px; }

  .msg {
    display: flex; gap: 10px; align-items: flex-start;
    animation: fadeSlide 0.3s ease;
  }
  @keyframes fadeSlide { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

  .msg.user { flex-direction: row-reverse; }

  .msg-avatar {
    width: 30px; height: 30px; flex-shrink: 0;
    border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    font-size: 11px; font-family: 'Orbitron', monospace;
    color: var(--cyan);
  }
  .msg.user .msg-avatar { color: var(--yellow); border-color: rgba(255,215,0,0.3); }

  .msg-bubble {
    max-width: 75%;
    padding: 10px 14px;
    border: 1px solid var(--border);
    background: var(--bg2);
    font-size: 13px; line-height: 1.7;
    position: relative;
  }
  .msg.user .msg-bubble {
    background: rgba(255,215,0,0.05);
    border-color: rgba(255,215,0,0.25);
    color: #ffe97a;
  }
  .msg-bubble::before {
    content: '';
    position: absolute; top: 0; left: 0; right: 0; height: 1px;
    background: linear-gradient(90deg, var(--cyan), transparent);
    opacity: 0.5;
  }
  .msg.user .msg-bubble::before {
    background: linear-gradient(270deg, rgba(255,215,0,0.5), transparent);
  }

  .msg-time { font-size: 9px; color: var(--text-dim); margin-top: 5px; letter-spacing: 1px; }

  /* Tool call bubble */
  .tool-bubble {
    max-width: 80%;
    padding: 8px 12px;
    border: 1px solid rgba(0,255,136,0.2);
    background: rgba(0,255,136,0.03);
    font-size: 11px; font-family: 'Share Tech Mono', monospace;
    color: rgba(0,255,136,0.7);
    animation: fadeSlide 0.2s ease;
  }
  .tool-bubble.result { border-color: rgba(0,212,255,0.15); background: rgba(0,212,255,0.03); color: var(--text-dim); }
  .tool-label { font-size: 9px; letter-spacing: 2px; margin-bottom: 3px; }

  /* Thinking indicator */
  .thinking {
    display: flex; gap: 5px; padding: 12px 14px;
    border: 1px solid var(--border); background: var(--bg2);
    align-items: center; width: fit-content;
  }
  .thinking span {
    width: 6px; height: 6px; border-radius: 50%;
    background: var(--cyan);
    animation: bounce 1.2s ease-in-out infinite;
  }
  .thinking span:nth-child(2) { animation-delay: 0.2s; }
  .thinking span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes bounce { 0%,60%,100% { transform: translateY(0); opacity: 0.3; } 30% { transform: translateY(-8px); opacity: 1; } }

  /* ── Input Area ── */
  .input-area {
    border: 1px solid var(--border);
    background: var(--bg2);
    padding: 10px 14px;
    display: flex; gap: 10px; align-items: center;
  }
  .input-prefix { font-size: 14px; color: var(--cyan); opacity: 0.7; flex-shrink: 0; }

  .msg-input {
    flex: 1; background: transparent; border: none; outline: none;
    color: var(--text); font-family: 'Share Tech Mono', monospace; font-size: 13px;
    caret-color: var(--cyan);
  }
  .msg-input::placeholder { color: var(--text-dim); }

  .send-btn, .mic-btn {
    width: 34px; height: 34px; flex-shrink: 0;
    background: transparent; border: 1px solid var(--border); cursor: pointer;
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s;
    color: var(--cyan); font-size: 16px;
  }
  .send-btn:hover { border-color: var(--cyan); background: var(--cyan-glow); box-shadow: 0 0 10px var(--cyan-glow); }
  .mic-btn:hover { border-color: var(--green); background: rgba(0,255,136,0.08); }
  .mic-btn.recording { border-color: var(--red); background: rgba(255,59,59,0.1); animation: pulse 1s ease-in-out infinite; }

  /* ── Footer ── */
  .footer {
    display: flex; justify-content: space-between; align-items: center;
    font-size: 9px; color: var(--text-dim); letter-spacing: 2px;
    padding: 0 4px;
  }

  /* ── System / Reminder msgs ── */
  .sys-msg {
    text-align: center; font-size: 10px; color: var(--cyan-dim);
    letter-spacing: 2px; padding: 4px;
    border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
  }
  .reminder-msg {
    text-align: center; font-size: 12px; color: var(--yellow);
    letter-spacing: 2px; padding: 8px;
    border: 1px solid rgba(255,215,0,0.3); background: rgba(255,215,0,0.05);
    animation: fadeSlide 0.3s ease;
  }

  /* Responsive */
  @media (max-width: 600px) {
    .stats-bar { display: none; }
    .title-group h1 { font-size: 14px; letter-spacing: 4px; }
    .msg-bubble { max-width: 88%; }
  }
`;

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(date) {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

// ── App ───────────────────────────────────────────────────────────────────────

const WS_URL = "ws://localhost:8000/ws";

export default function JarvisApp() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState("connecting"); // connecting | online | offline
  const [isThinking, setIsThinking] = useState(false);
  const [time, setTime] = useState(formatTime(new Date()));
  const [recording, setRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [msgCount, setMsgCount] = useState(0);
  const [sessionStart] = useState(new Date());

  const wsRef = useRef(null);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);

  // Clock
  useEffect(() => {
    const t = setInterval(() => setTime(formatTime(new Date())), 1000);
    return () => clearInterval(t);
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  // WebSocket
  const connectWS = useCallback(() => {
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => setStatus("online");
    ws.onclose = () => {
      setStatus("offline");
      setTimeout(connectWS, 3000); // auto-reconnect
    };
    ws.onerror = () => setStatus("offline");

    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      handleServerMsg(data);
    };
  }, []);

  useEffect(() => {
    connectWS();
    return () => wsRef.current?.close();
  }, [connectWS]);

  function speak(text) {
    if (!ttsEnabled || !window.speechSynthesis) return;
    // Cancel any current speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    // Try to find a British voice
    const voices = window.speechSynthesis.getVoices();
    const britishVoice = voices.find(v => v.lang === "en-GB") || voices[0];
    if (britishVoice) utterance.voice = britishVoice;
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  function handleServerMsg(data) {
    if (data.type === "thinking") {
      setIsThinking(true);
    } else if (data.type === "done") {
      setIsThinking(false);
      // Speak the last jarvis message if it was just finished
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "jarvis" && last?.streaming) {
          speak(last.text);
        }
        return prev;
      });
    } else if (data.type === "text") {
      setIsThinking(false);
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "jarvis" && last?.streaming) {
          return [...prev.slice(0, -1), { ...last, text: last.text + data.content }];
        }
        return [...prev, { id: Date.now(), role: "jarvis", text: data.content, streaming: true, time: new Date() }];
      });
    } else if (data.type === "tool_call") {
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "tool", text: `▶ ${data.tool}(${JSON.stringify(data.input).slice(0, 80)}...)`, time: new Date() },
      ]);
    } else if (data.type === "tool_result") {
      setMessages((prev) => [
        ...prev,
        { id: Date.now(), role: "tool_result", text: data.result, time: new Date() },
      ]);
    } else if (data.type === "system") {
      setMessages((prev) => [...prev, { id: Date.now(), role: "system", text: data.content, time: new Date() }]);
    } else if (data.type === "reminder") {
      setMessages((prev) => [...prev, { id: Date.now(), role: "reminder", text: `⏰ REMINDER: ${data.message}`, time: new Date() }]);
    } else if (data.type === "error") {
      setIsThinking(false);
      setMessages((prev) => [...prev, { id: Date.now(), role: "jarvis", text: `⚠ ${data.content}`, time: new Date() }]);
    }
  }

  function sendMessage() {
    const text = input.trim();
    if (!text || status !== "online") return;
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", text, time: new Date() }]);
    setMsgCount((c) => c + 1);
    wsRef.current?.send(JSON.stringify({ message: text }));
    setInput("");
    inputRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  // Voice Input
  function toggleVoice() {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      alert("Speech recognition not supported in this browser.");
      return;
    }
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR();
    r.lang = "en-US";
    r.interimResults = false;
    r.onresult = (e) => {
      const t = e.results[0][0].transcript;
      setInput(t);
    };
    r.onend = () => setRecording(false);
    r.onerror = () => setRecording(false);
    r.start();
    recognitionRef.current = r;
    setRecording(true);
  }

  const uptimeSecs = Math.floor((new Date() - sessionStart) / 1000);
  const uptime = `${String(Math.floor(uptimeSecs / 60)).padStart(2, "0")}:${String(uptimeSecs % 60).padStart(2, "0")}`;

  return (
    <>
      <style>{css}</style>
      <div className="jarvis-app">
        {/* Header */}
        <div className="header">
          <div className="header-left">
            <div className="arc-reactor" />
            <div className="title-group">
              <h1>JARVIS</h1>
              <p>JUST A RATHER VERY INTELLIGENT SYSTEM</p>
            </div>
          </div>
          <div className="header-right">
            <div className="status-badge">
              <div className={`status-dot ${status}`} />
              {status.toUpperCase()}
            </div>
            <div className="time-display">{time}</div>
          </div>
        </div>

        {/* Stats */}
        <div className="stats-bar">
          <div className="stat-card">
            <div className="stat-label">SESSION</div>
            <div className="stat-value">{uptime}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">COMMANDS</div>
            <div className="stat-value">{String(msgCount).padStart(3, "0")}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">STATUS</div>
            <div className="stat-value" style={{ color: status === "online" ? "var(--green)" : "var(--red)" }}>
              {status === "online" ? "READY" : "OFFLINE"}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">AGENT</div>
            <div className="stat-value" style={{ fontSize: 11 }}>LLAMA 3.1</div>
          </div>
        </div>

        {/* Messages */}
        <div className="messages">
          {messages.map((msg) => {
            if (msg.role === "system") return <div key={msg.id} className="sys-msg">// {msg.text}</div>;
            if (msg.role === "reminder") return <div key={msg.id} className="reminder-msg">{msg.text}</div>;
            if (msg.role === "tool") return (
              <div key={msg.id} className="tool-bubble">
                <div className="tool-label">TOOL CALL</div>
                {msg.text}
              </div>
            );
            if (msg.role === "tool_result") return (
              <div key={msg.id} className="tool-bubble result">
                <div className="tool-label">OUTPUT</div>
                {msg.text}
              </div>
            );
            return (
              <div key={msg.id} className={`msg ${msg.role}`}>
                <div className="msg-avatar">{msg.role === "user" ? "YOU" : "J"}</div>
                <div className="msg-bubble">
                  <pre style={{ fontFamily: "inherit", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{msg.text}</pre>
                  <div className="msg-time">{formatTime(msg.time)}</div>
                </div>
              </div>
            );
          })}
          {isThinking && (
            <div className="msg">
              <div className="msg-avatar">J</div>
              <div className="thinking"><span/><span/><span/></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="input-area">
          <div className="input-prefix">&gt;_</div>
          <input
            ref={inputRef}
            className="msg-input"
            placeholder={status === "online" ? "Give Jarvis a command..." : "Connecting to Jarvis server..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={status !== "online"}
            autoFocus
          />
          <button className={`mic-btn ${recording ? "recording" : ""}`} onClick={toggleVoice} title="Voice input">
            🎙
          </button>
          <button className={`mic-btn ${ttsEnabled ? "active" : ""}`} onClick={() => setTtsEnabled(!ttsEnabled)} title="Toggle Voice Output" style={{ borderRight: "none", color: ttsEnabled ? "var(--cyan)" : "var(--text-dim)" }}>
            🔊
          </button>
          <button className="send-btn" onClick={sendMessage} disabled={status !== "online"} title="Send">
            ⌁
          </button>
        </div>

        {/* Footer */}
        <div className="footer">
          <span>BIKKHA © 2025 · JARVIS v1.0</span>
          <span>ENTER to send · 🎙 for voice</span>
        </div>
      </div>
    </>
  );
}
