const chat = document.getElementById("chat");
const taskInput = document.getElementById("taskInput");
const projectPath = document.getElementById("projectPath");
const sendButton = document.getElementById("sendButton");
const status = document.getElementById("status");
const newTaskButton = document.getElementById("newTaskButton");

async function checkServer() {
    try {
        const response = await fetch("/api/health");

        if (!response.ok) {
            throw new Error("Server unavailable");
        }

        status.textContent = "Online";
    } catch {
        status.textContent = "Offline";
    }
}

function addMessage(text, type) {
    const message = document.createElement("div");

    message.className =
        type === "user"
            ? "message user-message"
            : "message agent-message";

    message.textContent = text;

    chat.appendChild(message);
    chat.scrollTop = chat.scrollHeight;
}

async function sendTask() {
    const task = taskInput.value.trim();
    const path = projectPath.value.trim();

    if (!task) {
        return;
    }

    if (!path) {
        addMessage(
            "Please enter a project path.",
            "agent"
        );
        return;
    }

    addMessage(task, "user");

    taskInput.value = "";
    sendButton.disabled = true;
    sendButton.textContent = "Working...";

    try {
        const response = await fetch("/api/agent", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                task,
                projectPath: path
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Request failed."
            );
        }

        const result =
            typeof data.result === "string"
                ? data.result
                : JSON.stringify(
                    data.result,
                    null,
                    2
                );

        addMessage(result, "agent");

    } catch (error) {
        addMessage(
            `Error: ${error.message}`,
            "agent"
        );
    } finally {
        sendButton.disabled = false;
        sendButton.textContent = "Send";
    }
}

sendButton.addEventListener(
    "click",
    sendTask
);

taskInput.addEventListener(
    "keydown",
    (event) => {
        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {
            event.preventDefault();
            sendTask();
        }
    }
);

newTaskButton.addEventListener(
    "click",
    () => {
        chat.innerHTML = `
            <div class="welcome">
                <h2>What can I help you build?</h2>
                <p>
                    Ask the AI Software Engineer to
                    analyze, inspect, test, or work on
                    your project.
                </p>
            </div>
        `;

        taskInput.value = "";
        taskInput.focus();
    }
);

checkServer();