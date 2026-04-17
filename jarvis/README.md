# 🤖 JARVIS — Personal AI Agent
**Built by BIKKHA**

A production-ready personal AI assistant that runs on your PC and takes commands from any device on your network — phone, tablet, or another computer.

---

## Architecture

```
Your Phone / Browser (any device)
        ↓  HTTP/WebSocket over WiFi
  React UI (Vite)  ←→  FastAPI Agent Server (Python)
                              ↓
                        Claude API (brain)
                        Shell Commands
                        File System
                        Web Search
                        Reminders
```

---

## Features

| Feature | Description |
|---|---|
| 💬 Chat | Real-time AI chat via WebSocket |
| 🖥️ Shell Control | Run any command on your PC |
| 🌐 Web Search | DuckDuckGo search |
| 📂 File I/O | Read & write files |
| 🔔 Reminders | Scheduled alerts |
| 🎙️ Voice Input | Browser Web Speech API |
| 📊 System Info | CPU, RAM, disk, processes |
| 📱 Mobile Ready | Access from phone browser |

---

## Setup

### 1. Clone / Extract Project

```
jarvis/
├── server/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
└── client/
    ├── src/
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

### 2. Backend Setup (Python Server)

```bash
cd jarvis/server

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Linux/Mac)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env
# Edit .env and add your Anthropic API key
```

**Edit `.env`:**
```
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

**Get your API key:** https://console.anthropic.com/

**Run the server:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

You should see: `INFO: Uvicorn running on http://0.0.0.0:8000`

---

### 3. Frontend Setup (React Client)

```bash
cd jarvis/client

# Install dependencies
npm install

# Run dev server (accessible from any device on network)
npm run dev
```

You should see: `Local: http://localhost:5173`  
And: `Network: http://192.168.x.x:5173` ← Use this on your phone!

---

### 4. Access from Phone

1. Make sure your phone is on the **same WiFi** as your PC
2. Open the `Network:` URL shown in your terminal on your phone browser
3. That's it — JARVIS is now accessible from your phone!

---

## Access from Anywhere (Internet)

To control your PC from outside your home network, use **ngrok**:

```bash
# Install ngrok: https://ngrok.com/download
ngrok http 5173
```

This gives you a public URL like `https://abc123.ngrok.io` that works from anywhere.

---

## Example Commands

Try these in the chat:

- `"Open YouTube in my browser"`
- `"What files are in my Downloads folder?"`
- `"Show my PC's RAM and CPU usage"`
- `"Create a file called todo.txt with my grocery list"`
- `"Search the web for today's weather in Kathmandu"`
- `"Set a reminder for 6 PM: Go to gym"`
- `"Run the script at C:/projects/myscript.py"`
- `"What processes are running on my PC?"`

---

## Project Structure

```
server/main.py          — FastAPI WebSocket server + Claude agent loop
server/requirements.txt — Python dependencies
client/src/App.jsx      — React UI with HUD design
client/src/main.jsx     — React entry point
client/index.html       — HTML shell
client/vite.config.js   — Vite config (host: 0.0.0.0 for LAN access)
```

---

## Tech Stack

- **Agent Server:** Python, FastAPI, WebSockets, APScheduler
- **AI Brain:** Anthropic Claude (claude-sonnet-4) with Tool Use
- **Frontend:** React 18, Vite
- **System Control:** Python subprocess, psutil
- **Web Search:** DuckDuckGo API
- **Voice:** Web Speech API (browser-native)

---

## Built by BIKKHA · TU BCA 6th Semester · Kathmandu, Nepal
