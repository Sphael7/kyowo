let currentSessionId = null;
let currentMode = "explorer";
let selectedFile = null;

document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

async function initApp() {
    setupEventListeners();
    const sessions = await ApiService.fetchSessions();
    if (sessions.length > 0) {
        await loadSession(sessions[0].id);
    } else {
        await startNewSession();
    }
}

function setupEventListeners() {
    document.getElementById("mode-explorer").addEventListener("click", () => setMode("explorer"));
    document.getElementById("mode-reviewer").addEventListener("click", () => setMode("reviewer"));
    document.getElementById("new-chat-btn").addEventListener("click", startNewSession);
    
    const input = document.getElementById("chat-input");
    input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    input.addEventListener("input", function() {
        this.style.height = "auto";
        this.style.height = (this.scrollHeight) + "px";
    });

    document.getElementById("send-btn").addEventListener("click", handleSend);
    
    const fileInput = document.getElementById("file-input");
    document.getElementById("attach-btn").addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            selectedFile = e.target.files[0];
            UiService.showFilePreview(selectedFile.name, () => {
                selectedFile = null;
                UiService.hideFilePreview();
            });
        }
    });
}

async function setMode(mode) {
    currentMode = mode;
    document.getElementById("mode-explorer").classList.toggle("active", mode === "explorer");
    document.getElementById("mode-reviewer").classList.toggle("active", mode === "reviewer");
    await startNewSession();
}

async function refreshHistory() {
    try {
        const sessions = await ApiService.fetchSessions();
        UiService.renderHistory(sessions, currentSessionId, loadSession, handleEstimateDelete);
    } catch (e) {
        console.error(e);
    }
}

async function startNewSession() {
    try {
        const title = currentMode === "explorer" ? "Exploration Session" : "Review Session";
        const session = await ApiService.createSession(currentMode, title);
        currentSessionId = session.session_id;
        UiService.clearChatArea();
        selectedFile = null;
        UiService.hideFilePreview();
        await refreshHistory();
    } catch (e) {
        console.error(e);
    }
}

async function loadSession(sessionId) {
    try {
        currentSessionId = sessionId;
        UiService.clearChatArea();
        const messages = await ApiService.fetchMessages(sessionId);
        
        const sessions = await ApiService.fetchSessions();
        const activeSession = sessions.find(s => s.id === sessionId);
        if (activeSession) {
            currentMode = activeSession.mode;
            document.getElementById("mode-explorer").classList.toggle("active", currentMode === "explorer");
            document.getElementById("mode-reviewer").classList.toggle("active", currentMode === "reviewer");
        }

        messages.forEach(msg => {
            UiService.appendMessage(msg.role, msg.content, currentMode);
        });
        
        UiService.renderHistory(sessions, currentSessionId, loadSession, handleEstimateDelete);
    } catch (e) {
        console.error(e);
    }
}

async function handleEstimateDelete(sessionId) {
    try {
        await ApiService.deleteSession(sessionId);
        if (currentSessionId === sessionId) {
            currentSessionId = null;
            const sessions = await ApiService.fetchSessions();
            if (sessions.length > 0) {
                await loadSession(sessions[0].id);
            } else {
                await startNewSession();
            }
        } else {
            await refreshHistory();
        }
    } catch (e) {
        console.error(e);
    }
}

async function handleSend() {
    const inputEl = document.getElementById("chat-input");
    const message = inputEl.value.trim();
    if (!message && !selectedFile) return;

    inputEl.value = "";
    inputEl.style.height = "auto";

    let displayMessage = message;
    if (selectedFile && !message) {
        displayMessage = `Analyzed Document: ${selectedFile.name}`;
    }

    UiService.appendMessage("user", displayMessage, currentMode);
    
    const responseBodyEl = UiService.appendMessage("assistant", "", currentMode);
    let completeResponse = "";

    const fileToSend = selectedFile;
    selectedFile = null;
    UiService.hideFilePreview();

    try {
        await ApiService.sendChatMessage(currentSessionId, currentMode, message, fileToSend, (chunk) => {
            completeResponse += chunk;
            responseBodyEl.innerHTML = UiService.formatMarkdown(completeResponse);
            
            const chatArea = document.getElementById("chat-area");
            chatArea.scrollTop = chatArea.scrollHeight;
        });
    } catch (e) {
        responseBodyEl.textContent = "Error communicating with server.";
    }
}