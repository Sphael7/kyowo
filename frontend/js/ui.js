const UiService = {
    renderHistory(sessions, currentSessionId, onSelect, onDelete) {
        const list = document.getElementById("history-list");
        list.innerHTML = "";
        
        sessions.forEach(session => {
            const item = document.createElement("div");
            item.className = `history-item ${session.id === currentSessionId ? 'active' : ''}`;
            
            const titleSpan = document.createElement("span");
            titleSpan.textContent = session.title;
            
            item.addEventListener("click", () => onSelect(session.id));

            const delBtn = document.createElement("button");
            delBtn.className = "delete-hist-btn";
            delBtn.innerHTML = "&times;";
            delBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                onDelete(session.id);
            });

            item.appendChild(titleSpan);
            item.appendChild(delBtn);
            list.appendChild(item);
        });
    },

    formatMarkdown(text) {
        let clean = text
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^\s*\n\*/gim, '<ul>\n*')
            .replace(/^-\s(.*$)/gim, '<li>$1</li>')
            .replace(/^\*\s(.*$)/gim, '<li>$1</li>')
            .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/gim, '<em>$1</em>')
            .replace(/\n/gim, '<br>');
        return clean;
    },

    appendMessage(role, content, mode) {
        const chatArea = document.getElementById("chat-area");
        const welcome = chatArea.querySelector(".welcome-screen");
        if (welcome) welcome.remove();

        const row = document.createElement("div");
        row.className = `chat-row ${role} ${mode === 'reviewer' ? 'reviewer-mode' : ''}`;

        const wrapper = document.createElement("div");
        wrapper.className = "chat-wrapper";

        const label = document.createElement("div");
        label.className = "chat-role";
        label.innerHTML = role === "user" ? "You" : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a10 10 0 1 0 10 10H12V2z"></path><path d="M12 12L2.1 14.8a10 10 0 0 0 16.7 5.1L12 12z"></path></svg> Kyowo`;

        const body = document.createElement("div");
        body.className = "chat-body";
        body.innerHTML = this.formatMarkdown(content);

        wrapper.appendChild(label);
        wrapper.appendChild(body);
        row.appendChild(wrapper);
        chatArea.appendChild(row);
        chatArea.scrollTop = chatArea.scrollHeight;

        return body;
    },

    clearChatArea() {
        document.getElementById("chat-area").innerHTML = `
            <div class="welcome-screen">
                <h2>How can Kyowo assist your research today?</h2>
                <p>Switch modes above to either deep-read documents or get critical, objective peer reviews.</p>
            </div>
        `;
    },

    showFilePreview(name, onRemove) {
        const preview = document.getElementById("file-preview");
        document.getElementById("file-name").textContent = name;
        preview.classList.remove("hidden");
        document.getElementById("remove-file-btn").onclick = onRemove;
    },

    hideFilePreview() {
        document.getElementById("file-preview").classList.add("hidden");
        document.getElementById("file-input").value = "";
    }
};