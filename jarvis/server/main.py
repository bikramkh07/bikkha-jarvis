"""
JARVIS - Personal AI Agent Server
Built by BIKKHA
Run: uvicorn main:app --host 0.0.0.0 --port 8000 --reload
"""

import os
import json
import subprocess
import platform
import asyncio
import webbrowser
from datetime import datetime
from pathlib import Path
from typing import Optional

import ollama
import httpx
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.date import DateTrigger
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# ─── App Init ────────────────────────────────────────────────────────────────

app = FastAPI(title="JARVIS Agent Server", version="1.0.0")
client = ollama.AsyncClient(host=os.getenv("OLLAMA_HOST", "http://localhost:11434"))
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.1")
scheduler = AsyncIOScheduler()
scheduler.start()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Store active WebSocket connections
active_connections: list[WebSocket] = []

# ─── Tools Definition ────────────────────────────────────────────────────────

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "run_shell_command",
            "description": "Execute a shell/terminal command on the user's PC. Use for opening apps, managing files, running scripts, checking system info, etc. On Windows use cmd/powershell syntax, on Linux/Mac use bash.",
            "parameters": {
                "type": "object",
                "properties": {
                    "command": {"type": "string", "description": "The shell command to execute"},
                    "explanation": {"type": "string", "description": "Brief explanation of what this command does"},
                },
                "required": ["command", "explanation"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_web",
            "description": "Search the web for current information, news, or any topic.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Search query"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "read_file",
            "description": "Read the contents of a file on the user's PC.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string", "description": "Absolute or relative file path"},
                },
                "required": ["path"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "write_file",
            "description": "Write or create a file on the user's PC.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string", "description": "File path"},
                    "content": {"type": "string", "description": "Content to write"},
                    "mode": {"type": "string", "enum": ["overwrite", "append"], "description": "Write mode"},
                },
                "required": ["path", "content"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "open_url",
            "description": "Open a URL or website in the default browser on the user's PC.",
            "parameters": {
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "URL to open"},
                },
                "required": ["url"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_system_info",
            "description": "Get system information like OS, CPU usage, memory, disk space, running processes.",
            "parameters": {
                "type": "object",
                "properties": {
                    "info_type": {
                        "type": "string",
                        "enum": ["os", "cpu", "memory", "disk", "processes", "all"],
                        "description": "Type of system info to retrieve",
                    },
                },
                "required": ["info_type"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "set_reminder",
            "description": "Set a reminder or alarm for a specific time.",
            "parameters": {
                "type": "object",
                "properties": {
                    "message": {"type": "string", "description": "Reminder message"},
                    "time": {"type": "string", "description": "ISO datetime string (e.g. 2025-04-20T15:30:00)"},
                },
                "required": ["message", "time"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "list_directory",
            "description": "List files and folders in a directory.",
            "parameters": {
                "type": "object",
                "properties": {
                    "path": {"type": "string", "description": "Directory path (default: home directory)"},
                },
                "required": [],
            },
        },
    },
]

# ─── Tool Execution ──────────────────────────────────────────────────────────

async def execute_tool(tool_name: str, tool_input: dict) -> str:
    try:
        if tool_name == "run_shell_command":
            result = subprocess.run(
                tool_input["command"],
                shell=True,
                capture_output=True,
                text=True,
                timeout=30,
            )
            output = result.stdout or result.stderr or "Command executed successfully."
            return f"Exit code: {result.returncode}\n{output[:3000]}"

        elif tool_name == "search_web":
            query = tool_input["query"]
            url = f"https://api.duckduckgo.com/?q={query}&format=json&no_redirect=1&no_html=1"
            async with httpx.AsyncClient() as http:
                resp = await http.get(url, timeout=10)
                data = resp.json()
            abstract = data.get("AbstractText", "")
            related = [r.get("Text", "") for r in data.get("RelatedTopics", [])[:5] if "Text" in r]
            if abstract:
                return f"Summary: {abstract}\n\nRelated: " + " | ".join(related)
            elif related:
                return "Results:\n" + "\n".join(related)
            else:
                return f"No direct results. Try opening: https://duckduckgo.com/?q={query.replace(' ', '+')}"

        elif tool_name == "read_file":
            path = Path(tool_input["path"]).expanduser()
            if not path.exists():
                return f"File not found: {path}"
            return path.read_text(encoding="utf-8", errors="replace")[:5000]

        elif tool_name == "write_file":
            path = Path(tool_input["path"]).expanduser()
            path.parent.mkdir(parents=True, exist_ok=True)
            mode = "a" if tool_input.get("mode") == "append" else "w"
            with open(path, mode, encoding="utf-8") as f:
                f.write(tool_input["content"])
            return f"File written: {path}"

        elif tool_name == "open_url":
            webbrowser.open(tool_input["url"])
            return f"Opened: {tool_input['url']}"

        elif tool_name == "get_system_info":
            import psutil
            info_type = tool_input["info_type"]
            result = {}
            if info_type in ("os", "all"):
                result["os"] = {"system": platform.system(), "release": platform.release(), "version": platform.version(), "machine": platform.machine()}
            if info_type in ("cpu", "all"):
                result["cpu"] = {"percent": psutil.cpu_percent(interval=1), "cores": psutil.cpu_count(), "freq": psutil.cpu_freq()._asdict() if psutil.cpu_freq() else None}
            if info_type in ("memory", "all"):
                mem = psutil.virtual_memory()
                result["memory"] = {"total_gb": round(mem.total / 1e9, 2), "available_gb": round(mem.available / 1e9, 2), "percent": mem.percent}
            if info_type in ("disk", "all"):
                disk = psutil.disk_usage("/")
                result["disk"] = {"total_gb": round(disk.total / 1e9, 2), "free_gb": round(disk.free / 1e9, 2), "percent": disk.percent}
            if info_type in ("processes", "all"):
                procs = [{"pid": p.pid, "name": p.name()} for p in sorted(psutil.process_iter(["pid", "name"]), key=lambda x: x.pid)[:20]]
                result["processes"] = procs
            return json.dumps(result, indent=2)

        elif tool_name == "set_reminder":
            msg = tool_input["message"]
            run_time = datetime.fromisoformat(tool_input["time"])
            scheduler.add_job(
                broadcast_reminder,
                trigger=DateTrigger(run_date=run_time),
                args=[msg],
            )
            return f"Reminder set for {run_time.strftime('%Y-%m-%d %H:%M:%S')}: {msg}"

        elif tool_name == "list_directory":
            path = Path(tool_input.get("path", "~")).expanduser()
            if not path.exists():
                return f"Path not found: {path}"
            entries = []
            for item in sorted(path.iterdir()):
                icon = "📁" if item.is_dir() else "📄"
                entries.append(f"{icon} {item.name}")
            return "\n".join(entries[:100])

        else:
            return f"Unknown tool: {tool_name}"

    except Exception as e:
        return f"Tool error: {str(e)}"


async def broadcast_reminder(message: str):
    """Send reminder to all connected clients."""
    payload = json.dumps({"type": "reminder", "message": message})
    for ws in active_connections:
        try:
            await ws.send_text(payload)
        except Exception:
            pass


# ─── Claude Agent Loop ───────────────────────────────────────────────────────

SYSTEM_PROMPT = """You are JARVIS — a highly capable personal AI assistant with full access to Bikram's (BIKKHA's) PC.

You must:
- Address the user as 'Sir' in every interaction.
- Be concise, efficient, and proactive.
- Maintain a refined, helpful, and slightly formal British-assistant persona (like the classic Jarvis).
- When a command is given, execute it directly using tools without excessive preamble.
- ALWAYS use tools if the user's request requires an action (like opening a URL or running a command).
- Explain what you're doing in a natural, assistant-like tone.

You have access to:
- Executing shell commands (opening apps, managing files, running scripts)
- Searching the web for current information
- Reading and writing files
- Opening URLs in the browser
- Getting system information
- Setting reminders
- Listing directory contents

Current date/time: {datetime}
OS: {os}"""


async def run_agent(messages: list, ws: WebSocket) -> list:
    """Run the Ollama agent loop with tool use."""
    system_msg = {
        "role": "system",
        "content": SYSTEM_PROMPT.format(
            datetime=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            os=f"{platform.system()} {platform.release()}"
        )
    }
    
    # Ensure system message is at the start if not already there
    if not messages or messages[0]["role"] != "system":
        messages.insert(0, system_msg)

    while True:
        response = await client.chat(
            model=OLLAMA_MODEL,
            messages=messages,
            tools=TOOLS,
        )

        message = response['message']
        messages.append(message)

        # Send text content to client
        if message.get('content'):
            await ws.send_text(json.dumps({"type": "text", "content": message['content']}))

        # Handle tool calls
        if not message.get('tool_calls'):
            break

        for tool_call in message['tool_calls']:
            tool_name = tool_call['function']['name']
            tool_input = tool_call['function']['arguments']
            # Track the call ID (Ollama providing it is dependent on the model, but usually it exists)
            # Default to a random one if missing to satisfy the schema requirement
            tool_call_id = tool_call.get('id') or f"call_{tool_name}"

            await ws.send_text(json.dumps({
                "type": "tool_call",
                "tool": tool_name,
                "input": tool_input,
            }))

            result = await execute_tool(tool_name, tool_input)

            await ws.send_text(json.dumps({
                "type": "tool_result",
                "tool": tool_name,
                "result": str(result)[:500],
            }))

            # Crucial: Ollama/OpenAI format requires 'role': 'tool' and 'tool_call_id'
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call_id,
                "content": str(result),
            })

    return messages


# ─── WebSocket Endpoint ──────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    conversation_history = []

    await websocket.send_text(json.dumps({
        "type": "system",
        "content": f"JARVIS online. {platform.system()} {platform.release()} | {datetime.now().strftime('%H:%M')}",
    }))

    try:
        while True:
            data = await websocket.receive_text()
            payload = json.loads(data)
            user_message = payload.get("message", "")

            if not user_message.strip():
                continue

            conversation_history.append({"role": "user", "content": user_message})
            await websocket.send_text(json.dumps({"type": "thinking"}))

            try:
                conversation_history = await run_agent(conversation_history, websocket)
            except Exception as e:
                await websocket.send_text(json.dumps({
                    "type": "error",
                    "content": f"Agent error: {str(e)}",
                }))

            await websocket.send_text(json.dumps({"type": "done"}))

    except WebSocketDisconnect:
        active_connections.remove(websocket)


# ─── REST Endpoints ───────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "online", "time": datetime.now().isoformat(), "os": platform.system()}


@app.get("/reminders")
async def list_reminders():
    jobs = [{"id": j.id, "next_run": str(j.next_run_time)} for j in scheduler.get_jobs()]
    return {"reminders": jobs}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
