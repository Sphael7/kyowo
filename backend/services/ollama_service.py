import requests
import json
from backend.config import OLLAMA_API_URL, OLLAMA_MODEL
from backend.prompts.explorer_prompt import SYSTEM_PROMPT as EXPLORER_SYSTEM
from backend.prompts.professor_prompt import SYSTEM_PROMPT as PROFESSOR_SYSTEM

def generate_llm_stream(prompt, mode, history=None):
    system_instruction = PROFESSOR_SYSTEM if mode == "reviewer" else EXPLORER_SYSTEM
    
    full_prompt = f"System: {system_instruction}\n\n"
    
    if history:
        for msg in history:
            full_prompt += f"{msg['role'].capitalize()}: {msg['content']}\n"
            
    full_prompt += f"User: {prompt}\nAssistant:"

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": full_prompt,
        "stream": True
    }

    response = requests.post(OLLAMA_API_URL, json=payload, stream=True)
    response.raise_for_status()

    for line in response.iter_lines():
        if line:
            decoded_line = line.decode('utf-8')
            json_data = json.loads(decoded_line)
            yield json_data.get("response", "")