const API_BASE = "http://127.0.0.1:5000/api";

const ApiService = {
    async fetchSessions() {
        const response = await fetch(`${API_BASE}/sessions`);
        return response.json();
    },

    async createSession(mode, title = "New Conversation") {
        const response = await fetch(`${API_BASE}/sessions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, title })
        });
        return response.json();
    },

    async deleteSession(sessionId) {
        const response = await fetch(`${API_BASE}/sessions/${sessionId}`, {
            method: "DELETE"
        });
        return response.json();
    },

    async fetchMessages(sessionId) {
        const response = await fetch(`${API_BASE}/sessions/${sessionId}/messages`);
        return response.json();
    },

    async sendChatMessage(sessionId, mode, message, file, onChunk) {
        const formData = new FormData();
        formData.append("session_id", sessionId);
        formData.append("mode", mode);
        formData.append("message", message);
        if (file) {
            formData.append("file", file);
        }

        const response = await fetch(`${API_BASE}/chat`, {
            method: "POST",
            body: formData
        });

        if (!response.ok) throw new Error("Network response error");

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            onChunk(chunk);
        }
    }
};