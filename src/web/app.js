
"use strict";

/* =========================================================
   AI SOFTWARE ENGINEER — PREMIUM FRONTEND
   ========================================================= */

/* DOM elements */
const chat = document.getElementById("chat");
const taskInput = document.getElementById("taskInput");
const sendButton = document.getElementById("sendButton");
const status = document.getElementById("status");
const newTaskButton = document.getElementById("newTaskButton");

/* Settings */
const settingsButton = document.getElementById("settingsButton");
const settingsPanel = document.getElementById("settingsPanel");
const closeSettings = document.getElementById("closeSettings");
const themeSelect = document.getElementById("themeSelect");
const modelSelect = document.getElementById("modelSelect");
const notificationsToggle = document.getElementById("notificationsToggle");
const autonomousToggle = document.getElementById("autonomousToggle");
const autoTestsToggle = document.getElementById("autoTestsToggle");
const clearChatButton = document.getElementById("clearChatButton");
const clearDataButton = document.getElementById("clearDataButton");

/* Account */
const accountButton = document.getElementById("accountButton");
const accountModal = document.getElementById("accountModal");
const closeAccountModal = document.getElementById("closeAccountModal");
const loginButton = document.getElementById("loginButton");
const signupButton = document.getElementById("signupButton");
const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const emailAuthButton = document.getElementById("emailAuthButton");
const googleAuthButton = document.getElementById("googleAuthButton");
const githubAuthButton = document.getElementById("githubAuthButton");
const authSwitchText = document.getElementById("authSwitchText");
const authSwitchButton = document.getElementById("authSwitchButton");
const accountName = document.getElementById("accountName");
const accountEmail = document.getElementById("accountEmail");
const sidebarAccountName = document.getElementById("sidebarAccountName");
const sidebarAccountEmail = document.getElementById("sidebarAccountEmail");
const sidebarAccountIcon = document.querySelector(".account-button-icon");

/* Profile menu */
const profileMenu = document.getElementById("profileMenu");
const profileMenuAvatar = document.getElementById("profileMenuAvatar");
const profileMenuName = document.getElementById("profileMenuName");
const profileMenuEmail = document.getElementById("profileMenuEmail");
const profileButton = document.getElementById("profileButton");
const profileSettingsButton = document.getElementById("profileSettingsButton");
const profileLogoutButton = document.getElementById("profileLogoutButton");

/* Profile modal */
const profileModal = document.getElementById("profileModal");
const closeProfileModal = document.getElementById("closeProfileModal");
const profileModalAvatar = document.getElementById("profileModalAvatar");
const profileModalName = document.getElementById("profileModalName");
const profileModalEmail = document.getElementById("profileModalEmail");
const profileDetailName = document.getElementById("profileDetailName");
const profileDetailEmail = document.getElementById("profileDetailEmail");
const profileDetailStatus = document.getElementById("profileDetailStatus");
const profileDetailCreated = document.getElementById("profileDetailCreated");
const profileModalLogoutButton = document.getElementById("profileModalLogoutButton");

let authMode = "login";

/* =========================================================
   SMALL UTILITIES
   ========================================================= */

function closeProfileMenu() {
    profileMenu?.classList.remove("open");
}

function openSettings() {
    settingsPanel?.classList.add("open");
}

function closeSettingsPanel() {
    settingsPanel?.classList.remove("open");
}

function openAccountModal() {
    accountModal?.classList.add("open");
}

function closeAccountModalPanel() {
    accountModal?.classList.remove("open");
}

function openProfileModal() {
    updateProfileModal();
    profileModal?.classList.add("open");
}

function closeProfileModalPanel() {
    profileModal?.classList.remove("open");
}

function getStoredAuth() {
    const token = localStorage.getItem("authToken");
    const user = localStorage.getItem("authUser");

    if (!token || !user) return null;

    try {
        return { token, user: JSON.parse(user) };
    } catch {
        localStorage.removeItem("authToken");
        localStorage.removeItem("authUser");
        return null;
    }
}

function getUserInitials(name) {
    const cleanName = typeof name === "string" ? name.trim() : "";

    if (!cleanName) return "👤";

    const parts = cleanName.split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMemberSince(createdAt) {
    if (!createdAt) return "—";

    const date = new Date(createdAt);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
}

/* =========================================================
   SERVER STATUS
   ========================================================= */

async function checkServer() {
    try {
        const response = await fetch("/api/health");

        if (!response.ok) {
            throw new Error("Server unavailable");
        }

        if (status) {
            status.textContent = "Online";
            status.classList.remove("offline");
            status.classList.add("online");
        }
    } catch {
        if (status) {
            status.textContent = "Offline";
            status.classList.remove("online");
            status.classList.add("offline");
        }
    }
}

/* =========================================================
   CHAT
   ========================================================= */

function addMessage(text, type) {
    if (!chat) return;

    const message = document.createElement("div");

    message.className =
        type === "user"
            ? "message user-message"
            : "message agent-message";

    message.textContent = String(text);
    message.setAttribute("role", "article");
    message.classList.add("message-enter");

    chat.appendChild(message);
    chat.scrollTop = chat.scrollHeight;
}

function clearChat() {
    if (!chat) return;

    chat.innerHTML = `
        <div class="welcome">
            <h2>What can I help you build?</h2>
            <p>
                Ask the AI Software Engineer to analyze, inspect,
                test, or work on your project.
            </p>
        </div>
    `;

    if (taskInput) {
        taskInput.value = "";
        taskInput.focus();
    }
}

/* =========================================================
   SEND TASK TO BACKEND
   ========================================================= */

async function sendTask() {
    const task = taskInput?.value.trim();

    if (!task) {
        taskInput?.focus();
        return;
    }

    const auth = getStoredAuth();

    if (!auth?.token) {
        addMessage(
            "Please log in before using the AI Software Engineer.",
            "agent"
        );

        setAuthMode("login");
        openAccountModal();
        return;
    }

    addMessage(task, "user");

    if (taskInput) taskInput.value = "";

    if (sendButton) {
        sendButton.disabled = true;
        sendButton.textContent = "Working...";
        sendButton.classList.add("is-loading");
    }

    try {
        const response = await fetch("/api/agent", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${auth.token}`
            },
            body: JSON.stringify({
                task
            })
        });

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (response.status === 401) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");

            updateAccountUI();
            updateProfileMenu();
            updateProfileModal();

            addMessage(
                "Your session has expired. Please log in again.",
                "agent"
            );

            setAuthMode("login");
            openAccountModal();
            return;
        }

        if (!response.ok) {
            throw new Error(data.error || "Request failed.");
        }

        const result =
            typeof data.result === "string"
                ? data.result
                : JSON.stringify(data.result, null, 2);

        addMessage(result, "agent");

        if (notificationsToggle?.checked) {
            showNotification("Task completed");
        }
    } catch (error) {
        addMessage(
            `Error: ${
                error instanceof Error
                    ? error.message
                    : "An unexpected error occurred."
            }`,
            "agent"
        );
    } finally {
        if (sendButton) {
            sendButton.disabled = false;
            sendButton.textContent = "Send";
            sendButton.classList.remove("is-loading");
        }

        taskInput?.focus();
    }
}

/* =========================================================
   NOTIFICATIONS
   ========================================================= */

function showNotification(message) {
    if (
        "Notification" in window &&
        Notification.permission === "granted"
    ) {
        new Notification("AI Software Engineer", {
            body: message
        });
    }
}

/* =========================================================
   THEME AND SETTINGS
   ========================================================= */

function applyTheme(theme) {
    document.body.classList.toggle("light-theme", theme === "light");
    localStorage.setItem("theme", theme);
}

function loadSettings() {
    const savedTheme = localStorage.getItem("theme") || "dark";
    const savedModel = localStorage.getItem("model") || "gemini";
    const savedNotifications = localStorage.getItem("notifications");
    const savedAutonomous = localStorage.getItem("autonomous");
    const savedAutoTests = localStorage.getItem("autoTests");

    if (themeSelect) themeSelect.value = savedTheme;
    if (modelSelect) modelSelect.value = savedModel;

    applyTheme(savedTheme);

    if (savedNotifications !== null && notificationsToggle) {
        notificationsToggle.checked = savedNotifications === "true";
    }

    if (savedAutonomous !== null && autonomousToggle) {
        autonomousToggle.checked = savedAutonomous === "true";
    }

    if (savedAutoTests !== null && autoTestsToggle) {
        autoTestsToggle.checked = savedAutoTests === "true";
    }
}

/* Settings events */
settingsButton?.addEventListener("click", openSettings);
closeSettings?.addEventListener("click", closeSettingsPanel);

themeSelect?.addEventListener("change", () => {
    applyTheme(themeSelect.value);
});

modelSelect?.addEventListener("change", () => {
    localStorage.setItem("model", modelSelect.value);
});

notificationsToggle?.addEventListener("change", () => {
    localStorage.setItem("notifications", notificationsToggle.checked);

    if (
        notificationsToggle.checked &&
        "Notification" in window &&
        Notification.permission === "default"
    ) {
        Notification.requestPermission();
    }
});

autonomousToggle?.addEventListener("change", () => {
    localStorage.setItem("autonomous", autonomousToggle.checked);
});

autoTestsToggle?.addEventListener("change", () => {
    localStorage.setItem("autoTests", autoTestsToggle.checked);
});

clearChatButton?.addEventListener("click", clearChat);

clearDataButton?.addEventListener("click", () => {
    const confirmed = window.confirm(
        "Clear all locally stored settings?"
    );

    if (!confirmed) return;

    localStorage.clear();
    location.reload();
});

/* =========================================================
   LOGIN AND SIGNUP UI
   ========================================================= */

function setAuthMode(mode) {
    authMode = mode;

    if (mode === "signup") {
        if (authTitle) authTitle.textContent = "Create your account";

        if (authSubtitle) {
            authSubtitle.textContent =
                "Create an account for your AI Software Engineer.";
        }

        if (authName) authName.style.display = "block";

        if (emailAuthButton) {
            emailAuthButton.textContent = "Create Account";
        }

        if (authSwitchText) {
            authSwitchText.textContent = "Already have an account?";
        }

        if (authSwitchButton) {
            authSwitchButton.textContent = "Log In";
        }
    } else {
        if (authTitle) authTitle.textContent = "Welcome back";

        if (authSubtitle) {
            authSubtitle.textContent =
                "Sign in to your AI Software Engineer account.";
        }

        if (authName) authName.style.display = "none";

        if (emailAuthButton) {
            emailAuthButton.textContent = "Log In";
        }

        if (authSwitchText) {
            authSwitchText.textContent = "Don't have an account?";
        }

        if (authSwitchButton) {
            authSwitchButton.textContent = "Sign Up";
        }
    }
}

/* =========================================================
   ACCOUNT UI
   ========================================================= */

function updateAccountUI() {
    const auth = getStoredAuth();

    if (!auth) {
        if (accountName) accountName.textContent = "Guest User";
        if (accountEmail) accountEmail.textContent = "Not signed in";
        if (sidebarAccountName) sidebarAccountName.textContent = "Account";

        if (sidebarAccountEmail) {
            sidebarAccountEmail.textContent = "Not signed in";
        }

        if (sidebarAccountIcon) sidebarAccountIcon.textContent = "👤";
        if (loginButton) loginButton.textContent = "Log In";
        if (signupButton) signupButton.style.display = "block";

        return;
    }

    const userName = auth.user?.name || "User";
    const userEmail = auth.user?.email || "Signed in";

    if (accountName) accountName.textContent = userName;
    if (accountEmail) accountEmail.textContent = userEmail;
    if (sidebarAccountName) sidebarAccountName.textContent = userName;
    if (sidebarAccountEmail) sidebarAccountEmail.textContent = userEmail;

    if (sidebarAccountIcon) {
        sidebarAccountIcon.textContent = getUserInitials(userName);
    }

    if (loginButton) loginButton.textContent = "Log Out";
    if (signupButton) signupButton.style.display = "none";
}

function updateProfileMenu() {
    if (!profileMenu) return;

    const auth = getStoredAuth();

    if (!auth) {
        if (profileMenuAvatar) profileMenuAvatar.textContent = "👤";
        if (profileMenuName) profileMenuName.textContent = "Guest User";
        if (profileMenuEmail) profileMenuEmail.textContent = "Not signed in";
        return;
    }

    const userName = auth.user?.name || "User";

    if (profileMenuAvatar) {
        profileMenuAvatar.textContent = getUserInitials(userName);
    }

    if (profileMenuName) {
        profileMenuName.textContent = userName;
    }

    if (profileMenuEmail) {
        profileMenuEmail.textContent =
            auth.user?.email || "Signed in";
    }
}

function updateProfileModal() {
    if (!profileModal) return;

    const auth = getStoredAuth();

    if (!auth) {
        if (profileModalAvatar) profileModalAvatar.textContent = "👤";
        if (profileModalName) profileModalName.textContent = "Guest User";
        if (profileModalEmail) profileModalEmail.textContent = "Not signed in";
        if (profileDetailName) profileDetailName.textContent = "Guest User";
        if (profileDetailEmail) profileDetailEmail.textContent = "Not signed in";
        if (profileDetailStatus) profileDetailStatus.textContent = "Signed out";
        if (profileDetailCreated) profileDetailCreated.textContent = "—";

        if (profileModalLogoutButton) {
            profileModalLogoutButton.style.display = "none";
        }

        return;
    }

    const userName = auth.user?.name || "User";
    const userEmail = auth.user?.email || "Signed in";

    if (profileModalAvatar) {
        profileModalAvatar.textContent = getUserInitials(userName);
    }

    if (profileModalName) profileModalName.textContent = userName;
    if (profileModalEmail) profileModalEmail.textContent = userEmail;
    if (profileDetailName) profileDetailName.textContent = userName;
    if (profileDetailEmail) profileDetailEmail.textContent = userEmail;
    if (profileDetailStatus) profileDetailStatus.textContent = "Active";

    if (profileDetailCreated) {
        profileDetailCreated.textContent =
            formatMemberSince(auth.user?.createdAt);
    }

    if (profileModalLogoutButton) {
        profileModalLogoutButton.style.display = "block";
    }
}

/* =========================================================
   BACKEND SESSION VALIDATION
   ========================================================= */

async function validateSession() {
    const auth = getStoredAuth();

    if (!auth?.token) {
        updateAccountUI();
        updateProfileMenu();
        updateProfileModal();
        return;
    }

    try {
        const response = await fetch("/api/auth/me", {
            headers: {
                Authorization: `Bearer ${auth.token}`
            }
        });

        if (!response.ok) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");
        } else {
            const data = await response.json();

            if (data.success && data.user) {
                localStorage.setItem(
                    "authUser",
                    JSON.stringify(data.user)
                );
            } else {
                localStorage.removeItem("authToken");
                localStorage.removeItem("authUser");
            }
        }
    } catch (error) {
        console.error(
            "Unable to validate authentication session:",
            error
        );
    }

    updateAccountUI();
    updateProfileMenu();
    updateProfileModal();
}

/* =========================================================
   EMAIL AUTHENTICATION
   ========================================================= */

async function handleEmailAuth() {
    const email = authEmail?.value.trim();
    const password = authPassword?.value;
    const name = authName?.value.trim();

    if (!email || !password) {
        alert("Please enter your email and password.");
        return;
    }

    if (authMode === "signup" && !name) {
        alert("Please enter your name.");
        return;
    }

    if (emailAuthButton) {
        emailAuthButton.disabled = true;
        emailAuthButton.textContent =
            authMode === "signup" ? "Creating..." : "Signing in...";
    }

    try {
        const endpoint =
            authMode === "signup"
                ? "/api/auth/signup"
                : "/api/auth/login";

        const body =
            authMode === "signup"
                ? { name, email, password }
                : { email, password };

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Authentication failed.");
        }

        if (authMode === "signup") {
            if (authEmail) authEmail.value = email;
            if (authPassword) authPassword.value = "";
            if (authName) authName.value = "";

            setAuthMode("login");

            alert("Account created successfully. Please log in.");
            return;
        }

        localStorage.setItem("authToken", data.token);
        localStorage.setItem("authUser", JSON.stringify(data.user));

        closeAccountModalPanel();
        updateAccountUI();
        updateProfileMenu();
        updateProfileModal();

        if (authEmail) authEmail.value = "";
        if (authPassword) authPassword.value = "";
        if (authName) authName.value = "";
    } catch (error) {
        alert(
            error instanceof Error
                ? error.message
                : "Authentication failed."
        );
    } finally {
        if (emailAuthButton) {
            emailAuthButton.disabled = false;
            emailAuthButton.textContent =
                authMode === "signup" ? "Create Account" : "Log In";
        }
    }
}

/* =========================================================
   LOGOUT AND SOCIAL AUTH
   ========================================================= */

async function logout() {
    const auth = getStoredAuth();

    if (auth?.token) {
        try {
            await fetch("/api/auth/logout", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${auth.token}`
                }
            });
        } catch (error) {
            console.error("Logout request failed:", error);
        }
    }

    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");

    closeProfileMenu();
    closeProfileModalPanel();

    updateAccountUI();
    updateProfileMenu();
    updateProfileModal();
}

function handleSocialAuth(provider) {
    alert(
        `${provider} authentication will be connected after OAuth is configured.`
    );
}

/* =========================================================
   EVENT LISTENERS
   ========================================================= */

/* Account menu */
accountButton?.addEventListener("click", (event) => {
    event.stopPropagation();

    updateAccountUI();
    updateProfileMenu();

    profileMenu?.classList.toggle("open");
});

document.addEventListener("click", () => {
    closeProfileMenu();
});

profileMenu?.addEventListener("click", (event) => {
    event.stopPropagation();
});

profileButton?.addEventListener("click", () => {
    closeProfileMenu();
    openProfileModal();
});

profileSettingsButton?.addEventListener("click", () => {
    closeProfileMenu();
    openSettings();
});

profileLogoutButton?.addEventListener("click", async () => {
    closeProfileMenu();
    await logout();
});

/* Profile modal */
closeProfileModal?.addEventListener(
    "click",
    closeProfileModalPanel
);

profileModal?.addEventListener("click", (event) => {
    if (event.target === profileModal) {
        closeProfileModalPanel();
    }
});

profileModalLogoutButton?.addEventListener("click", async () => {
    await logout();
});

/* Account modal */
closeAccountModal?.addEventListener(
    "click",
    closeAccountModalPanel
);

loginButton?.addEventListener("click", async () => {
    if (getStoredAuth()) {
        await logout();
        return;
    }

    setAuthMode("login");
    openAccountModal();
});

signupButton?.addEventListener("click", () => {
    setAuthMode("signup");
    openAccountModal();
});

emailAuthButton?.addEventListener("click", handleEmailAuth);

googleAuthButton?.addEventListener("click", () => {
    handleSocialAuth("Google");
});

githubAuthButton?.addEventListener("click", () => {
    handleSocialAuth("GitHub");
});

authSwitchButton?.addEventListener("click", () => {
    setAuthMode(authMode === "login" ? "signup" : "login");
});

accountModal?.addEventListener("click", (event) => {
    if (event.target === accountModal) {
        closeAccountModalPanel();
    }
});

/* Main controls */
sendButton?.addEventListener("click", sendTask);

taskInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendTask();
    }
});

newTaskButton?.addEventListener("click", clearChat);

/* Close open panels with Escape */
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    closeSettingsPanel();
    closeAccountModalPanel();
    closeProfileModalPanel();
    closeProfileMenu();
});

/* =========================================================
   STARTUP
   ========================================================= */

loadSettings();
updateAccountUI();
updateProfileMenu();
updateProfileModal();
setAuthMode("login");
checkServer();
validateSession();
