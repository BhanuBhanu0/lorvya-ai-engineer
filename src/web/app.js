const chat = document.getElementById("chat");
const taskInput = document.getElementById("taskInput");
const projectPath = document.getElementById("projectPath");
const sendButton = document.getElementById("sendButton");
const status = document.getElementById("status");
const newTaskButton = document.getElementById("newTaskButton");


/* Settings */

const settingsButton =
    document.getElementById("settingsButton");

const settingsPanel =
    document.getElementById("settingsPanel");

const closeSettings =
    document.getElementById("closeSettings");

const themeSelect =
    document.getElementById("themeSelect");

const modelSelect =
    document.getElementById("modelSelect");

const defaultPath =
    document.getElementById("defaultPath");

const notificationsToggle =
    document.getElementById("notificationsToggle");

const autonomousToggle =
    document.getElementById("autonomousToggle");

const autoTestsToggle =
    document.getElementById("autoTestsToggle");

const clearChatButton =
    document.getElementById("clearChatButton");

const clearDataButton =
    document.getElementById("clearDataButton");


/* Account */

const accountButton =
    document.getElementById("accountButton");

const accountModal =
    document.getElementById("accountModal");

const closeAccountModal =
    document.getElementById("closeAccountModal");

const loginButton =
    document.getElementById("loginButton");

const signupButton =
    document.getElementById("signupButton");

const authTitle =
    document.getElementById("authTitle");

const authSubtitle =
    document.getElementById("authSubtitle");

const authName =
    document.getElementById("authName");

const authEmail =
    document.getElementById("authEmail");

const authPassword =
    document.getElementById("authPassword");

const emailAuthButton =
    document.getElementById("emailAuthButton");

const googleAuthButton =
    document.getElementById("googleAuthButton");

const githubAuthButton =
    document.getElementById("githubAuthButton");

const authSwitchText =
    document.getElementById("authSwitchText");

const authSwitchButton =
    document.getElementById("authSwitchButton");

const accountName =
    document.getElementById("accountName");

const accountEmail =
    document.getElementById("accountEmail");


let authMode = "login";


/* Server */

async function checkServer() {
    try {
        const response =
            await fetch("/api/health");

        if (!response.ok) {
            throw new Error("Server unavailable");
        }

        status.textContent = "Online";
    } catch {
        status.textContent = "Offline";
    }
}


/* Chat */

function addMessage(text, type) {
    const message =
        document.createElement("div");

    message.className =
        type === "user"
            ? "message user-message"
            : "message agent-message";

    message.textContent = text;

    chat.appendChild(message);

    chat.scrollTop =
        chat.scrollHeight;
}


async function sendTask() {
    const task =
        taskInput.value.trim();

    const path =
        projectPath.value.trim();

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

    sendButton.textContent =
        "Working...";

    try {
        const response =
            await fetch("/api/agent", {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    task,
                    projectPath: path
                })
            });

        const data =
            await response.json();

        if (!response.ok) {
            throw new Error(
                data.error ||
                "Request failed."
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

        addMessage(
            result,
            "agent"
        );

        if (
            notificationsToggle.checked
        ) {
            showNotification(
                "Task completed"
            );
        }

    } catch (error) {

        addMessage(
            `Error: ${error.message}`,
            "agent"
        );

    } finally {

        sendButton.disabled =
            false;

        sendButton.textContent =
            "Send";
    }
}


/* Notifications */

function showNotification(message) {

    if (
        "Notification" in window &&
        Notification.permission ===
            "granted"
    ) {
        new Notification(
            "AI Software Engineer",
            {
                body: message
            }
        );
    }
}


/* Settings */

function openSettings() {
    settingsPanel.classList.add(
        "open"
    );
}


function closeSettingsPanel() {
    settingsPanel.classList.remove(
        "open"
    );
}


function applyTheme(theme) {

    document.body.classList.toggle(
        "light-theme",
        theme === "light"
    );

    localStorage.setItem(
        "theme",
        theme
    );
}


function loadSettings() {

    const savedTheme =
        localStorage.getItem(
            "theme"
        ) || "dark";

    const savedModel =
        localStorage.getItem(
            "model"
        ) || "gemini";

    const savedPath =
        localStorage.getItem(
            "projectPath"
        );

    const savedNotifications =
        localStorage.getItem(
            "notifications"
        );

    const savedAutonomous =
        localStorage.getItem(
            "autonomous"
        );

    const savedAutoTests =
        localStorage.getItem(
            "autoTests"
        );


    themeSelect.value =
        savedTheme;

    modelSelect.value =
        savedModel;

    applyTheme(
        savedTheme
    );


    if (savedPath) {

        projectPath.value =
            savedPath;

        defaultPath.value =
            savedPath;
    }


    if (
        savedNotifications !==
        null
    ) {
        notificationsToggle.checked =
            savedNotifications ===
            "true";
    }


    if (
        savedAutonomous !==
        null
    ) {
        autonomousToggle.checked =
            savedAutonomous ===
            "true";
    }


    if (
        savedAutoTests !==
        null
    ) {
        autoTestsToggle.checked =
            savedAutoTests ===
            "true";
    }
}


/* Settings events */

settingsButton.addEventListener(
    "click",
    openSettings
);


closeSettings.addEventListener(
    "click",
    closeSettingsPanel
);


themeSelect.addEventListener(
    "change",
    () => {
        applyTheme(
            themeSelect.value
        );
    }
);


modelSelect.addEventListener(
    "change",
    () => {

        localStorage.setItem(
            "model",
            modelSelect.value
        );
    }
);


defaultPath.addEventListener(
    "change",
    () => {

        const path =
            defaultPath.value.trim();

        if (!path) {
            return;
        }

        projectPath.value =
            path;

        localStorage.setItem(
            "projectPath",
            path
        );
    }
);


notificationsToggle.addEventListener(
    "change",
    () => {

        localStorage.setItem(
            "notifications",
            notificationsToggle.checked
        );

        if (
            notificationsToggle.checked &&
            "Notification" in window &&
            Notification.permission ===
                "default"
        ) {
            Notification.requestPermission();
        }
    }
);


autonomousToggle.addEventListener(
    "change",
    () => {

        localStorage.setItem(
            "autonomous",
            autonomousToggle.checked
        );
    }
);


autoTestsToggle.addEventListener(
    "change",
    () => {

        localStorage.setItem(
            "autoTests",
            autoTestsToggle.checked
        );
    }
);


clearChatButton.addEventListener(
    "click",
    clearChat
);


clearDataButton.addEventListener(
    "click",
    () => {

        const confirmed =
            window.confirm(
                "Clear all locally stored settings?"
            );

        if (!confirmed) {
            return;
        }

        localStorage.clear();

        location.reload();
    }
);


function clearChat() {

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


/* Account modal */

function openAccountModal() {

    accountModal.classList.add(
        "open"
    );
}


function closeAccountModalPanel() {

    accountModal.classList.remove(
        "open"
    );
}


function setAuthMode(mode) {

    authMode = mode;

    if (mode === "signup") {

        authTitle.textContent =
            "Create your account";

        authSubtitle.textContent =
            "Create an account for your AI Software Engineer.";

        authName.style.display =
            "block";

        emailAuthButton.textContent =
            "Create Account";

        authSwitchText.textContent =
            "Already have an account?";

        authSwitchButton.textContent =
            "Log In";

    } else {

        authTitle.textContent =
            "Welcome back";

        authSubtitle.textContent =
            "Sign in to your AI Software Engineer account.";

        authName.style.display =
            "none";

        emailAuthButton.textContent =
            "Log In";

        authSwitchText.textContent =
            "Don't have an account?";

        authSwitchButton.textContent =
            "Sign Up";
    }
}


/* Real backend account state */

function getStoredAuth() {

    const token =
        localStorage.getItem(
            "authToken"
        );

    const user =
        localStorage.getItem(
            "authUser"
        );

    if (!token || !user) {
        return null;
    }

    try {

        return {
            token,
            user: JSON.parse(user)
        };

    } catch {

        localStorage.removeItem(
            "authToken"
        );

        localStorage.removeItem(
            "authUser"
        );

        return null;
    }
}


/*
 * Validate the stored session with
 * the backend whenever the page loads.
 */

async function validateSession() {

    const auth =
        getStoredAuth();

    if (!auth || !auth.token) {
        updateAccountUI();
        return;
    }

    try {

        const response =
            await fetch(
                "/api/auth/me",
                {
                    headers: {
                        Authorization:
                            `Bearer ${auth.token}`
                    }
                }
            );

        if (!response.ok) {

            localStorage.removeItem(
                "authToken"
            );

            localStorage.removeItem(
                "authUser"
            );

            updateAccountUI();

            return;
        }

        const data =
            await response.json();

        if (
            data.success &&
            data.user
        ) {

            localStorage.setItem(
                "authUser",
                JSON.stringify(
                    data.user
                )
            );

        } else {

            localStorage.removeItem(
                "authToken"
            );

            localStorage.removeItem(
                "authUser"
            );
        }

    } catch (error) {

        console.error(
            "Unable to validate authentication session:",
            error
        );
    }

    updateAccountUI();
}


function updateAccountUI() {

    const auth =
        getStoredAuth();

    if (!auth) {

        accountName.textContent =
            "Guest User";

        accountEmail.textContent =
            "Not signed in";

        loginButton.textContent =
            "Log In";

        signupButton.style.display =
            "block";

        return;
    }


    accountName.textContent =
        auth.user.name ||
        "User";

    accountEmail.textContent =
        auth.user.email ||
        "Signed in";

    loginButton.textContent =
        "Log Out";

    signupButton.style.display =
        "none";
}


/* Real Login / Signup */

async function handleEmailAuth() {

    const email =
        authEmail.value.trim();

    const password =
        authPassword.value;

    const name =
        authName.value.trim();


    if (!email || !password) {

        alert(
            "Please enter your email and password."
        );

        return;
    }


    if (
        authMode === "signup" &&
        !name
    ) {

        alert(
            "Please enter your name."
        );

        return;
    }


    emailAuthButton.disabled =
        true;

    emailAuthButton.textContent =
        authMode === "signup"
            ? "Creating..."
            : "Signing in...";


    try {

        const endpoint =
            authMode === "signup"
                ? "/api/auth/signup"
                : "/api/auth/login";


        const body =
            authMode === "signup"
                ? {
                    name,
                    email,
                    password
                }
                : {
                    email,
                    password
                };


        const response =
            await fetch(
                endpoint,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(body)
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Authentication failed."
            );
        }


        /*
         * Signup creates the account.
         * Login creates the session token.
         *
         * After signup we switch to Login
         * instead of creating a fake session.
         */

        if (
            authMode === "signup"
        ) {

            authEmail.value =
                email;

            authPassword.value =
                "";

            authName.value =
                "";

            setAuthMode(
                "login"
            );

            alert(
                "Account created successfully. Please log in."
            );

            return;
        }


        localStorage.setItem(
            "authToken",
            data.token
        );

        localStorage.setItem(
            "authUser",
            JSON.stringify(
                data.user
            )
        );


        closeAccountModalPanel();

        updateAccountUI();


        authEmail.value =
            "";

        authPassword.value =
            "";

        authName.value =
            "";


    } catch (error) {

        alert(
            error instanceof Error
                ? error.message
                : "Authentication failed."
        );

    } finally {

        emailAuthButton.disabled =
            false;

        emailAuthButton.textContent =
            authMode === "signup"
                ? "Create Account"
                : "Log In";
    }
}


/* Logout */

function logout() {

    localStorage.removeItem(
        "authToken"
    );

    localStorage.removeItem(
        "authUser"
    );

    updateAccountUI();
}


/* Google / GitHub */

function handleSocialAuth(provider) {

    alert(
        `${provider} authentication will be connected after OAuth is configured.`
    );
}


/* Account events */

accountButton.addEventListener(
    "click",
    () => {

        updateAccountUI();

        openAccountModal();
    }
);


closeAccountModal.addEventListener(
    "click",
    closeAccountModalPanel
);


loginButton.addEventListener(
    "click",
    () => {

        const auth =
            getStoredAuth();

        if (auth) {

            logout();

            return;
        }

        setAuthMode(
            "login"
        );

        openAccountModal();
    }
);


signupButton.addEventListener(
    "click",
    () => {

        setAuthMode(
            "signup"
        );

        openAccountModal();
    }
);


emailAuthButton.addEventListener(
    "click",
    handleEmailAuth
);


googleAuthButton.addEventListener(
    "click",
    () => {
        handleSocialAuth(
            "Google"
        );
    }
);


githubAuthButton.addEventListener(
    "click",
    () => {
        handleSocialAuth(
            "GitHub"
        );
    }
);


authSwitchButton.addEventListener(
    "click",
    () => {

        setAuthMode(
            authMode === "login"
                ? "signup"
                : "login"
        );
    }
);


accountModal.addEventListener(
    "click",
    (event) => {

        if (
            event.target ===
            accountModal
        ) {
            closeAccountModalPanel();
        }
    }
);


/* Main controls */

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
    clearChat
);


/* Start */

loadSettings();

updateAccountUI();

setAuthMode("login");

checkServer();

validateSession();