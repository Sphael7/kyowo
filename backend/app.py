import os
import uuid
from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS
from werkzeug.utils import secure_filename
from backend.config import UPLOAD_DIR, ALLOWED_EXTENSIONS
from backend.database import (
    init_db, create_session, get_all_sessions, 
    delete_session, add_message, get_session_messages
)
from backend.services.document_service import process_uploaded_document
from backend.services.ollama_service import generate_llm_stream

app = Flask(__name__)
CORS(app)

init_db()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route("/api/sessions", methods=["GET"])
def list_sessions():
    return jsonify(get_all_sessions())

@app.route("/api/sessions", methods=["POST"])
def new_session():
    data = request.json or {}
    session_id = str(uuid.uuid4())
    mode = data.get("mode", "explorer")
    title = data.get("title", "New Conversation")
    create_session(session_id, title, mode)
    return jsonify({"session_id": session_id, "title": title, "mode": mode})

@app.route("/api/sessions/<session_id>", methods=["DELETE"])
def remove_session(session_id):
    delete_session(session_id)
    return jsonify({"status": "success"})

@app.route("/api/sessions/<session_id>/messages", methods=["GET"])
def list_messages(session_id):
    return jsonify(get_session_messages(session_id))

@app.route("/api/chat", methods=["POST"])
def chat():
    session_id = request.form.get("session_id")
    mode = request.form.get("mode", "explorer")
    user_message = request.form.get("message", "")
    
    if not session_id:
        return jsonify({"error": "Missing session_id"}), 400

    document_context = ""
    if "file" in request.files:
        file = request.files["file"]
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{filename}")
            file.save(file_path)
            
            try:
                document_context = process_uploaded_document(file_path)
            finally:
                if os.path.exists(file_path):
                    os.remove(file_path)

    if document_context:
        user_message = f"[Uploaded Document Content]:\n{document_context}\n\n[User Request]:\n{user_message}"

    add_message(session_id, "user", user_message)
    history = get_session_messages(session_id)[:-1]

    def generate():
        complete_response = ""
        for chunk in generate_llm_stream(user_message, mode, history):
            complete_response += chunk
            yield chunk
        add_message(session_id, "assistant", complete_response)

    return Response(stream_with_context(generate()), mimetype="text/plain")

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)