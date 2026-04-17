import asyncio
import json
import os
import pygame
import speech_recognition as sr
import edge_tts
import websockets
from pathlib import Path

# --- Configuration ---
WS_URL = "ws://localhost:8000/ws"
WAKE_WORD = "jarvis"
VOICE = "en-GB-RyanNeural"  # Professional British male voice
TEMP_AUDIO = "output.mp3"

# Initialize Pygame for audio playback
pygame.mixer.init()

async def speak(text):
    """Convert text to speech and play it."""
    print(f"JARVIS: {text}")
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(TEMP_AUDIO)
    
    pygame.mixer.music.load(TEMP_AUDIO)
    pygame.mixer.music.play()
    while pygame.mixer.music.get_busy():
        await asyncio.sleep(0.1)
    pygame.mixer.music.unload()
    if os.path.exists(TEMP_AUDIO):
        os.remove(TEMP_AUDIO)

def listen():
    """Listen for audio and convert to text using Google Speech Recognition."""
    r = sr.Recognizer()
    with sr.Microphone() as source:
        r.adjust_for_ambient_noise(source, duration=0.5)
        print("\n[Listening...]")
        try:
            audio = r.listen(source, timeout=10, phrase_time_limit=10)
            print("[Processing...]")
            text = r.recognize_google(audio)
            return text.lower()
        except sr.UnknownValueError:
            # Silently ignore if it didn't understand anything
            return None
        except sr.WaitTimeoutError:
            return None
        except Exception as e:
            print(f"System Error: {e}")
            return None

async def voice_client():
    """Main loop for the voice client."""
    print(f"--- JARVIS Voice Client Active (Wake Word: '{WAKE_WORD}') ---")
    
    try:
        async with websockets.connect(WS_URL) as ws:
            # Wait for system online message
            msg = await ws.recv()
            print(f"Status: {json.loads(msg)['content']}")
            
            await speak("Welcome back, Sir. How can I assist you today?")

            while True:
                # 1. Listen for Wake Word or direct command
                # For simplicity, we'll use a single listen step. 
                # In a more advanced version, we'd have a lightweight wake-word engine.
                user_input = listen()
                
                if not user_input:
                    continue
                
                print(f"You: {user_input}")

                if user_input:
                    # Check for wake word, but allow direct commands for now
                    command = user_input.replace(WAKE_WORD, "").strip() if WAKE_WORD in user_input else user_input
                    
                    print(f"Sending to JARVIS: {command}")

                    # 2. Send to Server via WebSocket
                    await ws.send(json.dumps({"message": command}))
                    
                    # 3. Handle streamed responses
                    full_response = ""
                    while True:
                        resp_data = json.loads(await ws.recv())
                        
                        if resp_data["type"] == "text":
                            full_response += resp_data["content"]
                        
                        elif resp_data["type"] == "tool_call":
                            # Jarvis is doing something, let the user know
                            await speak(f"Executing {resp_data['tool']}, Sir.")
                        
                        elif resp_data["type"] == "done":
                            # Speak the final accumulated response
                            if full_response:
                                await speak(full_response)
                            break
                        
                        elif resp_data["type"] == "error":
                            await speak(f"I'm sorry Sir, I encountered an error: {resp_data['content']}")
                            break

    except Exception as e:
        print(f"Connection Error: {e}")
        await asyncio.sleep(5)

if __name__ == "__main__":
    asyncio.run(voice_client())
