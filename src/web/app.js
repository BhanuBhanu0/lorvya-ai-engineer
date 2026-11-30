
/* === LORVYA_SESSION_IDENTITY_RESOLVER === */
(() => {
  if (window.__lvSessionIdentityResolver) return;
  window.__lvSessionIdentityResolver = true;

  const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

  function scanStorageForUser(storage) {
    try {
      for (let i = 0; i < storage.length; i += 1) {
        const key = storage.key(i);
        const raw = storage.getItem(key);
        if (!raw) continue;
        if (raw.includes("@")) {
          try {
            const obj = JSON.parse(raw);
            if (obj && typeof obj === "object") {
              const candidate = obj.email || obj.user?.email || obj.account?.email || obj.profile?.email;
              if (candidate && EMAIL_RE.test(candidate)) {
                return {
                  authenticated: true,
                  userId: candidate.trim().toLowerCase(),
                  displayName: obj.name || obj.displayName || obj.user?.name || candidate.split("@")[0]
                };
              }
            }
          } catch (_) {
            const m = raw.match(EMAIL_RE);
            if (m) {
              return { authenticated: true, userId: m[0].toLowerCase(), displayName: m[0].split("@")[0] };
            }
          }
        }
      }
    } catch (_) {}
    return null;
  }

  function scanDomForUser() {
    const selectors = [
      ".sidebar-footer",
      ".sidebar-user",
      ".user-profile",
      ".account-email",
      "[data-user-email]",
      "aside",
      ".sidebar"
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      const attrEmail = el.getAttribute("data-user-email");
      if (attrEmail && EMAIL_RE.test(attrEmail)) {
        return { authenticated: true, userId: attrEmail.trim().toLowerCase(), displayName: attrEmail.split("@")[0] };
      }
      const m = (el.textContent || "").match(EMAIL_RE);
      if (m) {
        return { authenticated: true, userId: m[0].toLowerCase(), displayName: m[0].split("@")[0] };
      }
    }
    return null;
  }

  window.lorvyaResolveSessionUser = function () {
    if (window.__lvCachedSessionUser && window.__lvCachedSessionUser.authenticated) {
      return window.__lvCachedSessionUser;
    }
    const fromLocal = scanStorageForUser(window.localStorage);
    if (fromLocal) {
      window.__lvCachedSessionUser = fromLocal;
      return fromLocal;
    }
    const fromSession = scanStorageForUser(window.sessionStorage);
    if (fromSession) {
      window.__lvCachedSessionUser = fromSession;
      return fromSession;
    }
    const fromDom = scanDomForUser();
    if (fromDom) {
      window.__lvCachedSessionUser = fromDom;
      return fromDom;
    }
    return { authenticated: false, userId: "", displayName: "" };
  };

  // Probe common backend auth endpoints so server cookie/JWT sessions are also detected
  (async () => {
    for (const ep of ["/api/auth/me", "/api/me", "/api/user", "/api/session"]) {
      try {
        const res = await fetch(ep, { credentials: "include" });
        if (!res.ok) continue;
        const data = await res.json();
        const u = data?.user || data?.account || data;
        const email = u?.email || "";
        if (email && EMAIL_RE.test(email)) {
          window.__lvCachedSessionUser = {
            authenticated: true,
            userId: email.trim().toLowerCase(),
            displayName: u.name || u.displayName || email.split("@")[0]
          };
          break;
        }
      } catch (_) {}
    }
  })();
})();
/* === END LORVYA_SESSION_IDENTITY_RESOLVER === */

"use strict";

/* =========================================================
   LORVYA ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â PREMIUM FRONTEND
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
const profileMenuPlan = document.getElementById("profileMenuPlan");
const upgradePlanButton = document.getElementById("upgradePlanButton");
const personalizationButton = document.getElementById("personalizationButton");
const helpMenuButton = document.getElementById("helpMenuButton");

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

    if (!cleanName) return "ÃƒÂ°Ã…Â¸Ã¢â‚¬ËœÃ‚Â¤";

    const parts = cleanName.split(/\s+/).filter(Boolean);

    if (parts.length === 1) {
        return parts[0].slice(0, 2).toUpperCase();
    }

    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatMemberSince(createdAt) {
    if (!createdAt) return "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â";

    const date = new Date(createdAt);

    if (Number.isNaN(date.getTime())) return "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â";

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

    // LORVYA-CHAT-TRANSITION-STEP11G
    // Switch from welcome mode to conversation mode on first user message.
    if (type === "user") {
        const main = chat.closest(".main");

        if (main && !main.classList.contains("lv-chat-active")) {
            main.classList.add("lv-chat-active");

            const homeElements = chat.querySelectorAll(
                ".lorvya-home-welcome, .lorvya-home-actions"
            );

            homeElements.forEach((element) => {
                element.classList.add("lv-home-exit");
            });

            window.setTimeout(() => {
                homeElements.forEach((element) => element.remove());
            }, 280);
        }
    }

    const message = document.createElement("div");
    message.className = type === "user"
        ? "message user-message"
        : "message agent-message";

    message.innerHTML = renderBasicMarkdown(text);
    message.setAttribute("role", "article");
    message.classList.add("message-enter");
    if (type === "user") {
        const group = document.createElement("div");
        group.className = "user-message-group";
        group.appendChild(message);
        group.appendChild(createUserToolbar());
        chat.appendChild(group);
    } else {
        chat.appendChild(message);
        message.after(createResponseToolbar());
        const toolbar = message.nextElementSibling;
        if (toolbar?.classList.contains("response-toolbar")) {
            toolbar.dataset.originalTask = window.lorvyaCurrentTask || "";
        }
    }

    chat.scrollTop = chat.scrollHeight;
}

function createUserToolbar() {
    const toolbar = document.createElement("div");
    toolbar.className = "response-toolbar user-response-toolbar";
    toolbar.setAttribute("aria-label", "Message actions");

    const actions = [
        {
            label: "Copy message",
            action: "user-copy",
            path: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'
        },
        {
            label: "Share message",
            action: "user-share",
            path: '<path d="M12 16V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'
        },
        {
            label: "Edit message",
            action: "user-edit",
            path: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z"/>'
        }
    ];

    for (const item of actions) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "response-action";
        button.dataset.action = item.action;
        button.dataset.tooltip = item.label;
        button.setAttribute("aria-label", item.label);
        button.title = item.label;
        button.innerHTML =
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            item.path + '</svg>';
        toolbar.appendChild(button);
    }

    return toolbar;
}
function createResponseToolbar() {
    const toolbar = document.createElement("div");
    toolbar.className = "response-toolbar";
    toolbar.setAttribute("aria-label", "Response actions");

    const actions = [
        { label: "Copy", action: "copy", path: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>' },
        { label: "Like", action: "like", path: '<path d="M7 10v11H3V10h4Z"/><path d="M7 10 12 3a3 3 0 0 1 2 3v3h5a2 2 0 0 1 2 2l-2 8a2 2 0 0 1-2 2H7"/>' },
        { label: "Dislike", action: "dislike", path: '<path d="M7 14V3H3v11h4Z"/><path d="M7 14 12 21a3 3 0 0 0 2-3v-3h5a2 2 0 0 0 2-2l-2-8a2 2 0 0 0-2-2H7"/>' },
        { label: "Share", action: "share", path: '<path d="M12 16V3"/><path d="m7 8 5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>' },
        { label: "Read aloud", action: "read aloud", path: '<path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 9a5 5 0 0 1 0 6"/><path d="M18 5a10 10 0 0 1 0 14"/>' },
        { label: "Regenerate", action: "regenerate", path: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 6"/><path d="M18.4 15A7 7 0 0 1 6 18l-2-6"/>' },
        { label: "More", action: "more", path: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>' }
    ];

    for (const item of actions) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "response-action";
        button.dataset.action = item.action;
        button.setAttribute("aria-label", item.label);
        button.dataset.tooltip = item.label;

        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "19");
        svg.setAttribute("height", "19");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("stroke-width", "1.7");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.setAttribute("aria-hidden", "true");

        const group = document.createElementNS(ns, "g");
        group.innerHTML = item.path;
        svg.appendChild(group);
        button.appendChild(svg);
        toolbar.appendChild(button);
    }

    return toolbar;
}
function renderBasicMarkdown(text) {
    const escapeHtml = (value) => String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const lines = String(text).replace(/\r\n/g, "\n").split("\n");
    const output = [];
    let inList = false;
    let inCodeBlock = false;
    let codeLanguage = "";
    let codeLines = [];

    const inline = (value) => escapeHtml(value)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");

    const closeList = () => {
        if (inList) {
            output.push("</ul>");
            inList = false;
        }
    };

    const renderCodeBlock = () => {
        const language = escapeHtml(codeLanguage || "code");
        const code = escapeHtml(codeLines.join("\n"));
        output.push(
            '<div class="lorvya-code-block">' +
                '<div class="lorvya-code-toolbar">' +
                    '<span class="lorvya-code-language">' + language + '</span>' +
                    '<button type="button" class="lorvya-code-copy" ' +
                        'aria-label="Copy code">Copy code</button>' +
                '</div>' +
                '<pre><code>' + code + '</code></pre>' +
            '</div>'
        );
    };

    for (const line of lines) {
        if (inCodeBlock) {
            if (/^\s{0,3}```\s*$/.test(line)) {
                renderCodeBlock();
                inCodeBlock = false;
                codeLanguage = "";
                codeLines = [];
            } else {
                codeLines.push(line);
            }
            continue;
        }

        const fence = line.match(/^\s{0,3}```([^\`]*)$/);
        if (fence) {
            closeList();
            inCodeBlock = true;
            codeLanguage = fence[1].trim().slice(0, 40);
            codeLines = [];
            continue;
        }

        const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
        const bullet = line.match(/^\s*[-*+]\s+(.+)$/);
        const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);

        if (bullet || numbered) {
            if (!inList) {
                output.push("<ul>");
                inList = true;
            }
            output.push("<li>" + inline((bullet || numbered)[1]) + "</li>");
        } else {
            closeList();

            if (heading) {
                const level = heading[1].length;
                output.push("<h" + level + ">" + inline(heading[2]) + "</h" + level + ">");
            } else if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
                output.push("<hr>");
            } else if (line.trim()) {
                output.push("<p>" + inline(line) + "</p>");
            }
        }
    }

    if (inCodeBlock) renderCodeBlock();
    closeList();
    return output.join("\n");
}
chat?.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest(".lorvya-code-copy");
    if (!button || !chat.contains(button)) return;

    const code = button.closest(".lorvya-code-block")?.querySelector("pre code");
    if (!code) return;

    try {
        await navigator.clipboard.writeText(code.textContent || "");
        button.textContent = "Copied";
        button.setAttribute("aria-label", "Code copied");
    } catch (error) {
        console.error("Code copy failed:", error);
        button.textContent = "Copy failed";
    }
});
chat?.addEventListener("click", async (event) => {
    const button = event.target.closest(".user-response-toolbar .response-action");
    if (!button || !chat.contains(button)) return;

    const toolbar = button.closest(".user-response-toolbar");
    const message = toolbar?.previousElementSibling;
    if (!toolbar || !message?.classList.contains("user-message")) return;

    const text = message.textContent.trim();

    try {
        if (button.dataset.action === "user-copy") {
            await navigator.clipboard.writeText(text);
            button.dataset.tooltip = "Copied";
            button.title = "Copied";
        } else if (button.dataset.action === "user-share") {
            if (navigator.share) {
                await navigator.share({ title: "LORVYA AI message", text });
            } else {
                await navigator.clipboard.writeText(text);
                button.dataset.tooltip = "Copied to clipboard";
                button.title = "Copied to clipboard";
            }
        } else if (button.dataset.action === "user-edit") {
            if (!taskInput) return;
            taskInput.value = text;
            taskInput.focus();
            taskInput.setSelectionRange(text.length, text.length);
            taskInput.dispatchEvent(new Event("input", { bubbles: true }));
            button.dataset.tooltip = "Edit in composer";
            button.title = "Edit in composer, then send";
        }
    } catch (error) {
        if (error?.name !== "AbortError") {
            console.error("Message action failed:", error);
        }
    }
});
chat?.addEventListener("click", async (event) => {
    const button = event.target.closest(".response-action");
    if (!button || !chat.contains(button)) return;

    const toolbar = button.closest(".response-toolbar");
    const message = toolbar?.previousElementSibling;
    if (!toolbar || !message?.classList.contains("agent-message")) return;

    const answer = message.textContent.trim();
    const action = button.dataset.action;

    const feedback = (text) => {
        let note = toolbar.querySelector(".response-feedback");
        if (!note) {
            note = document.createElement("span");
            note.className = "response-feedback";
            note.setAttribute("role", "status");
            toolbar.appendChild(note);
        }
        note.textContent = text;
    };

    try {
        if (action === "copy") {
            await navigator.clipboard.writeText(answer);
            feedback("Copied");
        } else if (action === "like" || action === "dislike") {
            toolbar.querySelectorAll('[data-action="like"], [data-action="dislike"]')
                .forEach((item) => {
                    item.setAttribute("aria-pressed", String(item === button));
                });
            feedback(action === "like" ? "Feedback: liked" : "Feedback: disliked");
        } else if (action === "share") {
            try {
                if (navigator.share) {
                    await navigator.share({ title: "LORVYA AI response", text: answer });
                    feedback("Shared");
                } else {
                    await navigator.clipboard.writeText(answer);
                    feedback("Copied to clipboard");
                }
            } catch (error) {
                if (error && error.name === "AbortError") {
                    feedback("Share cancelled");
                } else {
                    try {
                        await navigator.clipboard.writeText(answer);
                        feedback("Copied to clipboard");
                    } catch (clipboardError) {
                        feedback("Unable to share or copy this response");
                    }
                }
            }
        } else if (action === "read aloud") {
            if (!("speechSynthesis" in window)) {
                feedback("Read aloud is unavailable in this browser");
            } else if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
                feedback("Reading stopped");
            } else {
                window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
                feedback("Reading aloud");
            }
        } else if (action === "regenerate") {
            const question = toolbar.dataset.originalTask;
            if (!question) {
                feedback("Original question unavailable");
                return;
            }
            if (typeof sendTask !== "function" || !taskInput) {
                feedback("Regenerate is unavailable");
                return;
            }
            taskInput.value = question;
            await sendTask();
        } else if (action === "more") {
            let menu = toolbar.querySelector(".response-more-menu");
            if (menu) {
                menu.remove();
            } else {
                menu = document.createElement("div");
                menu.className = "response-more-menu";
                const copyButton = document.createElement("button");
                copyButton.type = "button";
                copyButton.className = "response-more-item";
                copyButton.textContent = "Copy response";
                copyButton.addEventListener("click", async () => {
                    try {
                        await navigator.clipboard.writeText(answer);
                        feedback("Copied");
                    } catch {
                        feedback("Clipboard access was denied");
                    }
                    menu.remove();
                });
                menu.appendChild(copyButton);
                toolbar.appendChild(menu);
            }
        }
    } catch (error) {
        feedback(error instanceof Error ? error.message : "Action failed");
    }
});
function clearChat() {
    window.lorvyaCurrentConversationId = null;
    window.lorvyaConversationHistory = [];
    window.lorvyaFullConversationMessages = [];
    document.querySelectorAll(".sidebar-recent-item").forEach((item) => {
        item.classList.remove("active");
        item.removeAttribute("aria-current");
    });
    if (!chat) return;

    // LORVYA-CHAT-TRANSITION-STEP11G
    // Restore home mode when starting a new task.
    chat.closest(".main")?.classList.remove("lv-chat-active");

    chat.innerHTML = `
        <div class="welcome lorvya-home-welcome">
            <h2>What can I help you build?</h2>
            <p>
                Ask the LORVYA to analyze, inspect,
                test, or work on your project.
            </p>
        </div>
    `;

    if (taskInput) {
        taskInput.value = "";
        taskInput.focus();
    }
}

/* STEP 224 - Initial Recent Chats refresh */
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadRecentConversations, { once: true });
} else {
    loadRecentConversations();
}
/* END STEP 224 */
/* STEP 221 - Recent Chats loader */
window.lorvyaCurrentConversationId = window.lorvyaCurrentConversationId || null;

async function loadRecentConversations() {
    const list = document.getElementById("recentChatsList");
    const empty = document.getElementById("recentChatsEmpty");
    const auth = getStoredAuth();

    if (!list || !empty) return;

    list.replaceChildren();

    if (!auth?.token) {
        empty.textContent = "Log in to see your saved conversations.";
        empty.hidden = false;
        return;
    }

    empty.textContent = "Loading conversations...";
    empty.hidden = false;

    try {
        const response = await fetch("/api/conversations", {
            headers: { Authorization: `Bearer ${auth.token}` }
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem("authToken");
                localStorage.removeItem("authUser");
                window.lorvyaCurrentConversationId = null;
                window.lorvyaConversationHistory = [];
                window.lorvyaFullConversationMessages = [];
                empty.textContent = "Your session has expired. Please log in again.";
                empty.hidden = false;
                document.querySelectorAll(".sidebar-recent-item").forEach((item) => {
                    item.classList.remove("active");
                    item.removeAttribute("aria-current");
                });
                updateAccountUI();
                updateProfileMenu();
                updateProfileModal();
                return;
            }
            throw new Error("Could not load saved conversations.");
        }

        const data = await response.json();
        const conversations = Array.isArray(data.conversations)
            ? data.conversations
            : Array.isArray(data)
                ? data
                : [];

        list.replaceChildren();

        if (!conversations.length) {
            empty.textContent = "No saved conversations yet.";
            empty.hidden = false;
            return;
        }

        empty.hidden = true;

        conversations.forEach((conversation) => {
            if (!conversation || typeof conversation.id !== "string") return;

            const button = document.createElement("button");
            button.type = "button";
            button.className = "sidebar-recent-item";
            button.dataset.conversationId = conversation.id;
            const active = conversation.id === window.lorvyaCurrentConversationId;
            button.classList.toggle("active", active);
            if (active) button.setAttribute("aria-current", "page");
            button.textContent =
                typeof conversation.title === "string" && conversation.title.trim()
                    ? conversation.title
                    : "Untitled conversation";
            button.addEventListener("click", () => {
                if (typeof window.lorvyaOpenConversation !== "function") {
                    window.alert("Diagnostic: Conversation-opening function is unavailable.");
                    return;
                }
                if (!getStoredAuth()?.token) {
                    window.alert("Diagnostic: Authentication token is unavailable. Please log in again.");
                    return;
                }
                window.lorvyaOpenConversation(conversation.id);
            });
            list.appendChild(button);
        });

        if (!list.children.length) {
            empty.textContent = "No saved conversations yet.";
            empty.hidden = false;
        }
    } catch (error) {
        console.error("Recent Chats loading failed:", error);
        empty.textContent = "Could not load conversations. Try again later.";
        empty.hidden = false;
    }
}
/* END STEP 221 */
/* STEP 222 - Open a saved conversation */
window.lorvyaOpenConversation = async function (conversationId) {
    const auth = getStoredAuth();

    if (!auth?.token || typeof conversationId !== "string" || !conversationId) {
        return;
    }

    const chatPanel = document.getElementById("chat");
    if (!chatPanel) return;

    try {
        const response = await fetch(
            `/api/conversations/${encodeURIComponent(conversationId)}`,
            { headers: { Authorization: `Bearer ${auth.token}` } }
        );

        if (!response.ok) {
            throw new Error(
                response.status === 404
                    ? "This conversation was not found."
                    : "Could not open this conversation."
            );
        }

        const data = await response.json();
        const conversation = data.conversation || data;

        if (!Array.isArray(conversation.messages)) {
            throw new Error("The conversation data is invalid.");
        }

        const messages = conversation.messages.filter((message) =>
            message &&
            (message.role === "user" || message.role === "assistant") &&
            typeof message.content === "string"
        );

        chatPanel.replaceChildren();

        messages.forEach((message) => {
            addMessage(
                message.content,
                message.role === "user" ? "user" : "agent"
            );
        });

        window.lorvyaCurrentConversationId = conversation.id || conversationId;
        document.querySelectorAll(".sidebar-recent-item").forEach((item) => {
            const active = item.dataset.conversationId === window.lorvyaCurrentConversationId;
            item.classList.toggle("active", active);
            if (active) item.setAttribute("aria-current", "page");
            else item.removeAttribute("aria-current");
        });
        window.lorvyaFullConversationMessages = messages.map((message) => ({
            role: message.role,
            content: message.content
        }));
        const restoredText = messages.map(message => message.content).join("\n");
        const restoredMatch = restoredText.match(/(?:Web app created successfully\.[\s\S]*?Location:\s*[^\r\n]*?|\b)(app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)\b/i);
        window.lorvyaLatestGeneratedAppId = restoredMatch ? restoredMatch[1] : null;
        window.dispatchEvent(new CustomEvent("lorvya:app-created", {
            detail: { appId: window.lorvyaLatestGeneratedAppId }
        }));

        window.lorvyaConversationHistory = window.lorvyaFullConversationMessages.slice(-12).map((message) => ({
            role: message.role,
            content: message.content
        }));

        document.getElementById("navigationNotice")?.remove();

        document.querySelectorAll(".sidebar-nav-item").forEach((button) => {
            const active = button.dataset.navPage === "Chats";
            button.classList.toggle("active", active);
            if (active) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
        });

        const recentProjects = document.querySelector(".recent-projects");
        if (recentProjects) recentProjects.hidden = true;

        chatPanel.hidden = false;
    } catch (error) {
        console.error("Opening conversation failed:", error);
        window.alert(
            error instanceof Error
                ? error.message
                : "Could not open this conversation."
        );
    }
};
/* END STEP 222 */
/* STEP 226 - Persist the current conversation */
async function saveCurrentConversation() {
    const auth = getStoredAuth();
    if (!auth?.token) return;

    const messages = Array.isArray(window.lorvyaFullConversationMessages)
        ? window.lorvyaFullConversationMessages
        : [];

    if (!messages.length) return;

    const payload = {
        messages: messages.map((message) => ({
            role: message.role,
            content: message.content
        }))
    };

    if (window.lorvyaCurrentConversationId) {
        payload.id = window.lorvyaCurrentConversationId;
    }

    try {
        const response = await fetch("/api/conversations", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${auth.token}`
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.conversation?.id) {
            throw new Error(data.error || "Conversation could not be saved.");
        }

        window.lorvyaCurrentConversationId = data.conversation.id;
        await loadRecentConversations();
    } catch (error) {
        console.error("Conversation save failed:", error);
    }
}
/* END STEP 226 */
/* =========================================================
   SEND TASK TO BACKEND
   ========================================================= */

window.lorvyaConversationHistory = window.lorvyaConversationHistory || [];
window.lorvyaFullConversationMessages = window.lorvyaFullConversationMessages || [];

/* LORVYA-ULTRAFLASH-RESPONSE-FORMATTER */
function formatAgentResult(result) {
    let value = result;

    if (typeof value === "string") {
        const trimmed = value.trim();

        if (!trimmed) return "The agent returned an empty response.";

        if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
            try {
                const parsed = JSON.parse(trimmed);
                if (parsed && typeof parsed === "object") {
                    return formatAgentResult(parsed);
                }
            } catch {
                // Ordinary text that resembles JSON should remain readable.
            }
        }

        return value;
    }

    if (!value || typeof value !== "object") {
        return value == null
            ? "The agent did not return a response."
            : String(value);
    }

    const textKeys = [
        "answer", "finalAnswer", "response", "message",
        "content", "output", "explanation", "summary", "text"
    ];

    let answer = "";
    for (const key of textKeys) {
        if (typeof value[key] === "string" && value[key].trim()) {
            answer = value[key].trim();
            break;
        }
    }

    const codeKeys = ["code", "generatedCode", "sourceCode"];
    let code = "";
    for (const key of codeKeys) {
        if (typeof value[key] === "string" && value[key].trim()) {
            code = value[key].trim();
            break;
        }
    }

    const language =
        typeof value.language === "string" &&
        /^[a-zA-Z0-9_+#.-]{1,30}$/.test(value.language)
            ? value.language
            : "";

    const fileKeys = ["generatedFiles", "discoveredFiles", "files"];
    let files = [];

    for (const key of fileKeys) {
        if (Array.isArray(value[key]) && value[key].length) {
            files = value[key];
            break;
        }
    }

    const sections = [];

    if (answer) sections.push(answer);

    if (code) {
        sections.push(
            "```" + language + "\n" + code + "\n```"
        );
    }

    const fileNames = files.map((file) => {
        if (typeof file === "string") {
            return file.split(/[\\/]/).pop() || file;
        }

        if (file && typeof file === "object") {
            const name = file.name || file.filename ||
                file.fileName || file.path;

            if (typeof name === "string" && name.trim()) {
                return name.split(/[\\/]/).pop() || name;
            }
        }

        return "";
    }).filter(Boolean);

    if (fileNames.length) {
        sections.push(
            "**" + (value.generatedFiles ? "Generated files" : "Related files") +
            "**\n" + fileNames.map((name) => "- " + name).join("\n")
        );
    }

    if (sections.length) return sections.join("\n\n");

    return "The agent returned task metadata, but no final answer was provided. Please retry the task or check the agent response.";
}
/* END LORVYA-ULTRAFLASH-RESPONSE-FORMATTER */

async function sendTask() {
    const task = taskInput?.value.trim();

    if (!task) {
        if (fileInput?.files?.length) {
            await uploadSelectedFiles();
        } else {
            taskInput?.focus();
        }
        return;
    }
    const auth = getStoredAuth();

    if (!auth?.token) {
        addMessage(
            "Please log in before using the LORVYA.",
            "agent"
        );

        setAuthMode("login");
        openAccountModal();
        return;
    }

    const conversationHistory = window.lorvyaConversationHistory.slice(-12);

    window.lorvyaCurrentTask = task;
    addMessage(task, "user");

    if (taskInput) taskInput.value = "";

    if (sendButton) {
        sendButton.disabled = true;
        sendButton.setAttribute("aria-label", "Sending message");
        sendButton.classList.add("is-loading");
    }

    const startedAt = Date.now();
    let requestSucceeded = false;
    const activity = document.createElement("div");
    activity.className = "task-activity";
    activity.textContent = "Working...";
    if (chat) chat.appendChild(activity);

    const activityTimer = window.setInterval(() => {
        const seconds = Math.floor((Date.now() - startedAt) / 1000);
        activity.textContent = `Working... ${seconds}s`;
    }, 1000);

    try {
        const response = await fetch("/api/agent", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${auth.token}`
            },
            body: JSON.stringify({ task, history: conversationHistory })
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

        const result = formatAgentResult(data.result);
        addMessage(result, "agent");
        const previewMatch = result.match(/(?:Web app created successfully\.[\s\S]*?Location:\s*[^\r\n]*?|\b)(app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)\b/i);
        if (previewMatch) {
            window.lorvyaLatestGeneratedAppId = previewMatch[1];
            window.dispatchEvent(new CustomEvent("lorvya:app-created", {
                detail: { appId: previewMatch[1] }
            }));
        }
        window.lorvyaFullConversationMessages.push(
            { role: "user", content: task },
            { role: "assistant", content: result }
        );

        const conversationText = window.lorvyaFullConversationMessages
            .map((message) => message.content)
            .join("\n");

        const restoredMatch = conversationText.match(
            /(?:Web app created successfully\.[\s\S]*?Location:\s*[^\r\n]*?|\b)(app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)\b/i
        );

        const latestAppId = previewMatch
            ? previewMatch[1]
            : (restoredMatch ? restoredMatch[1] : null);

        window.lorvyaLatestGeneratedAppId = latestAppId;

        if (!previewMatch) {
            window.dispatchEvent(new CustomEvent("lorvya:app-created", {
                detail: { appId: latestAppId }
            }));
        }

        window.lorvyaConversationHistory =
            window.lorvyaFullConversationMessages.slice(-12).map((message) => ({
                role: message.role,
                content: message.content
            }));

        await saveCurrentConversation();
        requestSucceeded = true;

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
        approvalController.abort();
        window.clearInterval(activityTimer);
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        activity.textContent = requestSucceeded
            ? `Completed in ${elapsed}s`
            : `Request ended in ${elapsed}s`;
        if (sendButton) {
            sendButton.disabled = false;
            sendButton.setAttribute("aria-label", "Send message");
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
        new Notification("LORVYA", {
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
        "Reset LORVYA preferences? Your account and conversations will be preserved."
    );

    if (!confirmed) return;

    const preferenceKeys = [
        "theme",
        "model",
        "notifications",
        "autonomous",
        "autoTests"
    ];

    preferenceKeys.forEach((key) => {
        localStorage.removeItem(key);
    });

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
                "Create an account for your LORVYA.";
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
                "Sign in to your LORVYA account.";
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

        if (sidebarAccountIcon) sidebarAccountIcon.textContent = "ÃƒÂ°Ã…Â¸Ã¢â‚¬ËœÃ‚Â¤";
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
    if (profileMenuPlan) profileMenuPlan.textContent = "Free plan";

    const auth = getStoredAuth();

    if (!auth) {
        if (profileMenuAvatar) profileMenuAvatar.textContent = "ÃƒÂ°Ã…Â¸Ã¢â‚¬ËœÃ‚Â¤";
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
        if (profileModalAvatar) profileModalAvatar.textContent = "ÃƒÂ°Ã…Â¸Ã¢â‚¬ËœÃ‚Â¤";
        if (profileModalName) profileModalName.textContent = "Guest User";
        if (profileModalEmail) profileModalEmail.textContent = "Not signed in";
        if (profileDetailName) profileDetailName.textContent = "Guest User";
        if (profileDetailEmail) profileDetailEmail.textContent = "Not signed in";
        if (profileDetailStatus) profileDetailStatus.textContent = "Signed out";
        if (profileDetailCreated) profileDetailCreated.textContent = "ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â";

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
        loadRecentConversations();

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
    window.lorvyaCurrentConversationId = null;
    window.lorvyaConversationHistory = [];
    window.lorvyaFullConversationMessages = [];
    document.querySelectorAll(".sidebar-recent-item").forEach((item) => {
        item.classList.remove("active");
        item.removeAttribute("aria-current");
    });
    loadRecentConversations();

    closeProfileMenu();
    closeProfileModalPanel();

    updateAccountUI();
    updateProfileMenu();
    updateProfileModal();
}

let googleSignInInitialized = false;

function loadGoogleIdentityServices() {
    if (window.google?.accounts?.id) {
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        let script = document.querySelector(
            'script[data-google-identity-services]'
        );

        const timeout = window.setTimeout(() => {
            reject(new Error("Google sign-in took too long to load."));
        }, 15000);

        const finish = (error) => {
            window.clearTimeout(timeout);

            if (error) {
                reject(error);
            } else if (window.google?.accounts?.id) {
                resolve();
            } else {
                reject(new Error("Google sign-in could not be initialized."));
            }
        };

        if (script) {
            script.addEventListener("load", () => finish(), { once: true });
            script.addEventListener(
                "error",
                () => finish(new Error("Could not load Google sign-in.")),
                { once: true }
            );
            return;
        }

        script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.dataset.googleIdentityServices = "true";
        script.onload = () => finish();
        script.onerror = () =>
            finish(new Error("Could not load Google sign-in."));

        document.head.appendChild(script);
    });
}

async function completeGoogleAuthentication(response) {
    if (!response?.credential) {
        throw new Error("Google did not return a valid sign-in credential.");
    }

    const result = await fetch("/api/auth/google", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            credential: response.credential
        })
    });

    const data = await result.json();

    if (!result.ok || !data.success || !data.token || !data.user) {
        throw new Error(data.error || "Google sign-in failed.");
    }

    localStorage.setItem("authToken", data.token);
    localStorage.setItem("authUser", JSON.stringify(data.user));

    closeAccountModalPanel();
    updateAccountUI();
    updateProfileMenu();
    updateProfileModal();
    loadRecentConversations();
}

async function initializeGoogleSignIn() {
    if (!googleAuthButton || googleSignInInitialized) {
        return;
    }

    try {
        const configResponse = await fetch("/api/auth/google/config", {
            cache: "no-store"
        });

        const config = await configResponse.json();

        if (!configResponse.ok || !config.success || !config.clientId) {
            throw new Error(
                config.error || "Google sign-in is not configured."
            );
        }

        await loadGoogleIdentityServices();

        window.google.accounts.id.initialize({
            client_id: config.clientId,
            callback: async (credentialResponse) => {
                try {
                    await completeGoogleAuthentication(credentialResponse);
                } catch (error) {
                    console.error("Google sign-in error:", error);
                    alert(
                        error instanceof Error
                            ? error.message
                            : "Google sign-in failed. Please try again."
                    );
                }
            }
        });

        const buttonWidth = Math.min(
            400,
            Math.max(200, googleAuthButton.clientWidth || 320)
        );

        window.google.accounts.id.renderButton(googleAuthButton, {
            type: "standard",
            theme: "outline",
            size: "large",
            text: "continue_with",
            shape: "rectangular",
            logo_alignment: "left",
            width: buttonWidth
        });

        googleSignInInitialized = true;
    } catch (error) {
        console.error("Google sign-in initialization error:", error);

        googleAuthButton.textContent = "Google sign-in unavailable";
        googleAuthButton.setAttribute("aria-disabled", "true");
        googleAuthButton.title =
            error instanceof Error ? error.message : "Google sign-in unavailable.";
    }
}

function handleSocialAuth(provider) {
    alert(
        `${provider} authentication will be connected after OAuth is configured.`
    );
}

initializeGoogleSignIn();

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

const upgradePlanPanel = document.getElementById("upgradePlanPanel");
const closeUpgradePlan = document.getElementById("closeUpgradePlan");

function openUpgradePlanPanel() {
    upgradePlanPanel?.classList.add("open");
    upgradePlanPanel?.setAttribute("aria-hidden", "false");
}

function closeUpgradePlanPanel() {
    upgradePlanPanel?.classList.remove("open");
    upgradePlanPanel?.setAttribute("aria-hidden", "true");
}

upgradePlanButton?.addEventListener("click", () => {
    closeProfileMenu();
    openUpgradePlanPanel();
});

closeUpgradePlan?.addEventListener("click", closeUpgradePlanPanel);

upgradePlanPanel?.addEventListener("click", (event) => {
    if (event.target === upgradePlanPanel) closeUpgradePlanPanel();
});

personalizationButton?.addEventListener("click", () => {
    closeProfileMenu();
    openSettings();
    themeSelect?.focus();
});

helpMenuButton?.addEventListener("click", () => {
    closeProfileMenu();
    window.alert("LORVYA AI HELP\n\n1. Start a conversation: Enter your task in the message box and send it.\n\n2. Choose a model: Open Settings and select an available model.\n\n3. Personalization: Change your theme and preferences in Settings.\n\n4. Account: Open your profile to view account details or log out.\n\n5. Sidebar: Access recent conversations and navigation. Resize or collapse the sidebar on supported desktop layouts.\n\n6. Plans: Plans marked Coming soon are not available for purchase yet.\n\nSecurity: Never share passwords, API keys, or authentication tokens.");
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

const uploadButton = document.getElementById("uploadButton");
const fileInput = document.getElementById("fileInput");
const selectedFilesDisplay = document.getElementById("selectedFiles");

function displaySelectedFiles() {
    if (!fileInput || !selectedFilesDisplay) return;

    const files = Array.from(fileInput.files || []);
    selectedFilesDisplay.textContent = files.map(file => file.name).join(", ");
    if (uploadButton) {
        uploadButton.setAttribute("aria-label", files.length
            ? "Open menu; " + files.length + (files.length === 1 ? " file selected" : " files selected")
            : "Open attachment and tools menu");
        uploadButton.title = "Add files or tools";
    }
}

async function uploadSelectedFiles() {
    const files = Array.from(fileInput?.files || []);
    if (!files.length) {
        fileInput?.click();
        return;
    }

    if (files.length > 10 || files.some(file => file.size > 5 * 1024 * 1024)) {
        addMessage("Select up to 10 files, each no larger than 5 MB.", "agent");
        return;
    }

    const auth = getStoredAuth();
    if (!auth?.token) {
        addMessage("Please log in before uploading files.", "agent");
        setAuthMode("login");
        openAccountModal();
        return;
    }

    const formData = new FormData();
    files.forEach(file => formData.append("files", file));

    if (uploadButton) {
        uploadButton.disabled = true;
        uploadButton.textContent = "+";
    }

    try {
        const response = await fetch("/api/upload", {
            method: "POST",
            headers: { Authorization: "Bearer " + auth.token },
            body: formData
        });
        const data = await response.json();

        if (response.status === 401) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("authUser");
            updateAccountUI();
            updateProfileMenu();
            updateProfileModal();
            addMessage("Your session has expired. Please log in again.", "agent");
            setAuthMode("login");
            openAccountModal();
            return;
        }

        if (!response.ok || data.success !== true) {
            throw new Error(data.error || "Upload failed.");
        }

        addMessage("Uploaded successfully: " + data.files.join(", "), "agent");
        fileInput.value = "";
        displaySelectedFiles();
    } catch (error) {
        addMessage("Upload failed: " + (error instanceof Error ? error.message : "Unexpected error."), "agent");
    } finally {
        if (uploadButton) {
            uploadButton.disabled = false;
            uploadButton.textContent = "+";
        }
    }
}

/* STEP 176: Plus click is handled by the menu. */

fileInput?.addEventListener("change", displaySelectedFiles);

/* Main controls */
sendButton?.addEventListener("click", sendTask);

taskInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendTask();
    }
});

newTaskButton?.addEventListener("click", clearChat);

// STEP 187 - Sidebar Navigation Actions (PHASE 1 CONNECTED)
(() => {
 const buttons=[...document.querySelectorAll(".sidebar-nav-item")];
 const chat=document.getElementById("chat");
 const recent=document.querySelector(".recent-projects");
 if(!buttons.length||!chat)return;
 let page=document.getElementById("lorvyaNavigationPage");
 if(!page){page=document.createElement("section");page.id="lorvyaNavigationPage";page.className="lorvya-navigation-page";page.hidden=true;page.setAttribute("aria-live","polite");chat.parentElement?.insertBefore(page,chat);}
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
 const note=(root,msg)=>{const n=el("p","lorvya-nav-notice",msg);n.setAttribute("role","status");root.append(n);return n;};
 const action=(root,label,fn)=>{const b=el("button","lorvya-nav-action",label);b.type="button";b.addEventListener("click",fn);root.append(b);return b;};
 const begin=(title,sub)=>{page.replaceChildren();const h=el("header","lorvya-nav-page-header");h.append(el("h2","",title),el("p","",sub));page.append(h);page.hidden=false;chat.hidden=true;if(recent)recent.hidden=true;return page;};
 const active=b=>buttons.forEach(x=>{const yes=x===b;x.classList.toggle("active",yes);if(yes)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current");});
 const home=()=>{page.hidden=true;chat.hidden=false;if(recent)recent.hidden=false;document.getElementById("navigationNotice")?.remove();};
 const chats=()=>{page.hidden=true;chat.hidden=false;if(recent)recent.hidden=true;document.getElementById("navigationNotice")?.remove();if(typeof loadRecentConversations==="function")loadRecentConversations();};
 async function projects(){
  const root=begin("Projects","Your local development workspace.");const status=note(root,"Loading project information...");
  try{
   const r=await fetch("/api/local-project",{cache:"no-store",credentials:"same-origin"});const d=await r.json();status.remove();
   if(!r.ok||!d.success){note(root,d.error||"Project information unavailable.");return;}
   const card=el("article","lorvya-nav-card");card.append(el("h3","",d.name||"Local project"),el("p","","Status: "+(d.status||"Unknown")),el("p","","Files: "+(d.fileCount??"â€”")),el("p","","Test files: "+(d.testFileCount??"â€”")),el("code","lorvya-nav-path",d.path||""));action(card,"Refresh",()=>projects());root.append(card);
   root.append(el("h3","lorvya-nav-section-title","Workspace files"));
   const fr=await fetch("/api/local-project/files",{cache:"no-store",credentials:"same-origin"});const fd=await fr.json();
   if(!fr.ok||!fd.success){note(root,fd.error||"Could not load files.");return;}
   const ul=el("ul","lorvya-nav-file-list");const files=Array.isArray(fd.files)?fd.files:[];
   if(!files.length)ul.append(el("li","","No files returned."));
   files.slice(0,100).forEach(f=>ul.append(el("li","",typeof f==="string"?f:(f.path||f.name||"Workspace item"))));root.append(ul);
   if(files.length>100)note(root,"Showing first 100 files.");
  }catch(e){status.textContent="Project loading failed: "+(e.message||"Network error");}
 }
 function usePrompt(name,prompt){home();const input=document.getElementById("taskInput");if(input){input.value=prompt;input.focus();input.dispatchEvent(new Event("input",{bubbles:true}));}const n=el("p","navigation-notice",name+" prompt added. Review it and press Send.");chat.prepend(n);}
 function templates(){
  const root=begin("Templates","Choose a starter brief. Review it before sending to the agent.");
  const items=[["Portfolio website","Create a responsive personal portfolio with Home, About, Projects, Skills and Contact sections."],["Business landing page","Create a responsive business landing page with hero, services, benefits, testimonials and contact."],["AI SaaS dashboard","Create an accessible AI SaaS dashboard with sidebar, overview cards, activity and settings."],["Quiz application","Create an interactive quiz app with multiple choice questions, score tracking and restart."],["Product showcase","Create a responsive product showcase with product cards, features and calls to action."]];
  const grid=el("div","lorvya-nav-card-grid");items.forEach(([name,prompt])=>{const c=el("article","lorvya-nav-card");c.append(el("h3","",name),el("p","",prompt));action(c,"Use template",()=>usePrompt(name,prompt));grid.append(c);});root.append(grid);
 }
 function tools(){
  const root=begin("Tools","Tools currently supported by your workspace backend.");
  const card=el("article","lorvya-nav-card");card.append(el("h3","","Project tests"),el("p","","Runs the existing authenticated test runner in your user workspace."));
  const output=el("pre","lorvya-nav-output","Test results will appear here.");
  const run=action(card,"Run project tests",async()=>{let token="";try{token=(localStorage.getItem("authToken")||"").replace(/^["']|["']$/g,"");}catch{}if(!token){output.textContent="Please sign in first.";return;}run.disabled=true;output.textContent="Running tests...";try{const r=await fetch("/api/tools/run-tests",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:"{}"});const d=await r.json();if(!r.ok||!d.success)throw Error(d.error||"Test request failed ("+r.status+")");output.textContent=typeof d.result==="string"?d.result:JSON.stringify(d.result,null,2);}catch(e){output.textContent=e.message||"Test run failed.";}finally{run.disabled=false;}});
  card.append(output);root.append(card);
  const workspace=el("article","lorvya-nav-card");workspace.append(el("h3","","Code, Preview and Files"),el("p","","Open the existing workspace panel to use its Code, Preview, Files and Chat tabs."));action(workspace,"Open workspace",()=>{document.querySelector('[data-lorvya-panel-tab="code"]')?.click();document.getElementById("lorvyaToolsPanel")?.scrollIntoView({behavior:"smooth"});});root.append(workspace);
 }
 function explore(){
  const root=begin("Explore","Ideas you can start building with LORVYA.");
  const items=[["AI study assistant","Build an AI study assistant with subject selection, study planner, notes and quiz mode."],["Expense tracker","Build an expense tracker with transactions, categories, monthly totals and charts."],["Task manager","Build a task manager with add, edit, complete, delete, filters and local persistence."],["Video tools dashboard","Build a video creator dashboard with project cards, upload area, editing options and export settings."]];
  const grid=el("div","lorvya-nav-card-grid");items.forEach(([name,prompt])=>{const c=el("article","lorvya-nav-card");c.append(el("h3","",name),el("p","",prompt));action(c,"Start idea",()=>usePrompt(name,prompt));grid.append(c);});root.append(grid);
 }
 function settings(){
  page.hidden=true;chat.hidden=false;if(recent)recent.hidden=true;
  const candidates=[document.getElementById("settingsButton"),document.querySelector('[data-action="settings"]'),document.querySelector('[aria-controls="settingsPanel"]')].filter(Boolean);
  if(candidates[0]){candidates[0].click();return;}
  const panel=document.getElementById("settingsPanel");if(panel){panel.hidden=false;panel.classList.add("open","active");panel.scrollIntoView({behavior:"smooth",block:"center"});return;}
  const root=begin("Settings","Your existing settings remain unchanged.");note(root,"Open Settings from your account/profile menu. The current settings panel could not be located automatically.");
 }
 buttons.forEach(b=>b.addEventListener("click",()=>{active(b);switch(b.dataset.navPage){case"Home":home();break;case"Chats":chats();break;case"Projects":void projects();break;case"Templates":templates();break;case"Tools":tools();break;case"Explore":explore();break;case"Settings":settings();break;default:home();}}));
})();
// END STEP 187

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

// STEP 129 - Mobile drawer visibility and account menu fix
(() => {
    const toggle = document.getElementById("mobileMenuToggle");
    const overlay = document.getElementById("mobileSidebarOverlay");
    const sidebar = document.querySelector(".sidebar");
    const profileMenu = document.getElementById("profileMenu");

    if (!toggle || !overlay || !sidebar) return;

    const mobile = () => window.matchMedia("(max-width: 700px)").matches;

    const closeDrawer = () => {
        document.body.classList.remove("mobile-sidebar-open");
        sidebar.style.setProperty("transform", "translateX(-105%)", "important");
        overlay.style.setProperty("display", "none", "important");
        profileMenu?.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation");
    };

    const openDrawer = () => {
        document.body.classList.add("mobile-sidebar-open");
        sidebar.style.setProperty("position", "fixed", "important");
        sidebar.style.setProperty("left", "0", "important");
        sidebar.style.setProperty("top", "0", "important");
        sidebar.style.setProperty("bottom", "0", "important");
        sidebar.style.setProperty("height", "100dvh", "important");
        sidebar.style.setProperty("width", "min(285px, 85vw)", "important");
        sidebar.style.setProperty("z-index", "5002", "important");
        sidebar.style.setProperty("visibility", "visible", "important");
        sidebar.style.setProperty("opacity", "1", "important");
        sidebar.style.setProperty("transform", "translateX(0)", "important");
        overlay.style.setProperty("position", "fixed", "important");
        overlay.style.setProperty("inset", "0", "important");
        overlay.style.setProperty("z-index", "5001", "important");
        overlay.style.setProperty("display", "block", "important");
        profileMenu?.classList.add("open");
        if (typeof updateProfileMenu === "function") updateProfileMenu();
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close navigation");
    };

    toggle.addEventListener("click", () => {
        if (!mobile()) return;
        if (document.body.classList.contains("mobile-sidebar-open")) {
            closeDrawer();
        } else {
            openDrawer();
        }
    });

    overlay.addEventListener("click", closeDrawer);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeDrawer();
    });

    window.addEventListener("resize", () => {
        if (!mobile()) {
            closeDrawer();
            sidebar.style.removeProperty("transform");
            sidebar.style.removeProperty("position");
            sidebar.style.removeProperty("left");
            sidebar.style.removeProperty("top");
            sidebar.style.removeProperty("bottom");
            sidebar.style.removeProperty("height");
            sidebar.style.removeProperty("width");
            sidebar.style.removeProperty("z-index");
            sidebar.style.removeProperty("visibility");
            sidebar.style.removeProperty("opacity");
            overlay.style.removeProperty("position");
            overlay.style.removeProperty("inset");
            overlay.style.removeProperty("z-index");
            overlay.style.removeProperty("display");
        }
    });
})();
// STEP 169 - Plus menu
(() => {
    const plusButton = document.getElementById("uploadButton");
    const plusMenu = document.getElementById("plusMenu");
    const attachOption = document.getElementById("plusAttachFiles");
    const suggestOption = document.getElementById("plusSuggestPrompt");
    const picker = document.getElementById("fileInput");
    const promptBox = document.getElementById("taskInput");

    if (!plusButton || !plusMenu || !attachOption || !suggestOption || !picker || !promptBox) return;

    const closeMenu = () => {
        plusMenu.hidden = true;
        plusButton.setAttribute("aria-expanded", "false");
    };

    plusButton.addEventListener("click", (event) => {
        event.stopPropagation();
        plusMenu.hidden = !plusMenu.hidden;
        plusButton.setAttribute("aria-expanded", String(!plusMenu.hidden));
    });

    plusMenu.addEventListener("click", (event) => event.stopPropagation());

    document.addEventListener("click", closeMenu);
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") closeMenu();
    });

    attachOption.addEventListener("click", () => {
        closeMenu();
        picker.click();
    });

    suggestOption.addEventListener("click", () => {
        closeMenu();
        if (!promptBox.value.trim()) {
            promptBox.value = "Help me plan the next steps for my project.";
        }
        promptBox.focus();
        promptBox.dispatchEvent(new Event("input", { bubbles: true }));
    });
})();
/* STEP 189 - Clean Navigation Views */
(() => {
    const originalWelcome = document.querySelector("#chat .welcome");
    const originalSuggestions = document.querySelector("#chat .suggestions");
    const navButtons = document.querySelectorAll(".sidebar-nav-item");

    navButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const home = button.dataset.navPage === "Home";

            if (originalWelcome) originalWelcome.hidden = !home;
            if (originalSuggestions) originalSuggestions.hidden = !home;

            const notice = document.getElementById("navigationNotice");
            if (notice && home) notice.remove();
        });
    });
})();
/* END STEP 189 */
// STEP 243T - Header shortcuts
document.getElementById("lorvyaSearchButton")?.addEventListener("click", () => document.getElementById("taskInput")?.focus());
document.getElementById("lorvyaWorkspaceButton")?.addEventListener("click", () => document.querySelector(".lorvya-current-project")?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
document.getElementById("lorvyaThemeButton")?.addEventListener("click", () => {
    const selector = document.getElementById("themeSelect");
    if (!selector) return;
    selector.value = selector.value === "dark" ? "light" : "dark";
    selector.dispatchEvent(new Event("change", { bubbles: true }));
});
document.getElementById("lorvyaNotificationsButton")?.addEventListener("click", () => {
    openSettings();
    document.getElementById("notificationsToggle")?.scrollIntoView({ behavior: "smooth", block: "center" });
});
document.getElementById("lorvyaProfileButton")?.addEventListener("click", () => { closeProfileMenu(); openProfileModal(); });


// STEP 243V - Create Project shortcut
document.getElementById("lorvyaCreateProjectButton")?.addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    if (!input) return;
    input.value = "Help me create a new software project. First ask me for the project name, purpose, preferred technology, and required features. Then propose a safe implementation plan before making changes.";
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
});

// STEP 243W - Analyze Code shortcut
document.getElementById("lorvyaAnalyzeCodeButton")?.addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    if (!input) return;
    input.value = "Analyze my software project. Review its architecture, identify potential bugs and security risks, and recommend improvements. Explain findings clearly before suggesting code changes.";
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
});

// STEP 243BC - Run Tests API integration
document.getElementById("lorvyaRunTestsButton")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;

    const auth = getStoredAuth();

    if (!auth?.token) {
        addMessage("Please log in before running project tests.", "agent");
        setAuthMode("login");
        openAccountModal();
        return;
    }

    if (!window.confirm("Run the tests for your current LORVYA AI project? Tests will execute in the configured sandbox.")) {
        return;
    }

    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    addMessage("Running project tests in the sandbox. Please wait...", "agent");

    try {
        const response = await fetch("/api/tools/run-tests", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${auth.token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({})
        });

        let data;
        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (response.status === 401) {
            addMessage("Your session has expired. Please log in again before running tests.", "agent");
            setAuthMode("login");
            openAccountModal();
            return;
        }

        if (!response.ok || !data?.success) {
            addMessage(
                `Could not run project tests: ${data?.error || `HTTP ${response.status}`}`,
                "agent"
            );
            return;
        }

        const result = data.result;
        if (!result || typeof result !== "object") {
            addMessage("The server returned an invalid test result.", "agent");
            return;
        }

        const passed = result.success === true;
        const output = [
            `Project tests ${passed ? "completed successfully" : "finished with failures"}.`,
            `Command: ${result.command || "Not reported"}`,
            `Exit code: ${result.exitCode ?? "Not reported"}`,
            "",
            "Standard output:",
            String(result.stdout || "(no output)"),
            "",
            "Errors:",
            String(result.stderr || "(none reported)")
        ].join("\n");

        addMessage(output, "agent");
    } catch (error) {
        addMessage(
            `Unable to contact the test service: ${
                error instanceof Error ? error.message : "Unknown network error."
            }`,
            "agent"
        );
    } finally {
        button.disabled = false;
        button.removeAttribute("aria-busy");
    }
});
// STEP 243Y - Explain Code shortcut
document.getElementById("lorvyaExplainCodeButton")?.addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    if (!input) return;
    input.value = "Explain my LORVYA AI codebase step by step. Start with the main application flow, describe the important files and their responsibilities, and explain technical terms clearly. Do not modify files.";
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
});

// STEP 243Z - Generate Image shortcut
document.getElementById("lorvyaGenerateImageButton")?.addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    if (!input) return;
    input.value = "Help me create an image. Ask me for the subject, visual style, aspect ratio, and any text to include. Then prepare a detailed image-generation prompt.";
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
});

// STEP 243AA - Web Search shortcut
document.getElementById("lorvyaWebSearchButton")?.addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    if (!input) return;
    input.value = "Help me research a topic using web search. Ask me what I want to investigate, then identify reliable sources, summarize the findings, and include source links. Do not invent search results.";
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
});


/* LORVYA-ULTRAFLASH-COMPOSER-STEP19B */
(() => {
    const root = document.querySelector(".composer-shell");
    if (!root || root.dataset.toolbarReady === "true") return;
    root.dataset.toolbarReady = "true";

    const input = document.getElementById("taskInput");
    const picker = document.getElementById("fileInput");
    const plus = document.getElementById("uploadButton");
    const menu = document.getElementById("plusMenu");
    const attach = document.getElementById("composerAttachButton");
    const tools = document.getElementById("composerToolsButton");
    const modeButtons = Array.from(
        root.querySelectorAll("[data-composer-mode]")
    );

    attach?.addEventListener("click", () => picker?.click());

    tools?.addEventListener("click", () => {
        if (!menu || !plus) return;
        menu.hidden = !menu.hidden;
        plus.setAttribute("aria-expanded", String(!menu.hidden));
    });

    modeButtons.forEach((button) => {
        button.addEventListener("click", () => {
            const mode = button.dataset.composerMode;
            const wasActive = button.classList.contains("is-active");

            modeButtons.forEach((item) => {
                item.classList.remove("is-active");
                item.setAttribute("aria-pressed", "false");
            });

            if (wasActive) {
                root.dataset.composerMode = "";
                if (input) input.placeholder = "Ask LORVYA AI...";
                return;
            }

            button.classList.add("is-active");
            button.setAttribute("aria-pressed", "true");
            root.dataset.composerMode = mode;

            const placeholders = {
                "web-search": "Describe what you want to search for...",
                "code": "Describe the code you want to create or change...",
                "image": "Describe the image you want to generate..."
            };

            if (input) {
                input.placeholder = placeholders[mode] || "Ask LORVYA AI...";
                input.focus();
            }
        });
    });
})();

// STEP 244W - Current Project Integration
(() => {
    const initializeCurrentProject = () => {
        const card = document.getElementById("lorvyaCurrentProject");
        if (!card || card.dataset.initialized === "true") return;

        card.dataset.initialized = "true";

        const name = document.getElementById("lorvyaProjectName");
        const projectPath = document.getElementById("lorvyaProjectPath");
        const files = document.getElementById("lorvyaProjectFiles");
        const tests = document.getElementById("lorvyaProjectTests");
        const status = document.getElementById("lorvyaProjectStatus");
        const live = document.getElementById("lorvyaProjectLive");
        const openButton = document.getElementById("lorvyaProjectOpen");
        const runButton = document.getElementById("lorvyaProjectRun");
        const resultBox = document.getElementById("lorvyaProjectResult");

        let currentPath = "";

        const showResult = (message, type) => {
            resultBox.hidden = false;
            resultBox.textContent = message;
            resultBox.dataset.state = type;
        };

        const loadProject = async () => {
            try {
                const response = await fetch("/api/local-project", {
                    method: "GET",
                    cache: "no-store",
                    credentials: "same-origin"
                });

                if (!response.ok) throw new Error("Local project information is unavailable.");

                const data = await response.json();
                if (!data.success) throw new Error(data.error || "Project information unavailable.");

                currentPath = data.path || "";
                name.textContent = data.name || "Local Project";
                projectPath.textContent = currentPath;
                projectPath.title = currentPath;
                files.textContent = Number(data.fileCount).toLocaleString();
                tests.textContent = Number(data.testFileCount).toLocaleString();
                status.textContent = data.status || "Unknown";
                live.textContent = "Local";
                live.dataset.state = data.status === "Ready" ? "ready" : "warning";
                openButton.disabled = !currentPath;
                runButton.disabled = data.status !== "Ready";
            } catch (error) {
                live.textContent = "Unavailable";
                live.dataset.state = "error";
                name.textContent = "Project unavailable";
                projectPath.textContent = error.message;
                status.textContent = "Offline";
                openButton.disabled = true;
                runButton.disabled = true;
            }
        };

        openButton.addEventListener("click", async () => {
            if (!currentPath) return;

            try {
                await navigator.clipboard.writeText(currentPath);
                showResult("Project folder path copied to clipboard.", "success");
                openButton.textContent = "Path Copied";
                window.setTimeout(() => {
                    openButton.textContent = "Copy Folder Path";
                }, 1800);
            } catch (error) {
                showResult("Clipboard access was denied. Select and copy the path shown above.", "error");
            }
        });

        runButton.addEventListener("click", async () => {
            runButton.disabled = true;
            runButton.textContent = "Running...";
            showResult("Running local project unit tests. Please wait...", "running");

            try {
                const response = await fetch("/api/local-project/run-tests", {
                    method: "POST",
                    cache: "no-store",
                    credentials: "same-origin"
                });

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.error || "The test request failed.");
                }

                const testResult = data.result;
                if (testResult.success) {
                    showResult(
                        "Tests passed.\n" + (testResult.stdout || "Test command completed successfully."),
                        "success"
                    );
                } else {
                    showResult(
                        "Tests failed (exit code " + testResult.exitCode + ").\n" +
                        (testResult.stderr || testResult.stdout || "No test output was returned."),
                        "error"
                    );
                }
            } catch (error) {
                showResult(error.message || "Could not run local project tests.", "error");
            } finally {
                runButton.disabled = false;
                runButton.textContent = "Run Tests";
            }
        });

        loadProject();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeCurrentProject, { once: true });
    } else {
        initializeCurrentProject();
    }
})();
// END STEP 244W
/* END LORVYA-ULTRAFLASH-COMPOSER-STEP19B */


/* ============================================================
   LORVYA-WORKSPACE-TOGGLE-STEP2
   Toggle the existing workspace without replacing its handlers.
   ============================================================ */

(() => {
    if (window.__lorvyaWorkspaceToggleStep2) return;
    window.__lorvyaWorkspaceToggleStep2 = true;

    const workspaceButtonSelector = [
        ".lorvya-workspace-button",
        '[aria-label="Workspace"]'
    ].join(",");

    document.addEventListener("click", (event) => {
        const button = event.target.closest("button");

        if (!button) return;

        const isWorkspaceButton =
            button.matches(workspaceButtonSelector) ||
            /^Workspace\b/i.test(
                (button.textContent || "").trim()
            );

        if (!isWorkspaceButton) return;

        const isOpen =
            document.body.classList.toggle("lv-workspace-open");

        button.setAttribute("aria-expanded", String(isOpen));
        button.setAttribute(
            "title",
            isOpen ? "Close workspace" : "Open workspace"
        );
    }, true);

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;

        if (document.body.classList.contains("lv-workspace-open")) {
            document.body.classList.remove("lv-workspace-open");

            const button = document.querySelector(
                ".lorvya-workspace-button, [aria-label='Workspace']"
            );

            button?.setAttribute("aria-expanded", "false");
        }
    });
})();

/* END LORVYA-WORKSPACE-TOGGLE-STEP2 */

/* ============================================================
   LORVYA-SIDEBAR-CONTROL-STEP4
   Desktop collapse control; mobile drawer untouched.
   ============================================================ */

(() => {
    if (window.__lorvyaSidebarControlStep4) return;
    window.__lorvyaSidebarControlStep4 = true;

    const sidebar = document.querySelector(".sidebar");
    const topbar = document.querySelector(".lorvya-topbar");
    const brand = document.querySelector(".lorvya-brand");

    if (!sidebar || !topbar || !brand) return;

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "lv-sidebar-toggle";
    toggle.setAttribute("aria-label", "Collapse sidebar");
    toggle.setAttribute("aria-expanded", "true");
    toggle.title = "Collapse sidebar";

    toggle.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2"></rect>
            <path d="M9 4v16"></path>
            <path d="m6 10 2 2-2 2"></path>
        </svg>
    `;

    brand.parentNode.insertBefore(toggle, brand);

    const updateToggle = () => {
        const collapsed = document.body.classList.contains("lv-sidebar-collapsed");

        toggle.setAttribute("aria-expanded", String(!collapsed));
        toggle.setAttribute(
            "aria-label",
            collapsed ? "Expand sidebar" : "Collapse sidebar"
        );
        toggle.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
    };

    toggle.addEventListener("click", () => {
        if (window.matchMedia("(max-width: 700px)").matches) return;

        document.body.classList.toggle("lv-sidebar-collapsed");
        updateToggle();
    });

    sidebar.querySelectorAll(".sidebar-nav-item").forEach((button) => {
        const label = (button.textContent || "").trim();
        if (label) button.title = label;
    });

    const newTask = sidebar.querySelector(".new-task");
    if (newTask) newTask.title = "New Task";

    const account = sidebar.querySelector("#accountButton");
    if (account) account.title = "Account";

    updateToggle();

    window.addEventListener("resize", () => {
        if (window.matchMedia("(max-width: 700px)").matches) {
            document.body.classList.remove("lv-sidebar-collapsed");
        }
        updateToggle();
    });
})();

/* END LORVYA-SIDEBAR-CONTROL-STEP4 */

/* ================================================================
   LORVYA-RESIZABLE-SIDEBAR-STEP8C-JS
   Desktop mouse and keyboard sidebar resizing.
   ================================================================ */

(() => {
    if (window.__lorvyaResizableSidebarStep8C) return;
    window.__lorvyaResizableSidebarStep8C = true;

    const DEFAULT_WIDTH = 215;
    const MIN_WIDTH = 180;
    const ABSOLUTE_MAX_WIDTH = 600;
    const STORAGE_KEY = "lorvya.sidebar.width.v1";

    const app = document.querySelector(".app");
    const sidebar = document.querySelector(".sidebar");
    const workspace = document.querySelector("#lorvyaToolsPanel");

    if (!app || !sidebar) {
        console.warn("[LORVYA] Sidebar resize: app or sidebar not found.");
        return;
    }

    let currentWidth = DEFAULT_WIDTH;
    let dragging = false;

    const isDesktop = () => window.innerWidth >= 851;

    function getMaximumWidth() {
        const appWidth = app.getBoundingClientRect().width;
        const workspaceWidth =
            workspace && getComputedStyle(workspace).display !== "none"
                ? workspace.getBoundingClientRect().width
                : 0;

        const reserved = workspaceWidth > 0 ? workspaceWidth + 420 : 420;
        return Math.max(
            MIN_WIDTH,
            Math.min(ABSOLUTE_MAX_WIDTH, appWidth - reserved)
        );
    }

    function clampWidth(value) {
        const number = Number(value);
        if (!Number.isFinite(number)) return DEFAULT_WIDTH;

        return Math.round(
            Math.max(MIN_WIDTH, Math.min(getMaximumWidth(), number))
        );
    }

    function applyWidth(value) {
        currentWidth = clampWidth(value);
        app.style.setProperty("--lv-sidebar-width", `${currentWidth}px`);
        return currentWidth;
    }

    function saveWidth() {
        try {
            localStorage.setItem(STORAGE_KEY, String(currentWidth));
        } catch (error) {
            console.warn("[LORVYA] Could not save sidebar width.", error);
        }
    }

    function readSavedWidth() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            return saved === null ? DEFAULT_WIDTH : clampWidth(saved);
        } catch {
            return DEFAULT_WIDTH;
        }
    }

    let handle = document.querySelector(".lv-sidebar-resizer");

    if (!handle) {
        handle = document.createElement("div");
        handle.className = "lv-sidebar-resizer";
        handle.setAttribute("role", "separator");
        handle.setAttribute("aria-label", "Resize sidebar");
        handle.setAttribute("aria-orientation", "vertical");
        handle.setAttribute("tabindex", "0");
        app.appendChild(handle);
    }

    function syncState() {
        if (!isDesktop()) {
            handle.style.display = "none";
            document.body.classList.remove("lv-sidebar-resizing");
            handle.classList.remove("is-dragging");
            dragging = false;
            return;
        }

        if (document.body.classList.contains("lv-sidebar-collapsed")) {
            handle.style.display = "none";
            return;
        }

        handle.style.display = "flex";
        applyWidth(currentWidth);
        handle.setAttribute("aria-valuemin", String(MIN_WIDTH));
        handle.setAttribute("aria-valuemax", String(Math.round(getMaximumWidth())));
        handle.setAttribute("aria-valuenow", String(currentWidth));
    }

    currentWidth = readSavedWidth();
    applyWidth(currentWidth);
    syncState();

    function startDrag(event) {
        if (!isDesktop() ||
            document.body.classList.contains("lv-sidebar-collapsed")) {
            return;
        }

        event.preventDefault();
        dragging = true;
        handle.classList.add("is-dragging");
        document.body.classList.add("lv-sidebar-resizing");

        if (handle.setPointerCapture && event.pointerId !== undefined) {
            try {
                handle.setPointerCapture(event.pointerId);
            } catch {}
        }
    }

    function moveDrag(event) {
        if (!dragging) return;

        const appRect = app.getBoundingClientRect();
        applyWidth(event.clientX - appRect.left);
        syncState();
    }

    function finishDrag() {
        if (!dragging) return;

        dragging = false;
        handle.classList.remove("is-dragging");
        document.body.classList.remove("lv-sidebar-resizing");
        saveWidth();
        syncState();
    }

    handle.addEventListener("pointerdown", startDrag);
    window.addEventListener("pointermove", moveDrag);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    window.addEventListener("blur", finishDrag);

    handle.addEventListener("dblclick", (event) => {
        event.preventDefault();
        applyWidth(DEFAULT_WIDTH);
        saveWidth();
        syncState();
    });

    handle.addEventListener("keydown", (event) => {
        let next = currentWidth;

        if (event.key === "ArrowLeft") next -= 10;
        else if (event.key === "ArrowRight") next += 10;
        else if (event.key === "Home") next = MIN_WIDTH;
        else if (event.key === "End") next = getMaximumWidth();
        else if (event.key === "Enter") next = DEFAULT_WIDTH;
        else return;

        event.preventDefault();
        applyWidth(next);
        saveWidth();
        syncState();
    });

    const observer = new MutationObserver(syncState);
    observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["class"]
    });

    window.addEventListener("resize", syncState);

    console.info("[LORVYA] Resizable sidebar Step 8C initialized.");
})();

/* END LORVYA-RESIZABLE-SIDEBAR-STEP8C-JS */





/* LORVYA_PHASE2_TOOLS_EXPLORE_BEGIN
   Additive navigation implementation. Existing page handlers remain intact. */
(() => {
    "use strict";

    const navItems = Array.from(document.querySelectorAll(".sidebar-nav-item[data-nav-page]"));
    const chatPanel = document.getElementById("chat");
    if (!navItems.length || !chatPanel) return;

    // LORVYA_PHASE2B_MAIN_LAYOUT_FIX
    const patchId = "lorvyaPhase2Page";
    const mainRegion = document.querySelector(".app > .main") || document.querySelector(".main");
    const topbar = mainRegion ? mainRegion.querySelector(":scope > .topbar") : null;
    let pageNode = document.getElementById(patchId);
    let savedHiddenStates = null;

    function authToken() {
        try {
            if (typeof getStoredAuth === "function") {
                const auth = getStoredAuth();
                if (auth && auth.token) return auth.token;
            }
        } catch (_) {}
        try { return localStorage.getItem("authToken") || ""; }
        catch (_) { return ""; }
    }

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function createButton(label, className, handler) {
        const button = make("button", className || "lorvya-p2-button", label);
        button.type = "button";
        button.addEventListener("click", handler);
        return button;
    }

    function setPageVisible(visible) {
        if (!mainRegion) {
            throw new Error("The main workspace container was not found.");
        }

        if (visible) {
            if (!pageNode) {
                pageNode = make("section", "lorvya-p2-page");
                pageNode.id = patchId;
                pageNode.setAttribute("aria-live", "polite");
                pageNode.setAttribute("aria-label", "LORVYA workspace page");
            }

            // Render as a direct child of .main, after the persistent topbar.
            if (!pageNode.isConnected) {
                if (topbar && topbar.parentElement === mainRegion) {
                    topbar.insertAdjacentElement("afterend", pageNode);
                } else {
                    mainRegion.prepend(pageNode);
                }
            }

            if (!savedHiddenStates) {
                savedHiddenStates = new Map();
                Array.from(mainRegion.children).forEach((child) => {
                    if (child === topbar || child === pageNode) return;
                    savedHiddenStates.set(child, child.hidden);
                    child.hidden = true;
                });
            } else {
                Array.from(mainRegion.children).forEach((child) => {
                    if (child !== topbar && child !== pageNode) child.hidden = true;
                });
            }

            pageNode.hidden = false;
            mainRegion.classList.add("lorvya-p2-active");
        } else {
            if (pageNode) pageNode.remove();

            if (savedHiddenStates) {
                savedHiddenStates.forEach((wasHidden, child) => {
                    if (child && child.isConnected) child.hidden = wasHidden;
                });
                savedHiddenStates = null;
            }

            if (mainRegion) mainRegion.classList.remove("lorvya-p2-active");
        }
    }
    function pageHeader(eyebrow, title, description) {
        const header = make("header", "lorvya-p2-header");
        header.append(
            make("p", "lorvya-p2-eyebrow", eyebrow),
            make("h2", "lorvya-p2-title", title),
            make("p", "lorvya-p2-description", description)
        );
        return header;
    }

    function addPromptCard(container, title, description, prompt, icon) {
        const card = make("article", "lorvya-p2-card");
        const mark = make("span", "lorvya-p2-icon", icon || "âœ¦");
        mark.setAttribute("aria-hidden", "true");
        card.append(mark, make("h3", "lorvya-p2-card-title", title),
            make("p", "lorvya-p2-card-description", description));
        card.append(createButton("Use prompt", "lorvya-p2-button", () => {
            const input = document.getElementById("taskInput");
            if (!input) {
                window.alert("The task input was not found. Return to Home and try again.");
                return;
            }
            input.value = prompt;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
            const home = navItems.find((item) => item.dataset.navPage === "Home");
            home?.click();
        }));
        container.append(card);
    }

    function renderExplore() {
        setPageVisible(true);
        pageNode.replaceChildren();
        pageNode.append(pageHeader(
            "DISCOVER LORVYA",
            "Explore",
            "Start with a ready-made idea, then review and send it through your normal LORVYA workflow."
        ));
        const grid = make("div", "lorvya-p2-grid");
        addPromptCard(grid, "Build a web app", "Plan a responsive app with a clean interface.",
            "Create a responsive web application. First inspect the existing project, propose a plan, and ask for approval before making file changes.", "âŒ˜");
        addPromptCard(grid, "Debug an issue", "Investigate an error and explain the safest fix.",
            "Inspect the current project for the issue I describe. Identify the likely cause, explain the proposed fix, and request approval before changing files.", "âŒ•");
        addPromptCard(grid, "Review code", "Check code quality, reliability, and security.",
            "Review the current project for bugs, maintainability, and security risks. Report findings with file references. Do not modify files unless I explicitly approve.", "âŒ˜");
        addPromptCard(grid, "Create a landing page", "Draft a polished product landing page.",
            "Plan a modern, responsive product landing page that matches the existing project's design system. Inspect first and request approval before editing files.", "âœ§");
        addPromptCard(grid, "Explain a project", "Understand folders, modules, and data flow.",
            "Explain the architecture of the current project, including its main folders, entry points, important modules, and data flow. Keep the inspection read-only.", "âŒ‚");
        addPromptCard(grid, "Write tests", "Identify important test cases before implementation.",
            "Inspect the current project and recommend a prioritized test plan for important user flows, edge cases, and security boundaries. Do not change files yet.", "âœ“");
        pageNode.append(grid);
    }

    async function runProjectTests(button, output) {
        const token = authToken();
        if (!token) {
            output.textContent = "Please log in to run tests. Your existing account and authentication flow are unchanged.";
            const accountButton = document.getElementById("profileButton") ||
                document.getElementById("accountButton");
            accountButton?.click();
            return;
        }

        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        output.textContent = "Running the authenticated project test suiteâ€¦";
        try {
            const response = await fetch("/api/tools/run-tests", {
                method: "POST",
                headers: {
                    "Authorization": "Bearer " + token,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({})
            });
            const data = await response.json().catch(() => ({}));
            if (response.status === 401) {
                output.textContent = "Your session has expired. Please log in again.";
                return;
            }
            if (!response.ok) {
                throw new Error(data.error || ("Request failed with HTTP " + response.status));
            }

            const printable = JSON.stringify(data, null, 2);
            output.textContent = printable.length > 12000
                ? printable.slice(0, 12000) + "\nâ€¦ output shortened â€¦"
                : printable;
            output.classList.toggle("is-success", data.success === true);
            output.classList.toggle("is-error", data.success === false);
        } catch (error) {
            output.textContent = "Test run failed: " +
                (error instanceof Error ? error.message : "Unknown error");
            output.classList.add("is-error");
        } finally {
            button.disabled = false;
            button.removeAttribute("aria-busy");
        }
    }

    function renderTools() {
        setPageVisible(true);
        pageNode.replaceChildren();
        pageNode.append(pageHeader(
            "WORKSPACE UTILITIES",
            "Tools",
            "Run the existing authenticated project test runner, or prepare an AI task for review."
        ));

        const grid = make("div", "lorvya-p2-grid");
        const testCard = make("article", "lorvya-p2-card lorvya-p2-test-card");
        testCard.append(
            make("span", "lorvya-p2-icon", "âœ“"),
            make("h3", "lorvya-p2-card-title", "Run project tests"),
            make("p", "lorvya-p2-card-description",
                "Runs the existing server-side test runner in your authenticated workspace.")
        );
        const output = make("pre", "lorvya-p2-output", "Tests have not been run yet.");
        output.setAttribute("aria-live", "polite");
        const runButton = createButton("Run tests", "lorvya-p2-button lorvya-p2-primary",
            () => runProjectTests(runButton, output));
        testCard.append(runButton, output);
        grid.append(testCard);

        addPromptCard(grid, "Analyze code", "Ask the agent for a read-only code review.",
            "Analyze the current project for bugs, code quality, and security concerns. Provide findings and suggested fixes without editing files.", "âŒ•");
        addPromptCard(grid, "Explain code", "Get a clear explanation of a selected module.",
            "Explain the architecture and behavior of the relevant code in the current project. Start with read-only inspection and ask me which module if needed.", "i");
        addPromptCard(grid, "Plan a feature", "Create an implementation plan before edits.",
            "Help me plan a new feature for this project. Inspect relevant files, list the implementation steps and risks, and wait for my approval before editing.", "âœ§");
        pageNode.append(grid);
    }

    navItems.forEach((button) => {
        button.addEventListener("click", () => {
            const page = button.dataset.navPage;
            if (page === "Tools") {
                window.setTimeout(renderTools, 0);
            } else if (page === "Explore") {
                window.setTimeout(renderExplore, 0);
            } else if (page === "Home" || page === "Chats") {
                setPageVisible(false);
            } else {
                setPageVisible(false);
            }
        });
    });
})();
/* LORVYA_PHASE2_TOOLS_EXPLORE_END */


/* LORVYA_PHASE2F_TEMPLATES_PAGE_BEGIN
   Full-width Templates gallery. Capture-phase routing prevents the older
   placeholder handler from rendering over this page. */
(() => {
    "use strict";
    if (window.__lorvyaPhase2fTemplatesInstalled) return;
    window.__lorvyaPhase2fTemplatesInstalled = true;

    const main = document.querySelector(".app > .main") || document.querySelector(".main");
    if (!main) return;

    const pageId = "lorvyaPhase2fTemplatesPage";
    let page = document.getElementById(pageId);
    let hiddenState = null;

    const templates = [
        {
            category: "PERSONAL WEBSITE",
            title: "Portfolio website",
            description: "Showcase your work, skills, experience and contact details in a polished personal site.",
            prompt: "Create a responsive personal portfolio website with Home, About, Projects, Skills and Contact sections. Use a modern visual design, accessible components and mobile-friendly layout. First inspect the existing project and propose a plan. Ask for approval before changing files.",
            icon: "â—ˆ"
        },
        {
            category: "BUSINESS",
            title: "Business landing page",
            description: "Present your business with a strong hero, services, benefits, testimonials and contact section.",
            prompt: "Create a responsive business landing page with a compelling hero section, services, benefits, testimonials and contact section. Match the existing project's design system. Inspect first, explain the planned changes and request approval before editing files.",
            icon: "â–¤"
        },
        {
            category: "AI & SAAS",
            title: "AI SaaS dashboard",
            description: "Build an application dashboard with navigation, overview cards, activity and settings.",
            prompt: "Create an accessible AI SaaS dashboard with a responsive sidebar, overview metric cards, recent activity, useful empty states and settings. Reuse the project's existing stack and design conventions. Inspect first and request approval before editing files.",
            icon: "âœ§"
        },
        {
            category: "EDUCATION",
            title: "Quiz application",
            description: "Create an interactive quiz with multiple-choice questions, scoring, progress and restart.",
            prompt: "Create an interactive quiz application with multiple-choice questions, answer feedback, score tracking, progress indication and a restart option. Make it responsive and accessible. Inspect the existing project and request approval before making file changes.",
            icon: "âœ“"
        },
        {
            category: "E-COMMERCE",
            title: "Product showcase",
            description: "Display products with attractive cards, feature highlights and clear calls to action.",
            prompt: "Create a responsive product showcase with product cards, images or tasteful placeholders, feature highlights, category filtering and clear calls to action. Follow the existing project's framework and design system. Inspect first and request approval before editing.",
            icon: "â—‡"
        },
        {
            category: "PRODUCTIVITY",
            title: "Task management app",
            description: "Organize work with task lists, priorities, status filters and a simple dashboard.",
            prompt: "Create a responsive task management application with task creation, editable task details, priority labels, status filters and a clear dashboard. Use the existing project stack. Inspect the codebase, propose a safe implementation plan and wait for approval before modifying files.",
            icon: "â˜·"
        },
        {
            category: "CONTENT",
            title: "Creator workspace",
            description: "Plan content with an idea board, publishing calendar and draft status tracking.",
            prompt: "Create a creator workspace with an idea board, content calendar, draft status tracking and a clean responsive layout. Inspect the current project, identify reusable components and ask for approval before file changes.",
            icon: "âœŽ"
        },
        {
            category: "ANALYTICS",
            title: "Analytics dashboard",
            description: "Visualize key metrics, trends and recent activity in a clear dashboard.",
            prompt: "Create an analytics dashboard with KPI cards, trend visualizations, date filters and recent activity. Use realistic sample data only where live data is unavailable, and label it clearly. Inspect first and request approval before editing files.",
            icon: "â–¥"
        },
        {
            category: "DEVELOPER TOOLS",
            title: "API documentation site",
            description: "Organize API endpoints, request examples, authentication notes and response schemas.",
            prompt: "Create a developer-friendly API documentation website with navigation, endpoint sections, request and response examples, authentication guidance and search. Inspect the existing project and request approval before making changes.",
            icon: "</>"
        }
    ];

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    // LORVYA_PHASE2G_TEMPLATES_RESTORE_FIX
    function restorePage(destination) {
        if (page && page.isConnected) page.remove();

        if (hiddenState) {
            hiddenState.forEach((state, node) => {
                if (!node || !node.isConnected) return;
                if (state.value) node.style.setProperty("display", state.value, state.priority);
                else node.style.removeProperty("display");
                node.hidden = state.hidden;
            });
            hiddenState = null;
        }

        main.classList.remove("lorvya-p2-active", "lorvya-templates-active");

        // Phase 2B may have marked Home content hidden before Templates opened.
        // Explicitly restore the Home chat/composer when returning to Home.
        if (destination === "Home") {
            const chat = main.querySelector("#chat");
            const composer = main.querySelector(".input-area");
            const recentProjects = main.querySelector(".recent-projects");
            if (chat) chat.hidden = false;
            if (composer) composer.hidden = false;
            if (recentProjects) recentProjects.hidden = false;
        }

        if (destination === "Home" || destination === "Chats") {
            document.querySelectorAll(".sidebar-nav-item[data-nav-page]").forEach((item) => {
                const active = item.dataset.navPage === destination;
                item.classList.toggle("active", active);
                if (active) item.setAttribute("aria-current", "page");
                else item.removeAttribute("aria-current");
            });
        }
    }

    function showTemplates() {
        if (!page) {
            page = el("section", "lorvya-p2-page lorvya-templates-page");
            page.id = pageId;
            page.setAttribute("aria-live", "polite");
            page.setAttribute("aria-label", "Templates gallery");
        }
        if (!page.isConnected) {
            const topbar = main.querySelector(":scope > .topbar");
            if (topbar) topbar.insertAdjacentElement("afterend", page);
            else main.prepend(page);
        }

        if (!hiddenState) {
            hiddenState = new Map();
            Array.from(main.children).forEach((child) => {
                if (child === page || child.classList.contains("topbar")) return;
                hiddenState.set(child, {
                    value: child.style.getPropertyValue("display"),
                    priority: child.style.getPropertyPriority("display"),
                    hidden: child.hidden
                });
                child.style.setProperty("display", "none", "important");
            });
        } else {
            Array.from(main.children).forEach((child) => {
                if (child !== page && !child.classList.contains("topbar")) {
                    child.style.setProperty("display", "none", "important");
                }
            });
        }

        const oldP2Page = document.getElementById("lorvyaPhase2Page");
        if (oldP2Page) oldP2Page.style.setProperty("display", "none", "important");
        document.querySelectorAll(".sidebar-nav-item").forEach((navBtn) => {
            const isTpl = navBtn.dataset.navPage === "Templates";
            navBtn.classList.toggle("active", isTpl);
            if (isTpl) navBtn.setAttribute("aria-current", "page");
            else navBtn.removeAttribute("aria-current");
        });
        main.classList.add("lorvya-p2-active", "lorvya-templates-active");
        page.replaceChildren();

        const header = el("header", "lorvya-templates-header");
        const eyebrow = el("p", "lorvya-templates-eyebrow", "START FASTER");
        const title = el("h1", "lorvya-templates-title", "Templates");
        const subtitle = el("p", "lorvya-templates-subtitle",
            "Choose a ready-made starting point. Customize the brief, then review it before sending to LORVYA.");
        header.append(eyebrow, title, subtitle);

        const toolbar = el("div", "lorvya-templates-toolbar");
        const searchWrap = el("label", "lorvya-templates-search");
        searchWrap.append(el("span", "lorvya-templates-search-icon", "âŒ•"));
        const search = el("input", "lorvya-templates-search-input");
        search.type = "search";
        search.placeholder = "Search templates...";
        search.setAttribute("aria-label", "Search templates");
        searchWrap.append(search);
        const count = el("span", "lorvya-templates-count", templates.length + " templates");
        toolbar.append(searchWrap, count);

        const grid = el("div", "lorvya-templates-grid");
        function renderCards(query) {
            grid.replaceChildren();
            const normalized = (query || "").trim().toLowerCase();
            const filtered = templates.filter((item) =>
                [item.title, item.description, item.category].join(" ").toLowerCase().includes(normalized)
            );
            count.textContent = filtered.length + (filtered.length === 1 ? " template" : " templates");

            if (!filtered.length) {
                const empty = el("div", "lorvya-templates-empty", "No templates match that search.");
                grid.append(empty);
                return;
            }

            filtered.forEach((item) => {
                const card = el("article", "lorvya-templates-card");
                const top = el("div", "lorvya-templates-card-top");
                const icon = el("span", "lorvya-templates-card-icon", item.icon);
                icon.setAttribute("aria-hidden", "true");
                top.append(icon, el("span", "lorvya-templates-category", item.category));
                card.append(top, el("h2", "lorvya-templates-card-title", item.title),
                    el("p", "lorvya-templates-card-description", item.description));

                const footer = el("div", "lorvya-templates-card-footer");
                const use = el("button", "lorvya-templates-use", "Use template");
                use.type = "button";
                use.addEventListener("click", () => {
                    const input = document.getElementById("taskInput");
                    if (!input) {
                        window.alert("Task input was not found. Please return to Home.");
                        return;
                    }
                    input.value = item.prompt;
                    input.dispatchEvent(new Event("input", { bubbles: true }));

                    // Return to Home explicitly, then focus the draft composer.
                    restorePage("Home");
                    const homeButton = document.querySelector('.sidebar-nav-item[data-nav-page="Home"]');
                    if (homeButton) {
                        homeButton.classList.add("active");
                        homeButton.setAttribute("aria-current", "page");
                    }
                    input.focus();
                });
                footer.append(use);
                card.append(footer);
                grid.append(card);
            });
        }

        search.addEventListener("input", () => renderCards(search.value));
        renderCards("");
        page.append(header, toolbar, grid);
    }

    /* LORVYA_PHASE2H_TEMPLATES_CAPTURE_FIX
       Intercept Templates before the older sidebar button handlers. */
    document.addEventListener("click", (event) => {
        const button = event.target && event.target.closest
            ? event.target.closest('.sidebar-nav-item[data-nav-page="Templates"]')
            : null;
        if (!button) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        document.querySelectorAll(".sidebar-nav-item[data-nav-page]").forEach((item) => {
            const active = item === button;
            item.classList.toggle("active", active);
            if (active) item.setAttribute("aria-current", "page");
            else item.removeAttribute("aria-current");
        });

        main.classList.add("lorvya-p2-active");
        showTemplates();
    }, true);
    document.addEventListener("click", (event) => {
        const button = event.target && event.target.closest
            ? event.target.closest(".sidebar-nav-item[data-nav-page]")
            : null;
        if (!button) return;
        const target = button.dataset.navPage;

        if (target === "Templates") {
            event.preventDefault();
            event.stopImmediatePropagation();
            document.querySelectorAll(".sidebar-nav-item[data-nav-page]").forEach((item) => {
                const active = item === button;
                item.classList.toggle("active", active);
                if (active) item.setAttribute("aria-current", "page");
                else item.removeAttribute("aria-current");
            });
            showTemplates();
            return;
        }

        if (target === "Home" || target === "Chats") {
            restorePage(target);
        }
    }, true);
})();
/* LORVYA_PHASE2F_TEMPLATES_PAGE_END */



/* ============================================================
   LORVYA_GEMINI_488_MODE_PILL
   Exact Screenshot (488)_2 structure:
   1. Clean Centered Heading -> 2. Sleek Pill Composer ->
   3. Chat | Task Pill -> 4. Vertical Left-Aligned Starter List
   ============================================================ */
(() => {
    "use strict";
    if (window.__lorvya488ModePillInstalled) return;
    window.__lorvya488ModePillInstalled = true;

    const main = document.querySelector(".main");
    const chat = document.getElementById("chat");
    const inputArea = main ? main.querySelector(":scope > .input-area") : null;
    const welcome = document.querySelector(".lorvya-home-welcome");
    const actions = document.querySelector(".lorvya-home-actions");
    const input = document.getElementById("taskInput");

    if (!main || !chat || !inputArea || !welcome || !actions) return;

    // Build Chat | Task pill toggle
    const pillWrap = document.createElement("div");
    pillWrap.id = "lorvyaModeSwitchPill";
    pillWrap.className = "lv-gemini-mode-pill";
    pillWrap.setAttribute("role", "group");
    pillWrap.setAttribute("aria-label", "Interaction mode");

    const chatBtn = document.createElement("button");
    chatBtn.type = "button";
    chatBtn.className = "lv-gemini-mode-btn is-active";
    chatBtn.textContent = "Chat";

    const taskBtn = document.createElement("button");
    taskBtn.type = "button";
    taskBtn.className = "lv-gemini-mode-btn";
    taskBtn.textContent = "Task";

    chatBtn.addEventListener("click", () => {
        chatBtn.classList.add("is-active");
        taskBtn.classList.remove("is-active");
        if (input) {
            input.placeholder = "Ask LORVYA AI...";
            input.focus();
        }
    });

    taskBtn.addEventListener("click", () => {
        taskBtn.classList.add("is-active");
        chatBtn.classList.remove("is-active");
        if (input) {
            input.placeholder = "Describe an app or engineering task to build...";
            input.focus();
        }
    });

    pillWrap.append(chatBtn, taskBtn);

    // Place Chat | Task + Starter Rows directly below the composer on Home
    const belowBox = document.createElement("div");
    belowBox.id = "lorvyaHomeBelowComposer";
    belowBox.className = "lv-home-below-composer";
    belowBox.append(pillWrap, actions);
    inputArea.insertAdjacentElement("afterend", belowBox);

    const syncHomeState = () => {
        const hasWelcome = Boolean(chat.querySelector(".lorvya-home-welcome"));
        belowBox.hidden = !hasWelcome;
        belowBox.style.display = hasWelcome ? "flex" : "none";
    };

    const observer = new MutationObserver(syncHomeState);
    observer.observe(chat, { childList: true, subtree: true });
    syncHomeState();
})();
/* END LORVYA_GEMINI_488_MODE_PILL */
/* ============================================================
   LORVYA_GEMINI_PROMPT_EXPERIENCE
   Gemini-style prompt giving:
   - Auto-expanding single-pill -> rounded multi-line composer
   - Clicking starter rows populates & focuses the prompt box
   - Clean Gemini Tools popover menu on the 'Tools' button
   ============================================================ */
(() => {
    "use strict";
    if (window.__lorvyaGeminiPromptExpInstalled) return;
    window.__lorvyaGeminiPromptExpInstalled = true;

    const input = document.getElementById("taskInput");
    const shell = document.querySelector(".composer-shell");
    const toolsBtn = document.getElementById("composerToolsButton");
    const actionsContainer = document.querySelector(".composer-actions");

    // 1. Auto-resize textarea & toggle multi-line pill shape smoothly
    if (input && shell) {
        const syncComposerHeight = () => {
            input.style.height = "auto";
            const nextHeight = Math.min(input.scrollHeight, 200);
            input.style.height = Math.max(28, nextHeight) + "px";
            const isMultiline = nextHeight > 44 || input.value.includes("\n");
            shell.classList.toggle("is-multiline", isMultiline);
        };
        input.addEventListener("input", syncComposerHeight);
        syncComposerHeight();
    }

    // 2. Starter prompt rows fill & focus the composer cleanly (Gemini prompt-giving feel)
    document.querySelectorAll(".lorvya-home-actions .suggestion-card").forEach((card) => {
        card.addEventListener("click", (e) => {
            const promptText = card.getAttribute("data-prompt");
            if (!promptText || !input) return;
            e.preventDefault();
            e.stopImmediatePropagation();
            input.value = promptText;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        }, true);
    });

    // 3. Gemini-style Tools Popover when clicking 'Tools' inside the prompt pill
    if (toolsBtn && shell && actionsContainer && !document.getElementById("lvGeminiToolsMenu")) {
        // Add subtle chevron indicator to Tools button
        if (!toolsBtn.querySelector(".lv-tools-chevron")) {
            const chev = document.createElement("span");
            chev.className = "lv-tools-chevron";
            chev.textContent = "\u2304";
            toolsBtn.appendChild(chev);
        }

        const menu = document.createElement("div");
        menu.id = "lvGeminiToolsMenu";
        menu.className = "lv-gemini-tools-popover";
        menu.hidden = true;

        const items = [
            { label: "Attach files", action: () => document.getElementById("fileInput")?.click() },
            { label: "Web search", mode: "web-search" },
            { label: "Code mode", mode: "code" },
            { label: "Image generation", mode: "image" }
        ];

        items.forEach((item) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "lv-gemini-tools-item";
            btn.textContent = item.label;
            btn.addEventListener("click", () => {
                menu.hidden = true;
                if (item.action) {
                    item.action();
                    return;
                }
                const targetBtn = document.querySelector(".composer-action[data-composer-mode]");
                if (targetBtn) targetBtn.click();
                if (input) input.focus();
            });
            menu.appendChild(btn);
        });

        shell.style.position = "relative";
        shell.appendChild(menu);

        toolsBtn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            menu.hidden = !menu.hidden;
        });

        document.addEventListener("click", (e) => {
            if (!menu.hidden && !menu.contains(e.target) && !toolsBtn.contains(e.target)) {
                menu.hidden = true;
            }
        });
    }
})();
/* END LORVYA_GEMINI_PROMPT_EXPERIENCE */
/* === LV_AUTH_MODAL_FIX === */
(()=>{
  if(window.__lvAuthModalFix) return;
  window.__lvAuthModalFix = true;
  const init = () => {
    const topIn = document.getElementById("lvTopSignInBtn");
    const topUp = document.getElementById("lvTopSignUpBtn");
    const modal = document.getElementById("accountModal");
    const closeBtn = document.getElementById("closeAccountModal");
    const loginBtn = document.getElementById("loginButton");
    const signupBtn = document.getElementById("signupButton");
    const switchBtn = document.getElementById("authSwitchButton");
    const emailBtn = document.getElementById("emailAuthButton");
    const nameInput = document.getElementById("authName");
    const passInput = document.getElementById("authPassword");

    const showAuthModal = (targetMode) => {
      if (targetMode === "signup" && signupBtn) {
        signupBtn.click();
      } else if (loginBtn) {
        loginBtn.click();
      }
      if (modal) {
        modal.hidden = false;
        modal.classList.add("open");
        modal.style.display = "flex";
        modal.style.zIndex = "3000";
      }
      const isSignup = targetMode === "signup";
      if (nameInput && nameInput.style.display !== (isSignup ? "block" : "none") && switchBtn) {
        switchBtn.click();
      }
      setTimeout(() => (isSignup ? nameInput : document.getElementById("authEmail"))?.focus(), 50);
    };

    if (topIn) topIn.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showAuthModal("login"); };
    if (topUp) topUp.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showAuthModal("signup"); };
    if (closeBtn && modal) {
      closeBtn.addEventListener("click", () => { modal.classList.remove("open"); modal.style.display = "none"; });
    }
    if (passInput && emailBtn) {
      passInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); emailBtn.click(); }
      });
    }
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
/* === END LV_AUTH_MODAL_FIX === */
/* === LORVYA_AUTH_BUTTON_AUTO_HIDE === */
(()=>{
  if(window.__lvAuthHideSync) return;
  window.__lvAuthHideSync = true;
  const syncAuthUI = () => {
    const grp = document.getElementById("lvHeaderAuthGroup");
    const st = document.getElementById("status");
    if (st) st.style.display = "none";
    if (!grp) return;
    const hasToken = Boolean(localStorage.getItem("authToken"));
    const hasUser = Boolean(localStorage.getItem("authUser"));
    const sideEmail = (document.getElementById("sidebarAccountEmail")?.textContent || "").trim().toLowerCase();
    const isSignedIn = hasToken || hasUser || (sideEmail !== "" && sideEmail !== "not signed in");
    grp.hidden = isSignedIn;
    grp.style.setProperty("display", isSignedIn ? "none" : "inline-flex", "important");
  };
  document.addEventListener("DOMContentLoaded", syncAuthUI);
  window.addEventListener("storage", syncAuthUI);
  setInterval(syncAuthUI, 400);
  syncAuthUI();
})();
/* === END LORVYA_AUTH_BUTTON_AUTO_HIDE === */
/* === LORVYA_CHAT_VIEW_TRANSITION === */
(()=>{
  if(window.__lvChatViewTransition) return;
  window.__lvChatViewTransition = true;
  const syncChatState = () => {
    const main = document.querySelector(".main");
    const chat = document.getElementById("chat");
    const belowBox = document.getElementById("lorvyaHomeBelowComposer");
    if (!main || !chat) return;
    const hasMessages = chat.querySelectorAll(".message").length > 0;
    main.classList.toggle("is-chat-active", hasMessages);
    if (hasMessages) {
      chat.querySelectorAll(".lorvya-home-welcome").forEach(el => el.remove());
      if (belowBox) {
        belowBox.hidden = true;
        belowBox.style.setProperty("display", "none", "important");
      }
    } else if (belowBox) {
      belowBox.hidden = false;
      belowBox.style.setProperty("display", "flex", "important");
    }
  };
  const boot = () => {
    const chat = document.getElementById("chat");
    if (!chat) return;
    new MutationObserver(syncChatState).observe(chat, { childList: true, subtree: true });
    syncChatState();
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_CHAT_VIEW_TRANSITION === */
/* === LORVYA_SEPARATE_PLUS_AND_TOOLS === */
(()=>{
  if(window.__lvSeparatePlusTools) return;
  window.__lvSeparatePlusTools = true;
  const setup = () => {
    const shell = document.querySelector(".composer-shell");
    const toolsBtn = document.getElementById("composerToolsButton");
    const plusBtn = document.querySelector(".composer-plus-wrap button, #composerPlusButton");
    const plusMenu = document.querySelector(".composer-plus-menu, #composerPlusMenu");
    const input = document.getElementById("taskInput");
    if (!shell || !toolsBtn) return;

    // Remove any duplicate tools popover
    document.getElementById("lvGeminiToolsMenu")?.remove();

    if (!toolsBtn.querySelector(".lv-tools-chevron")) {
      const chev = document.createElement("span");
      chev.className = "lv-tools-chevron";
      chev.textContent = "\u2304";
      toolsBtn.appendChild(chev);
    }

    const toolsMenu = document.createElement("div");
    toolsMenu.id = "lvGeminiToolsMenu";
    toolsMenu.className = "lv-gemini-tools-popover";
    toolsMenu.hidden = true;

    [
      { label: "Web search", mode: "web-search" },
      { label: "Code mode", mode: "code" },
      { label: "Image generation", mode: "image" }
    ].forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lv-gemini-tools-item";
      btn.textContent = item.label;
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toolsMenu.hidden = true;
        const target = document.querySelector('.composer-action[data-composer-mode="' + item.mode + '"]');
        if (target) target.click();
        input?.focus();
      });
      toolsMenu.appendChild(btn);
    });

    shell.style.position = "relative";
    shell.appendChild(toolsMenu);

    // Clicking 'Tools' opens ONLY Tools popover and closes Attach menu
    toolsBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (plusMenu) { plusMenu.hidden = true; plusMenu.classList.remove("open"); }
      toolsMenu.hidden = !toolsMenu.hidden;
    }, true);

    // Clicking '+' closes Tools popover so only Attach opens
    if (plusBtn) {
      plusBtn.addEventListener("click", () => {
        toolsMenu.hidden = true;
      }, true);
    }

    document.addEventListener("click", (e) => {
      if (!toolsMenu.hidden && !toolsMenu.contains(e.target) && !toolsBtn.contains(e.target)) {
        toolsMenu.hidden = true;
      }
    });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", setup) : setup();
})();
/* === END LORVYA_SEPARATE_PLUS_AND_TOOLS === */
/* === LORVYA_GEMINI_PLUS_MENU === */
(()=>{
  if(window.__lvGeminiPlusMenu) return;
  window.__lvGeminiPlusMenu = true;
  const initPlus = () => {
    const shell = document.querySelector(".composer-shell");
    const plusBtn = document.querySelector(".composer-plus-wrap button, #composerPlusButton, .composer-plus-toggle");
    const fileInput = document.getElementById("fileInput");
    const input = document.getElementById("taskInput");
    if (!shell || !plusBtn) return;

    // Remove any legacy plus menus so only the clean Gemini attach menu opens
    document.querySelectorAll(".composer-plus-menu, #composerPlusMenu, #lvGeminiPlusMenu").forEach(el => el.remove());

    const menu = document.createElement("div");
    menu.id = "lvGeminiPlusMenu";
    menu.className = "lv-gemini-plus-popover";
    menu.hidden = true;

    [
      { label: "Upload files", fn: () => fileInput?.click() },
      { label: "Paste code snippet", fn: () => {
          if (!input) return;
          const prefix = input.value ? input.value + "\n\n```\n\n```" : "```\n\n```";
          input.value = prefix;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.focus();
          const pos = input.value.length - 4;
          input.setSelectionRange(pos, pos);
      }},
      { label: "Attach project context", fn: () => {
          document.querySelector('[data-nav="projects"]')?.click();
      }}
    ].forEach(item => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "lv-gemini-tools-item";
      b.textContent = item.label;
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        menu.hidden = true;
        item.fn();
      };
      menu.appendChild(b);
    });

    shell.style.position = "relative";
    shell.appendChild(menu);

    plusBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const toolsMenu = document.getElementById("lvGeminiToolsMenu");
      if (toolsMenu) toolsMenu.hidden = true;
      menu.hidden = !menu.hidden;
    }, true);

    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && !plusBtn.contains(e.target)) {
        menu.hidden = true;
      }
    });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", initPlus) : initPlus();
})();
/* === END LORVYA_GEMINI_PLUS_MENU === */
/* === LORVYA_SESSION_PERSISTENCE === */
(()=>{
  if(window.__lvSessionPersistence) return;
  window.__lvSessionPersistence = true;

  const KEY = "lorvyaLastConversationId";
  let lastSyncedId = window.lorvyaCurrentConversationId || null;

  const syncConversationStorage = () => {
    const cur = window.lorvyaCurrentConversationId || null;
    if (cur !== lastSyncedId) {
      lastSyncedId = cur;
      if (cur) {
        localStorage.setItem(KEY, String(cur));
      } else {
        localStorage.removeItem(KEY);
      }
    }
  };

  const restoreLastConversation = async () => {
    const token = localStorage.getItem("authToken");
    const savedId = localStorage.getItem(KEY);
    if (!token || !savedId) return;

    // Wait briefly until lorvyaOpenConversation is ready
    for (let i = 0; i < 20; i++) {
      if (typeof window.lorvyaOpenConversation === "function") {
        try {
          await window.lorvyaOpenConversation(savedId);
        } catch (err) {
          localStorage.removeItem(KEY);
        }
        return;
      }
      await new Promise(r => setTimeout(r, 100));
    }
  };

  const bindNewTaskReset = () => {
    const newTaskBtn = document.getElementById("newTaskButton") || document.querySelector(".new-task");
    if (newTaskBtn && !newTaskBtn.dataset.lvPersistBound) {
      newTaskBtn.dataset.lvPersistBound = "true";
      newTaskBtn.addEventListener("click", () => {
        lastSyncedId = null;
        window.lorvyaCurrentConversationId = null;
        localStorage.removeItem(KEY);
      }, true);
    }
  };

  setInterval(syncConversationStorage, 300);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      bindNewTaskReset();
      restoreLastConversation();
    });
  } else {
    bindNewTaskReset();
    restoreLastConversation();
  }
})();
/* === END LORVYA_SESSION_PERSISTENCE === */
/* === LORVYA_PNG_PLUS_ICON === */
(()=>{
  if(window.__lvPngPlusIcon) return;
  window.__lvPngPlusIcon = true;

  const applyPngPlus = () => {
    const plusBtn = document.querySelector(".composer-plus-wrap button, #composerPlusButton, .composer-plus-toggle");
    if (!plusBtn) return;

    // Strip any inline background/border styles on wrapper & button
    const wrap = plusBtn.closest(".composer-plus-wrap");
    if (wrap) wrap.removeAttribute("style");
    plusBtn.removeAttribute("style");

    // Generate a crisp 20x20 transparent PNG '+' icon on canvas
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 40;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, 40, 40);
    ctx.strokeStyle = "#C4C7C5";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(20, 10);
    ctx.lineTo(20, 30);
    ctx.moveTo(10, 20);
    ctx.lineTo(30, 20);
    ctx.stroke();

    const img = document.createElement("img");
    img.src = canvas.toDataURL("image/png");
    img.alt = "Add";
    img.width = 20;
    img.height = 20;
    img.style.cssText = "width:20px;height:20px;display:block;pointer-events:none;background:transparent;";

    plusBtn.innerHTML = "";
    plusBtn.appendChild(img);
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", applyPngPlus) : applyPngPlus();
})();
/* === END LORVYA_PNG_PLUS_ICON === */
/* === LORVYA_COMPOSER_AUTO_SHRINK === */
(()=>{
  if(window.__lvComposerAutoShrink) return;
  window.__lvComposerAutoShrink = true;

  const resizeComposer = () => {
    const input = document.getElementById("taskInput");
    const shell = document.querySelector(".composer-shell");
    if (!input || !shell) return;

    if (!input.value || !input.value.trim()) {
      input.style.height = "26px";
      input.style.overflowY = "hidden";
      input.classList.remove("is-scrollable");
      shell.classList.remove("is-multiline");
      return;
    }

    input.style.height = "26px";
    const maxH = 150;
    const nextH = Math.min(input.scrollHeight, maxH);
    input.style.height = nextH + "px";
    const isMulti = nextH > 34 || input.value.includes("\n");
    shell.classList.toggle("is-multiline", isMulti);
    const canScroll = input.scrollHeight > maxH;
    input.style.overflowY = canScroll ? "auto" : "hidden";
    input.classList.toggle("is-scrollable", canScroll);
  };

  const boot = () => {
    const input = document.getElementById("taskInput");
    const sendBtn = document.getElementById("sendButton");
    if (!input) return;

    input.addEventListener("input", resizeComposer);
    input.addEventListener("paste", () => requestAnimationFrame(resizeComposer));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        setTimeout(resizeComposer, 0);
        setTimeout(resizeComposer, 60);
      }
    });
    if (sendBtn) {
      sendBtn.addEventListener("click", () => {
        setTimeout(resizeComposer, 0);
        setTimeout(resizeComposer, 60);
      });
    }

    // Watch programmatic value resets (e.g. input.value = "")
    let prevVal = input.value;
    setInterval(() => {
      if (input.value !== prevVal) {
        prevVal = input.value;
        resizeComposer();
      }
    }, 120);

    resizeComposer();
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_COMPOSER_AUTO_SHRINK === */


/* === LORVYA_GEMINI_SETTINGS_POLISH === */
(()=>{
  if(window.__lvGeminiSettingsPolish) return;
  window.__lvGeminiSettingsPolish = true;

  const ICONS = {
    "Account": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    "Appearance": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    "AI": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>',
    "Data & Privacy": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
  };

  const polish = () => {
    const drawer = document.getElementById("settingsDrawer");
    if (!drawer) return;

    // Add Gemini icons + clean labels to the left navigation rail buttons
    drawer.querySelectorAll(".lv-gemini-nav-btn").forEach(btn => {
      if (btn.dataset.lvIconized === "true") return;
      btn.dataset.lvIconized = "true";
      const label = btn.textContent.trim();
      const displayLabel = label === "AI" ? "Models & Agent" : label;
      const svg = ICONS[label] || ICONS["AI"];
      btn.innerHTML = `<span class="lv-nav-ico">${svg}</span><span>${displayLabel}</span>`;
    });

    // Clean up card internal alignment so labels sit left and controls sit right
    drawer.querySelectorAll(".settings-card").forEach(card => {
      const sel = card.querySelector("select");
      const chk = card.querySelector('input[type="checkbox"]');
      if ((sel || chk) && !card.classList.contains("lv-card-aligned")) {
        card.classList.add("lv-card-aligned");
      }
    });

    // Ensure Escape key closes Settings cleanly
    if (!window.__lvSettingsEscBound) {
      window.__lvSettingsEscBound = true;
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          const closeBtn = document.getElementById("closeSettingsButton") || drawer.querySelector(".close-settings");
          if (closeBtn && drawer.offsetParent !== null) closeBtn.click();
        }
      });
    }
  };

  const run = () => {
    polish();
    setTimeout(polish, 150);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", run) : run();
})();
/* === END LORVYA_GEMINI_SETTINGS_POLISH === */

/* === LORVYA_SETTINGS_REPEATABLE_TOGGLE === */
(()=>{
  if(window.__lvSettingsRepeatableToggle) return;
  window.__lvSettingsRepeatableToggle = true;

  const getDrawer = () => document.getElementById("settingsDrawer") || document.querySelector(".settings-drawer, .settings-panel");
  const getBackdrop = () => document.getElementById("settingsBackdrop") || document.querySelector(".settings-backdrop");

  const isOpen = () => {
    const drawer = getDrawer();
    return drawer?.dataset.lvState === "open";
  };

  const openSettings = () => {
    const drawer = getDrawer();
    const backdrop = getBackdrop();
    if (!drawer) return;

    drawer.removeAttribute("hidden");
    drawer.style.removeProperty("display");
    drawer.style.removeProperty("visibility");
    drawer.style.removeProperty("opacity");
    drawer.classList.add("open");
    drawer.dataset.lvState = "open";

    if (backdrop) {
      backdrop.removeAttribute("hidden");
      backdrop.style.removeProperty("display");
      backdrop.style.removeProperty("pointer-events");
      backdrop.classList.add("open");
      backdrop.dataset.lvState = "open";
    }
  };

  const closeSettings = () => {
    const drawer = getDrawer();
    const backdrop = getBackdrop();
    if (!drawer) return;

    drawer.classList.remove("open", "active", "show", "is-open");
    drawer.dataset.lvState = "closed";
    drawer.setAttribute("hidden", "");

    if (backdrop) {
      backdrop.classList.remove("open", "active", "show", "is-open");
      backdrop.dataset.lvState = "closed";
      backdrop.setAttribute("hidden", "");
    }
  };

  const isSettingsTrigger = (target) => {
    if (!target || typeof target.closest !== "function") return false;
    if (target.closest('#settingsButton, [data-nav="settings"], .sidebar-settings-btn, [aria-label*="Settings" i]')) {
      return true;
    }
    const btn = target.closest("button, a, [role='button'], .sidebar-nav-item");
    if (btn && !getDrawer()?.contains(btn)) {
      const txt = (btn.textContent || "").trim().toLowerCase();
      if (txt === "settings") return true;
    }
    return false;
  };

  document.addEventListener("click", (e) => {
    const drawer = getDrawer();
    if (!drawer) return;

    if (isSettingsTrigger(e.target)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (isOpen()) {
        closeSettings();
      } else {
        openSettings();
      }
      return;
    }

    if (!isOpen()) return;

    const closeBtn = e.target.closest('#closeSettingsButton, .close-settings, [aria-label*="Close" i]');
    if (closeBtn && drawer.contains(closeBtn)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSettings();
      return;
    }

    if (!drawer.contains(e.target)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeSettings();
    }
  }, true);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      closeSettings();
    }
  }, true);

  // Initialize closed cleanly on startup
  const initClosed = () => closeSettings();
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", initClosed) : initClosed();
})();
/* === END LORVYA_SETTINGS_REPEATABLE_TOGGLE === */
/* === LORVYA_REMOVE_DUP_SETTINGS_NAV === */
(()=>{
  if(window.__lvRemoveDupSettingsNav) return;
  window.__lvRemoveDupSettingsNav = true;

  const hideSidebarNavSettings = () => {
    const sidebar = document.querySelector(".sidebar");
    if (!sidebar) return;
    sidebar.querySelectorAll("button, a, .sidebar-nav-item").forEach(el => {
      // Do not hide the bottom-left user profile card
      if (el.closest(".sidebar-footer, .sidebar-user, .user-profile")) return;
      const txt = (el.textContent || "").trim().toLowerCase();
      if (txt === "settings" || el.dataset.nav === "settings" || el.id === "settingsButton") {
        el.dataset.lvDuplicateSettings = "true";
        el.style.setProperty("display", "none", "important");
      }
    });
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", hideSidebarNavSettings) : hideSidebarNavSettings();
})();
/* === END LORVYA_REMOVE_DUP_SETTINGS_NAV === */





/* === LORVYA_COMPLETE_SUBSCRIPTION_CENTER === */
(() => {
  if (window.__lvCompleteSubCenter) return;
  window.__lvCompleteSubCenter = true;

  const CFG = window.LORVYA_BILLING_CONFIG;
  if (!CFG) {
    console.warn("LORVYA_BILLING_CONFIG not loaded.");
    return;
  }

  const state = {
    periodId: "monthly",
    currency: "INR",
    activeTab: "plans",
    subscription: null,
    notice: null,
    confirmAction: null,
    lastFocus: null
  };

  function getCurrentUserEmail() { if (window.lorvyaResolveSessionUser) { const resolved = window.lorvyaResolveSessionUser(); if (resolved && resolved.authenticated) return resolved.userId; }
    try {
      const stored = JSON.parse(localStorage.getItem("lorvyaUser") || localStorage.getItem("user") || "null");
      if (stored && (stored.email || stored.id)) return stored.email || stored.id;
    } catch (_) {}
    const emailEl = document.querySelector(".sidebar-footer, .sidebar-user, .user-profile");
    const match = (emailEl?.textContent || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    return match ? match[0] : "guest@lorvya.local";
  }

  function getFallbackSummary() {
    const freePlan = CFG.PLANS[0];
    return {
      userId: getCurrentUserEmail(),
      planId: "free",
      planName: "FREE",
      billingPeriod: "monthly",
      currency: state.currency,
      status: "free_tier",
      startDate: null,
      renewalDate: null,
      paymentProvider: null,
      paymentReference: null,
      credits: {
        allocated: freePlan.credits,
        topup: 0,
        totalAllocated: freePlan.credits,
        used: 0,
        remaining: freePlan.credits,
        cycle: "one-time"
      },
      billingHistory: [],
      providers: {
        razorpay: { configured: false, missingEnv: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET"] },
        stripe: { configured: false, missingEnv: ["STRIPE_SECRET_KEY"] },
        livePaymentsEnabled: false
      }
    };
  }

  async function fetchSubscriptionSummary() {
    const userId = getCurrentUserEmail();
    try {
      const res = await fetch(`/api/billing/subscription?userId=${encodeURIComponent(userId)}`, {
        headers: { "x-lorvya-user": userId }
      });
      if (!res.ok) throw new Error("Backend unavailable");
      const data = await res.json();
      if (data && data.ok && data.subscription) {
        state.subscription = data.subscription;
        return;
      }
    } catch (_) {}
    if (!state.subscription) state.subscription = getFallbackSummary();
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hideLegacyChoosePlanOverlay() {
    const titleNode = Array.from(document.querySelectorAll("h1, h2, h3, div, span")).find(
      (el) => el.children.length === 0 && (el.textContent || "").trim() === "Choose your plan"
    );
    if (!titleNode) return false;
    let overlay = titleNode.parentElement;
    while (overlay && overlay !== document.body) {
      const txt = overlay.textContent || "";
      if (txt.includes("Plus and Pro are planned tiers") || txt.includes("GET STARTED")) break;
      overlay = overlay.parentElement;
    }
    if (overlay && overlay !== document.body && overlay.offsetParent !== null) {
      const closeBtn = overlay.querySelector("button");
      if (closeBtn) closeBtn.click();
      overlay.style.setProperty("display", "none", "important");
      return true;
    }
    return false;
  }

  function ensureModal() {
    let modal = document.getElementById("lorvyaUpgradeCenterModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "lorvyaUpgradeCenterModal";
    modal.className = "lv-sub-backdrop";
    modal.hidden = true;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "lvSubCenterTitle");

    modal.innerHTML = `<div class="lv-sub-shell" tabindex="-1"></div>`;
    document.body.appendChild(modal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeUpgradeCenter();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !modal.hidden) {
        e.preventDefault();
        closeUpgradeCenter();
      }
    });

    return modal;
  }

  function renderDashboardBar(sub) {
    const total = sub.credits.totalAllocated || 300;
    const used = sub.credits.used || 0;
    const remaining = sub.credits.remaining ?? total;
    const pct = total > 0 ? Math.min(100, Math.round((remaining / total) * 100)) : 0;

    const statusLabels = {
      free_tier: "Free Tier Active",
      active: "Active Subscription",
      pending_payment: "Pending Payment Verification",
      canceled: "Canceled (Reverted to Free)"
    };

    return `
      <div class="lv-sub-dashboard">
        <div class="lv-sub-dash-item">
          <span class="lv-sub-kicker">CURRENT PLAN</span>
          <div class="lv-sub-val-row">
            <strong>${escapeHtml(sub.planName)}</strong>
            <span class="lv-sub-status-pill status-${escapeHtml(sub.status)}">${escapeHtml(statusLabels[sub.status] || sub.status)}</span>
          </div>
          <span class="lv-sub-meta">Billing: ${escapeHtml(sub.billingPeriod.replace("_", "-"))} Â· Renewal: ${sub.renewalDate ? new Date(sub.renewalDate).toLocaleDateString() : "N/A (No active paid cycle)"}</span>
        </div>

        <div class="lv-sub-dash-item lv-sub-credit-box">
          <div class="lv-sub-credit-head">
            <span class="lv-sub-kicker">CREDIT ALLOWANCE &amp; USAGE</span>
            <span class="lv-sub-credit-nums"><strong>${remaining.toLocaleString()}</strong> / ${total.toLocaleString()} remaining (${used.toLocaleString()} used)</span>
          </div>
          <div class="lv-sub-progress-track" role="progressbar" aria-valuenow="${remaining}" aria-valuemin="0" aria-valuemax="${total}">
            <div class="lv-sub-progress-fill" style="width:${pct}%"></div>
          </div>
          <span class="lv-sub-meta">Cycle: ${escapeHtml(sub.credits.cycle)} Â· Allowance: ${sub.credits.allocated.toLocaleString()} credits</span>
        </div>
      </div>
    `;
  }

  function renderPlansTab(sub) {
    const currentPlanObj = CFG.PLANS.find((p) => p.id === sub.planId) || CFG.PLANS[0];

    const periodButtons = Object.values(CFG.BILLING_PERIODS).map((bp) => {
      const active = bp.id === state.periodId;
      return `
        <button type="button" class="lv-period-btn ${active ? "is-active" : ""}" data-period="${bp.id}" aria-pressed="${active}">
          <span>${escapeHtml(bp.label)}</span>
          ${bp.badge ? `<span class="lv-period-badge">${escapeHtml(bp.badge)}</span>` : ""}
        </button>
      `;
    }).join("");

    const cards = CFG.PLANS.map((plan) => {
      const pricing = CFG.calculatePlanPricing(plan.id, state.periodId, state.currency);
      const isCurrent = plan.id === sub.planId;
      const isUpgrade = plan.rank > currentPlanObj.rank;
      const isDowngrade = plan.rank < currentPlanObj.rank;

      let ctaText = "Select Plan";
      let actionType = "upgrade";
      if (isCurrent) {
        ctaText = "Current Plan";
        actionType = "current";
      } else if (plan.id === "free") {
        ctaText = "Downgrade to Free";
        actionType = "downgrade";
      } else if (isUpgrade) {
        ctaText = `Upgrade to ${plan.name}`;
        actionType = "upgrade";
      } else if (isDowngrade) {
        ctaText = `Downgrade to ${plan.name}`;
        actionType = "downgrade";
      }

      return `
        <article class="lv-plan-card ${plan.recommended ? "is-recommended" : ""} ${isCurrent ? "is-current" : ""}">
          ${plan.recommended ? '<div class="lv-rec-tag">Recommended</div>' : ""}
          <div class="lv-plan-top">
            <div class="lv-plan-name-row">
              <h3>${escapeHtml(plan.name)}</h3>
              ${isCurrent ? '<span class="lv-current-chip">Current</span>' : ""}
            </div>
            <p class="lv-plan-tagline">${escapeHtml(plan.tagline)}</p>
          </div>

          <div class="lv-plan-pricing">
            <div class="lv-price-main">
              <span class="lv-price-amount">${escapeHtml(pricing.formattedTotal)}</span>
              <span class="lv-price-cycle">${plan.id === "free" ? "/ forever" : `/ ${pricing.months === 1 ? "month" : pricing.months + " mos"}`}</span>
            </div>
            ${pricing.discountPercent > 0 && plan.id !== "free" ? `
              <div class="lv-price-discount-row">
                <span class="lv-price-strike">${escapeHtml(pricing.formattedOriginal)}</span>
                <span class="lv-save-pill">Save ${escapeHtml(pricing.formattedDiscountAmount)} (${pricing.discountPercent}%)</span>
              </div>
              <div class="lv-price-equiv">Equivalent to <strong>${escapeHtml(pricing.formattedEquivalentMonthly)}/month</strong></div>
            ` : `
              <div class="lv-price-equiv">${escapeHtml(pricing.periodDescription)}</div>
            `}
          </div>

          <div class="lv-plan-credits-pill">${escapeHtml(plan.creditLabel)}</div>

          <button
            type="button"
            class="lv-plan-action-btn ${plan.recommended ? "is-teal" : ""} ${actionType === "downgrade" ? "is-secondary" : ""}"
            data-plan-action="${actionType}"
            data-plan-id="${plan.id}"
            ${isCurrent ? "disabled" : ""}
          >
            ${escapeHtml(ctaText)}
          </button>

          <ul class="lv-plan-features">
            ${plan.features.map((f) => `<li><span class="lv-feat-check">âœ“</span><span>${escapeHtml(f)}</span></li>`).join("")}
          </ul>
        </article>
      `;
    }).join("");

    return `
      <div class="lv-controls-bar">
        <div class="lv-period-selector" role="group" aria-label="Billing period">
          ${periodButtons}
        </div>
        <div class="lv-currency-selector" role="group" aria-label="Currency">
          <button type="button" class="lv-cur-btn ${state.currency === "INR" ? "is-active" : ""}" data-currency="INR">INR (â‚¹)</button>
          <button type="button" class="lv-cur-btn ${state.currency === "USD" ? "is-active" : ""}" data-currency="USD">USD ($)</button>
        </div>
      </div>

      <div class="lv-plans-grid">
        ${cards}
      </div>
    `;
  }

  function renderTopupsTab() {
    return `
      <div class="lv-section-intro">
        <h3>Credit Top-Up Packs (Proposed Pricing)</h3>
        <p>One-time credit packs separate from monthly subscription allowances. Credits are granted only after verified payment.</p>
      </div>
      <div class="lv-topups-grid">
        ${CFG.CREDIT_TOPUPS.map((t) => {
          const priceStr = CFG.formatCurrency(t.price[state.currency], state.currency);
          return `
            <div class="lv-topup-card">
              <div class="lv-topup-credits">${t.credits.toLocaleString()} Credits</div>
              <div class="lv-topup-price">${escapeHtml(priceStr)}</div>
              <div class="lv-topup-note">One-time top-up Â· Verified payment required</div>
              <button type="button" class="lv-plan-action-btn is-teal" data-topup-id="${t.id}">
                Request ${t.credits.toLocaleString()} Credits
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderManageTab(sub) {
    const prov = sub.providers || {};
    return `
      <div class="lv-manage-grid">
        <div class="lv-manage-card">
          <h4>Subscription Management</h4>
          <p>Current Plan: <strong>${escapeHtml(sub.planName)}</strong> (${escapeHtml(sub.status)})</p>
          <p>Billing Period: <strong>${escapeHtml(sub.billingPeriod.replace("_", "-"))}</strong></p>
          <p>Renewal Date: <strong>${sub.renewalDate ? new Date(sub.renewalDate).toLocaleDateString() : "None (No verified recurring cycle)"}</strong></p>
          <div class="lv-manage-actions">
            <button type="button" class="lv-plan-action-btn is-teal" data-switch-tab="plans">Change Plan / Billing Period</button>
            ${sub.planId !== "free" ? `
              <button type="button" class="lv-plan-action-btn is-danger" id="lvPromptCancelSubBtn">Cancel Subscription</button>
            ` : ""}
          </div>
        </div>

        <div class="lv-manage-card">
          <h4>Payment Gateway Integration Status</h4>
          <p>India (INR): <strong>Razorpay</strong> â€” ${prov.razorpay?.configured ? "Configured" : "Awaiting server keys (" + (prov.razorpay?.missingEnv || []).join(", ") + ")"}</p>
          <p>International (USD): <strong>Stripe</strong> â€” ${prov.stripe?.configured ? "Configured" : "Awaiting server keys (" + (prov.stripe?.missingEnv || []).join(", ") + ")"}</p>
          <p class="lv-sub-meta">Security rule: Subscriptions and credits are strictly server-controlled and never activated by frontend clicks alone.</p>
        </div>
      </div>
    `;
  }

  function renderHistoryTab(sub) {
    const rows = sub.billingHistory || [];
    if (rows.length === 0) {
      return `
        <div class="lv-empty-history">
          <h4>No Billing History Yet</h4>
          <p>No verified payments or subscription invoices have been recorded for this account.</p>
        </div>
      `;
    }

    return `
      <div class="lv-history-wrap">
        <table class="lv-history-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Plan / Item</th>
              <th>Billing Period</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Reference</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td>${new Date(r.date).toLocaleDateString()}</td>
                <td>${escapeHtml(r.plan)}</td>
                <td>${escapeHtml(r.billingPeriod)}</td>
                <td>${escapeHtml(CFG.formatCurrency(r.amount, r.currency))}</td>
                <td><span class="lv-sub-status-pill">${escapeHtml(r.status)}</span></td>
                <td><code>${escapeHtml(r.reference)}</code></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderModalContent() {
    const modal = ensureModal();
    const shell = modal.querySelector(".lv-sub-shell");
    const sub = state.subscription || getFallbackSummary();

    let tabBody = "";
    if (state.activeTab === "plans") tabBody = renderPlansTab(sub);
    else if (state.activeTab === "topups") tabBody = renderTopupsTab();
    else if (state.activeTab === "manage") tabBody = renderManageTab(sub);
    else if (state.activeTab === "history") tabBody = renderHistoryTab(sub);

    shell.innerHTML = `
      <header class="lv-sub-header">
        <div>
          <div class="lv-sub-eyebrow">LORVYA AI SUBSCRIPTION &amp; UPGRADE CENTER</div>
          <h2 id="lvSubCenterTitle">Upgrade LORVYA</h2>
          <p class="lv-sub-subtitle">Proposed subscription plans and credit allowances. Switch billing cycles to preview quarterly, half-yearly, and annual savings.</p>
        </div>
        <button type="button" class="lv-sub-close-btn" id="lvCloseUpgradeCenterBtn" aria-label="Close Upgrade LORVYA dialog">&times;</button>
      </header>

      ${renderDashboardBar(sub)}

      ${state.notice ? `
        <div class="lv-sub-notice lv-notice-${escapeHtml(state.notice.type || "info")}" role="status">
          <span>${escapeHtml(state.notice.text)}</span>
          <button type="button" class="lv-notice-dismiss" id="lvDismissNoticeBtn" aria-label="Dismiss message">&times;</button>
        </div>
      ` : ""}

      ${state.confirmAction ? `
        <div class="lv-confirm-banner" role="alertdialog" aria-label="Confirm subscription change">
          <div>
            <strong>${escapeHtml(state.confirmAction.title)}</strong>
            <p>${escapeHtml(state.confirmAction.description)}</p>
          </div>
          <div class="lv-confirm-btns">
            <button type="button" class="lv-plan-action-btn is-secondary" id="lvAbortConfirmBtn">Keep Current</button>
            <button type="button" class="lv-plan-action-btn is-danger" id="lvExecuteConfirmBtn">${escapeHtml(state.confirmAction.confirmLabel)}</button>
          </div>
        </div>
      ` : ""}

      <nav class="lv-sub-tabs" aria-label="Subscription center sections">
        <button type="button" class="lv-sub-tab ${state.activeTab === "plans" ? "is-active" : ""}" data-tab="plans">Subscription Plans</button>
        <button type="button" class="lv-sub-tab ${state.activeTab === "topups" ? "is-active" : ""}" data-tab="topups">Credit Top-Ups</button>
        <button type="button" class="lv-sub-tab ${state.activeTab === "manage" ? "is-active" : ""}" data-tab="manage">Manage Subscription</button>
        <button type="button" class="lv-sub-tab ${state.activeTab === "history" ? "is-active" : ""}" data-tab="history">Billing History</button>
      </nav>

      <div class="lv-sub-content">
        ${tabBody}
      </div>
    `;

    bindModalEvents(shell);
  }

  async function initiateOrder(payload) {
    const userId = getCurrentUserEmail();
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-lorvya-user": userId
        },
        body: JSON.stringify({ ...payload, userId })
      });
      const data = await res.json();
      if (!data.ok) {
        state.notice = { type: "error", text: data.error || "Unable to initiate subscription request." };
      } else {
        if (data.subscription) state.subscription = data.subscription;
        state.notice = {
          type: data.mode === "free_transition" ? "success" : "info",
          text: data.message || "Checkout order initialized."
        };
      }
    } catch (_) {
      state.notice = {
        type: "error",
        text: "Backend billing API is unreachable. Ensure the LORVYA Node server is running."
      };
    }
    renderModalContent();
  }

  async function executeCancellation() {
    const userId = getCurrentUserEmail();
    try {
      const res = await fetch("/api/billing/cancel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-lorvya-user": userId
        },
        body: JSON.stringify({ userId, confirmed: true })
      });
      const data = await res.json();
      if (!data.ok) {
        state.notice = { type: "error", text: data.error || "Cancellation failed." };
      } else {
        if (data.subscription) state.subscription = data.subscription;
        state.notice = { type: "success", text: data.message };
      }
    } catch (_) {
      state.notice = { type: "error", text: "Could not reach backend to confirm cancellation." };
    }
    state.confirmAction = null;
    renderModalContent();
  }

  function bindModalEvents(shell) {
    shell.querySelector("#lvCloseUpgradeCenterBtn")?.addEventListener("click", closeUpgradeCenter);
    shell.querySelector("#lvDismissNoticeBtn")?.addEventListener("click", () => {
      state.notice = null;
      renderModalContent();
    });

    shell.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        state.confirmAction = null;
        renderModalContent();
      });
    });

    shell.querySelectorAll("[data-switch-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.switchTab;
        renderModalContent();
      });
    });

    shell.querySelectorAll("[data-period]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.periodId = btn.dataset.period;
        renderModalContent();
      });
    });

    shell.querySelectorAll("[data-currency]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.currency = btn.dataset.currency;
        renderModalContent();
      });
    });

    shell.querySelectorAll("[data-plan-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const planId = btn.dataset.planId;
        const action = btn.dataset.planAction;
        if (action === "current") return;

        if (planId === "free") {
          state.confirmAction = {
            title: "Confirm Downgrade to Free Plan?",
            description: "Your account will revert to the Free tier (300 one-time trial credits). Paid credits will not be added.",
            confirmLabel: "Confirm Downgrade",
            onConfirm: () => {
              state.confirmAction = null;
              initiateOrder({ kind: "subscription", planId: "free", billingPeriod: "monthly", currency: state.currency });
            }
          };
          renderModalContent();
          return;
        }

        initiateOrder({
          kind: "subscription",
          planId,
          billingPeriod: state.periodId,
          currency: state.currency
        });
      });
    });

    shell.querySelectorAll("[data-topup-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        initiateOrder({
          kind: "topup",
          topupId: btn.dataset.topupId,
          currency: state.currency
        });
      });
    });

    shell.querySelector("#lvPromptCancelSubBtn")?.addEventListener("click", () => {
      state.confirmAction = {
        title: "Confirm Subscription Cancellation?",
        description: "Your subscription will be canceled and your plan will revert to Free. This action is confirmed by the backend.",
        confirmLabel: "Yes, Cancel Subscription",
        onConfirm: executeCancellation
      };
      renderModalContent();
    });

    shell.querySelector("#lvAbortConfirmBtn")?.addEventListener("click", () => {
      state.confirmAction = null;
      renderModalContent();
    });

    shell.querySelector("#lvExecuteConfirmBtn")?.addEventListener("click", () => {
      if (state.confirmAction && typeof state.confirmAction.onConfirm === "function") {
        state.confirmAction.onConfirm();
      }
    });
  }

  async function openUpgradeCenter(initialTab) {
    hideLegacyChoosePlanOverlay();
    state.lastFocus = document.activeElement;
    if (initialTab) state.activeTab = initialTab;
    state.notice = null;
    state.confirmAction = null;
    const modal = ensureModal();
    modal.hidden = false;
    renderModalContent();
    modal.querySelector(".lv-sub-shell")?.focus();
    await fetchSubscriptionSummary();
    renderModalContent();
  }

  function closeUpgradeCenter() {
    const modal = document.getElementById("lorvyaUpgradeCenterModal");
    if (modal) modal.hidden = true;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") {
      state.lastFocus.focus();
    }
  }

  window.lorvyaOpenUpgradeModal = () => openUpgradeCenter("plans");
  window.lorvyaCloseUpgradeModal = closeUpgradeCenter;

  // Intercept any Upgrade click (button, dropdown item, or sidebar footer) AND catch the legacy overlay if opened
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("button, a, [role='button'], [role='menuitem'], .menu-item, .dropdown-item");
    if (!trigger) return;
    if (trigger.closest("#lorvyaUpgradeCenterModal")) return;

    const label = (trigger.textContent || "").trim().toLowerCase();
    if (
      trigger.id === "upgradeButton" ||
      trigger.dataset.nav === "upgrade" ||
      trigger.classList.contains("upgrade-btn") ||
      label.includes("upgrade") ||
      label.includes("choose your plan") ||
      label.includes("plans")
    ) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openUpgradeCenter("plans");
      return;
    }

    setTimeout(() => {
      if (hideLegacyChoosePlanOverlay()) {
        openUpgradeCenter("plans");
      }
    }, 0);
  }, true);
})();
/* === END LORVYA_COMPLETE_SUBSCRIPTION_CENTER === */
/* === LORVYA_MASTER_NAV_ROUTER_FIX === */
(() => {
  if (window.__lvMasterNavRouterFix) return;
  window.__lvMasterNavRouterFix = true;

  const SECTION_KEYS = ["home", "chats", "projects", "templates", "tools", "explore"];
  let currentSection = "home";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeNavButtons() {
    const sidebar = document.querySelector(".sidebar, aside");
    if (!sidebar) return [];

    const navButtons = [];
    sidebar.querySelectorAll("button, a, [role='button'], .sidebar-nav-item").forEach((el) => {
      if (el.closest(".sidebar-footer, .sidebar-user, .user-profile, .recent-chats, #recentChats")) return;
      const rawText = (el.textContent || "").trim().toLowerCase();
      if (SECTION_KEYS.includes(rawText)) {
        el.dataset.lvSection = rawText;
        el.setAttribute("data-nav", rawText);
        navButtons.push(el);
      }
    });
    return navButtons;
  }

  function setActiveSidebarItem(section) {
    const buttons = normalizeNavButtons();
    buttons.forEach((btn) => {
      const isMatch = btn.dataset.lvSection === section;
      btn.classList.toggle("active", isMatch);
      btn.classList.toggle("is-active", isMatch);
      btn.setAttribute("aria-current", isMatch ? "page" : "false");
    });
  }

  function findNativeTemplatesContainer() {
    // Locate the existing Templates section/modal/container in the DOM without deleting it
    return (
      document.getElementById("templatesView") ||
      document.getElementById("templatesSection") ||
      document.getElementById("templatesModal") ||
      document.querySelector('[data-view="templates"], [data-section="templates"], .templates-view, .templates-section') ||
      Array.from(document.querySelectorAll("section, div")).find((el) => {
        if (el.id && el.id.startsWith("lvIndependentView")) return false;
        const heading = el.querySelector("h1, h2, h3");
        return heading && (heading.textContent || "").trim().toLowerCase() === "templates";
      })
    );
  }

  function getWorkspaceHost() {
    return (
      document.querySelector(".main-content, .workspace-main, main, .chat-container, .app-main") ||
      document.querySelector(".app")
    );
  }

  function ensureIndependentViewContainer() {
    let host = document.getElementById("lvIndependentSectionHost");
    if (host) return host;

    const workspace = getWorkspaceHost();
    if (!workspace) return null;

    host = document.createElement("section");
    host.id = "lvIndependentSectionHost";
    host.className = "lv-independent-section-host";
    host.hidden = true;
    host.setAttribute("aria-live", "polite");

    const composer = workspace.querySelector(".composer-shell, .composer-wrap, form");
    if (composer && composer.parentElement === workspace) {
      workspace.insertBefore(host, composer);
    } else {
      workspace.appendChild(host);
    }
    return host;
  }

  async function loadRealProjects() {
    // 1. Check backend API if available
    try {
      const res = await fetch("/api/projects");
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (Array.isArray(data.projects) ? data.projects : null);
        if (list) return list;
      }
    } catch (_) {}

    // 2. Check existing localStorage project entries without fabricating fake projects
    try {
      const raw = localStorage.getItem("lorvyaProjects") || localStorage.getItem("projects");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}

    return [];
  }

  function discoverRealTools() {
    // Read actual tools already defined in the app (Tools popover or global config)
    const discovered = [];
    const seen = new Set();

    document.querySelectorAll("#composerToolsMenu button, .tools-menu button, [data-tool], .tool-item").forEach((el) => {
      const name = (el.dataset.toolName || el.querySelector(".tool-name, strong")?.textContent || el.textContent || "").trim();
      const desc = (el.dataset.toolDesc || el.querySelector(".tool-desc, small, p")?.textContent || "").trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        discovered.push({
          id: el.dataset.tool || name.toLowerCase().replace(/\s+/g, "_"),
          name,
          description: desc || "Integrated LORVYA workspace tool.",
          triggerEl: el
        });
      }
    });

    if (Array.isArray(window.LORVYA_TOOLS)) {
      window.LORVYA_TOOLS.forEach((t) => {
        if (t && t.name && !seen.has(t.name.toLowerCase())) {
          seen.add(t.name.toLowerCase());
          discovered.push({
            id: t.id || t.name,
            name: t.name,
            description: t.description || "Integrated LORVYA workspace tool."
          });
        }
      });
    }

    return discovered;
  }

  async function loadRealExploreItems() {
    try {
      const res = await fetch("/api/explore");
      if (res.ok) {
        const data = await res.json();
        const items = Array.isArray(data) ? data : (Array.isArray(data.items) ? data.items : null);
        if (items) return items;
      }
    } catch (_) {}

    if (Array.isArray(window.LORVYA_EXPLORE_ITEMS)) {
      return window.LORVYA_EXPLORE_ITEMS;
    }
    return [];
  }

  async function renderProjectsView(host) {
    host.innerHTML = `<div class="lv-sec-loading">Loading projects...</div>`;
    const projects = await loadRealProjects();

    if (projects.length === 0) {
      host.innerHTML = `
        <div class="lv-sec-header">
          <div>
            <h2>Projects</h2>
            <p>Manage and open your LORVYA AI software engineering workspaces.</p>
          </div>
          <button type="button" class="lv-sec-primary-btn" id="lvCreateProjectBtn">+ New Project</button>
        </div>
        <div class="lv-sec-empty">
          <h3>No projects found yet</h3>
          <p>You have not created any projects yet. Start a new task or create a project workspace to see it here.</p>
          <button type="button" class="lv-sec-primary-btn" id="lvEmptyCreateProjectBtn">Create First Project</button>
        </div>
      `;
    } else {
      host.innerHTML = `
        <div class="lv-sec-header">
          <div>
            <h2>Projects</h2>
            <p>${projects.length} project${projects.length === 1 ? "" : "s"} available in your workspace.</p>
          </div>
          <button type="button" class="lv-sec-primary-btn" id="lvCreateProjectBtn">+ New Project</button>
        </div>
        <div class="lv-sec-grid">
          ${projects.map((p, idx) => `
            <article class="lv-sec-card">
              <div class="lv-sec-card-title">${escapeHtml(p.name || p.title || `Project ${idx + 1}`)}</div>
              <p class="lv-sec-card-desc">${escapeHtml(p.description || p.path || "LORVYA workspace project")}</p>
              <div class="lv-sec-card-meta">${p.updatedAt ? "Updated " + new Date(p.updatedAt).toLocaleDateString() : "Ready"}</div>
              <button type="button" class="lv-sec-outline-btn" data-open-project-idx="${idx}">Open Project</button>
            </article>
          `).join("")}
        </div>
      `;
    }

    const triggerNewProject = () => {
      const existingCreate = document.querySelector("#createProjectButton, [data-action='create-project'], #newTaskButton");
      if (existingCreate) {
        existingCreate.click();
      } else {
        switchToSection("home");
        const input = document.getElementById("taskInput");
        if (input) {
          input.focus();
          input.placeholder = "Describe the project you want LORVYA AI to create...";
        }
      }
    };

    host.querySelector("#lvCreateProjectBtn")?.addEventListener("click", triggerNewProject);
    host.querySelector("#lvEmptyCreateProjectBtn")?.addEventListener("click", triggerNewProject);

    host.querySelectorAll("[data-open-project-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const proj = projects[Number(btn.dataset.openProjectIdx)];
        if (!proj) return;
        if (typeof window.openProject === "function") {
          window.openProject(proj.id || proj.name);
        } else {
          switchToSection("home");
          const input = document.getElementById("taskInput");
          if (input) {
            input.value = `Open project: ${proj.name || proj.title}`;
            input.focus();
          }
        }
      });
    });
  }

  function renderToolsView(host) {
    const tools = discoverRealTools();

    if (tools.length === 0) {
      host.innerHTML = `
        <div class="lv-sec-header">
          <div>
            <h2>Tools</h2>
            <p>Developer tools and agent capabilities available in LORVYA AI.</p>
          </div>
        </div>
        <div class="lv-sec-empty">
          <h3>No standalone tools registered</h3>
          <p>No additional tools are currently registered in this workspace. You can access prompt tools directly from the composer bar.</p>
        </div>
      `;
      return;
    }

    host.innerHTML = `
      <div class="lv-sec-header">
        <div>
          <h2>Tools</h2>
          <p>${tools.length} supported tool${tools.length === 1 ? "" : "s"} available in LORVYA AI.</p>
        </div>
      </div>
      <div class="lv-sec-grid">
        ${tools.map((t, idx) => `
          <article class="lv-sec-card">
            <div class="lv-sec-card-title">${escapeHtml(t.name)}</div>
            <p class="lv-sec-card-desc">${escapeHtml(t.description)}</p>
            <button type="button" class="lv-sec-outline-btn" data-run-tool-idx="${idx}">Use Tool</button>
          </article>
        `).join("")}
      </div>
    `;

    host.querySelectorAll("[data-run-tool-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tool = tools[Number(btn.dataset.runToolIdx)];
        if (!tool) return;
        switchToSection("home");
        if (tool.triggerEl && typeof tool.triggerEl.click === "function") {
          tool.triggerEl.click();
        }
        const input = document.getElementById("taskInput");
        if (input) input.focus();
      });
    });
  }

  async function renderExploreView(host) {
    if (typeof window.lorvyaMountExploreGallery === "function") {
      await window.lorvyaMountExploreGallery();
      return;
    }
    host.innerHTML = '<div class="lv-sec-loading">Loading Explore...</div>';
  }

  function toggleChatAndHeroVisibility(showChat) {
    const hero = document.querySelector(".welcome-screen, .hero-section, #welcomeScreen");
    const messages = document.querySelector(".messages-container, #messagesContainer, .chat-messages");
    if (hero) hero.style.display = showChat ? "" : "none";
    if (messages) messages.style.display = showChat ? "" : "none";
  }

  async function switchToSection(section) {
    currentSection = section;
    setActiveSidebarItem(section);

    const host = ensureIndependentViewContainer();
    const nativeTemplates = findNativeTemplatesContainer();

    // Always hide native Templates unless the user explicitly clicked "templates"
    if (nativeTemplates && section !== "templates") {
      nativeTemplates.hidden = true;
      nativeTemplates.style.display = "none";
    }

    if (section === "home" || section === "chats") {
      if (host) host.hidden = true;
      toggleChatAndHeroVisibility(true);
      return;
    }

    if (section === "templates") {
      if (host) host.hidden = true;
      if (nativeTemplates) {
        toggleChatAndHeroVisibility(false);
        nativeTemplates.hidden = false;
        nativeTemplates.style.display = "";
      } else if (host) {
        toggleChatAndHeroVisibility(false);
        host.hidden = false;
        host.innerHTML = `
          <div class="lv-sec-header"><div><h2>Templates</h2><p>Project starter templates.</p></div></div>
          <div class="lv-sec-empty"><h3>No templates loaded</h3><p>No project templates are currently configured.</p></div>
        `;
      }
      return;
    }

    // Independent views: projects, tools, explore
    toggleChatAndHeroVisibility(false);
    if (!host) return;
    host.hidden = false;
    host.dataset.activeView = section;

    if (section === "projects") {
      await renderProjectsView(host);
    } else if (section === "tools") {
      renderToolsView(host);
    } else if (section === "explore") {
      await renderExploreView(host);
    }
  }

  // Intercept sidebar navigation clicks cleanly without breaking New Task, collapse, or resize
  document.addEventListener("click", (e) => {
    const sidebar = document.querySelector(".sidebar, aside");
    if (!sidebar || !sidebar.contains(e.target)) return;
    if (e.target.closest(".sidebar-footer, .sidebar-user, .user-profile, .recent-chats, #recentChats")) return;

    const btn = e.target.closest("button, a, [role='button'], .sidebar-nav-item");
    if (!btn) return;

    const txt = (btn.dataset.lvSection || btn.textContent || "").trim().toLowerCase();
    if (txt === "projects" || txt === "tools" || txt === "templates" || txt === "explore") {
      e.preventDefault();
      e.stopImmediatePropagation();
      switchToSection(txt);
    } else if (txt === "home" || txt === "chats") {
      setTimeout(() => switchToSection(txt), 0);
    }
  }, true);

  // Also restore chat view when clicking "+ New Task" or a recent chat item
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("#newTaskButton, .new-task-btn, .recent-chat-item, #recentChats button, #recentChats a");
    if (btn) {
      const host = document.getElementById("lvIndependentSectionHost");
      if (host) host.hidden = true;
      const nativeTemplates = findNativeTemplatesContainer();
      if (nativeTemplates) nativeTemplates.style.display = "none";
      toggleChatAndHeroVisibility(true);
    }
  }, true);

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", normalizeNavButtons) : normalizeNavButtons();
})();
/* === END LORVYA_MASTER_NAV_ROUTER_FIX === */
/* === LORVYA_SUBPAGE_WORKSPACE_CLEANUP === */
(() => {
  if (window.__lvSubpageWorkspaceCleanup) return;
  window.__lvSubpageWorkspaceCleanup = true;

  const SUBPAGES = new Set(["projects", "tools", "templates", "explore"]);

  function syncWorkspaceVisibility(section) {
    document.body.dataset.lvActiveSection = section;
    const host = document.getElementById("lvIndependentSectionHost");
    if (!host || !host.parentElement) return;

    const isSubpage = SUBPAGES.has(section);
    Array.from(host.parentElement.children).forEach((sibling) => {
      if (sibling === host) return;
      if (sibling.tagName === "HEADER" || sibling.classList.contains("top-bar") || sibling.classList.contains("main-header")) return;
      if (isSubpage) {
        if (!sibling.dataset.lvPrevDisplay) {
          sibling.dataset.lvPrevDisplay = sibling.style.display || "__empty__";
        }
        sibling.style.setProperty("display", "none", "important");
      } else if (sibling.dataset.lvPrevDisplay) {
        const prev = sibling.dataset.lvPrevDisplay;
        sibling.style.display = prev === "__empty__" ? "" : prev;
        delete sibling.dataset.lvPrevDisplay;
      }
    });
  }

  // Watch host hidden attribute changes so visibility stays synced automatically
  const attachObserver = () => {
    const host = document.getElementById("lvIndependentSectionHost");
    if (!host) {
      setTimeout(attachObserver, 100);
      return;
    }
    const obs = new MutationObserver(() => {
      const sec = host.hidden ? "home" : (host.dataset.activeView || "projects");
      syncWorkspaceVisibility(sec);
    });
    obs.observe(host, { attributes: true, attributeFilter: ["hidden", "data-active-view"] });
  };

  // Wire inline Create Project form when "+ New Project" or "Create First Project" is clicked
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("#lvCreateProjectBtn, #lvEmptyCreateProjectBtn");
    if (!btn) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const host = document.getElementById("lvIndependentSectionHost");
    if (!host) return;
    if (host.querySelector(".lv-inline-project-form")) {
      host.querySelector(".lv-inline-project-form input")?.focus();
      return;
    }

    const form = document.createElement("form");
    form.className = "lv-inline-project-form";
    form.innerHTML = `
      <input type="text" name="projectName" placeholder="Project name (e.g. portfolio-app)" required />
      <input type="text" name="projectDesc" placeholder="Short description (optional)" />
      <button type="submit" class="lv-sec-primary-btn">Save Project</button>
      <button type="button" class="lv-sec-outline-btn" id="lvCancelNewProjectBtn">Cancel</button>
    `;

    const header = host.querySelector(".lv-sec-header");
    if (header) header.insertAdjacentElement("afterend", form);
    else host.prepend(form);

    form.querySelector("input[name='projectName']")?.focus();

    form.querySelector("#lvCancelNewProjectBtn")?.addEventListener("click", () => form.remove());

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const nameVal = (form.querySelector("input[name='projectName']")?.value || "").trim();
      const descVal = (form.querySelector("input[name='projectDesc']")?.value || "").trim();
      if (!nameVal) return;

      let existing = [];
      try {
        existing = JSON.parse(localStorage.getItem("lorvyaProjects") || "[]");
        if (!Array.isArray(existing)) existing = [];
      } catch (_) { existing = []; }

      existing.unshift({
        id: "proj_" + Date.now(),
        name: nameVal,
        description: descVal || "LORVYA AI workspace project",
        updatedAt: new Date().toISOString()
      });
      localStorage.setItem("lorvyaProjects", JSON.stringify(existing));

      // Re-click the Projects nav item to refresh the list cleanly
      document.querySelector('[data-lv-section="projects"]')?.click();
    });
  }, true);

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", attachObserver) : attachObserver();
})();
/* === END LORVYA_SUBPAGE_WORKSPACE_CLEANUP === */
/* === LORVYA_EXACT_HERO_HIDE_FIX === */
(() => {
  if (window.__lvExactHeroHideFix) return;
  window.__lvExactHeroHideFix = true;

  const SUBPAGES = new Set(["projects", "tools", "templates", "explore"]);
  const taggedNodes = new Set();

  function tagHomeHeroElements() {
    const host = document.getElementById("lvIndependentSectionHost");

    // 1. Find the "Hello, I'm LORVYA AI" or "What can I help you build?" heading container
    document.querySelectorAll("h1, h2, h3, div, p").forEach((el) => {
      if (host && host.contains(el)) return;
      const txt = (el.textContent || "").trim();
      if (txt === "Hello, I'm LORVYA AI" || txt === "What can I help you build?") {
        const block = el.closest("section, .hero, .welcome, .empty-state") || el.parentElement;
        if (block && block !== document.body && (!host || !block.contains(host))) {
          block.dataset.lvHomeOnly = "true";
          taggedNodes.add(block);
        }
      }
    });

    // 2. Find the composer wrapper (#taskInput)
    const input = document.getElementById("taskInput");
    if (input) {
      let comp = input.parentElement;
      while (comp && comp !== document.body && (!host || !comp.contains(host))) {
        if (comp.classList.contains("composer-shell") || comp.classList.contains("composer-wrap") || comp.tagName === "FORM") {
          break;
        }
        comp = comp.parentElement;
      }
      if (comp && comp !== document.body && (!host || !comp.contains(host))) {
        comp.dataset.lvHomeOnly = "true";
        taggedNodes.add(comp);
      }
    }

    // 3. Find the Chat / Task switcher & quick action chips ("Build an App", "Write Code", "Debug & Fix")
    document.querySelectorAll("button, a, div").forEach((el) => {
      if (host && host.contains(el)) return;
      if (el.closest(".sidebar, aside, header")) return;
      const txt = (el.textContent || "").trim();
      if (txt === "Build an App" || txt === "Write Code" || txt === "Debug & Fix" || txt === "Deploy") {
        const listWrap = el.parentElement?.parentElement || el.parentElement;
        if (listWrap && listWrap !== document.body && (!host || !listWrap.contains(host))) {
          listWrap.dataset.lvHomeOnly = "true";
          taggedNodes.add(listWrap);
        }
      }
      if (el.children.length === 0 && (txt === "Chat" || txt === "Task")) {
        const toggleWrap = el.parentElement;
        if (toggleWrap && toggleWrap !== document.body && (!host || !toggleWrap.contains(host))) {
          toggleWrap.dataset.lvHomeOnly = "true";
          taggedNodes.add(toggleWrap);
        }
      }
    });
  }

  function applySubpageVisibility() {
    tagHomeHeroElements();
    const host = document.getElementById("lvIndependentSectionHost");
    const section = document.body.dataset.lvActiveSection || (host && !host.hidden ? host.dataset.activeView : "home");
    const hideHome = SUBPAGES.has(section);

    taggedNodes.forEach((node) => {
      if (hideHome) {
        node.style.setProperty("display", "none", "important");
      } else {
        node.style.removeProperty("display");
      }
    });
  }

  const boot = () => {
    applySubpageVisibility();
    const obs = new MutationObserver(() => applySubpageVisibility());
    obs.observe(document.body, { attributes: true, attributeFilter: ["data-lv-active-section"] });
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_EXACT_HERO_HIDE_FIX === */


/* === LORVYA_COMMUNITY_EXPLORE_GALLERY === */
(() => {
  if (window.__lvCommunityExploreGallery) return;
  window.__lvCommunityExploreGallery = true;

  const CFG = window.LORVYA_EXPLORE_CONFIG;
  if (!CFG) return;

  const state = {
    viewMode: "gallery", // gallery | my_submissions | admin
    search: "",
    category: "All",
    sort: "latest",
    page: 1,
    pageSize: 9,
    loading: false,
    error: null,
    items: [],
    featuredProjects: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
    isAdmin: false,
    eligibleProjects: [],
    mySubmissions: [],
    adminData: { submissions: [], reports: [] },
    activeProject: null,
    showSubmitModal: false,
    reportTarget: null,
    toast: null
  };

  function getUserIdentity() { if (window.lorvyaResolveSessionUser) { const resolved = window.lorvyaResolveSessionUser(); if (resolved && resolved.authenticated) return resolved; }
    try {
      const stored = JSON.parse(localStorage.getItem("lorvyaUser") || localStorage.getItem("user") || "null");
      if (stored && (stored.email || stored.id)) {
        return {
          authenticated: true,
          userId: stored.email || stored.id,
          displayName: stored.name || stored.displayName || (stored.email || "").split("@")[0]
        };
      }
    } catch (_) {}

    const footer = document.querySelector(".sidebar-footer, .sidebar-user, .user-profile");
    const emailMatch = (footer?.textContent || "").match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) {
      return {
        authenticated: true,
        userId: emailMatch[0],
        displayName: emailMatch[0].split("@")[0]
      };
    }
    return { authenticated: false, userId: "", displayName: "" };
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function apiHeaders(extra) {
    const user = getUserIdentity();
    return {
      "Content-Type": "application/json",
      ...(user.userId ? { "x-lorvya-user": user.userId } : {}),
      ...(extra || {})
    };
  }

  async function syncLocalProjectsToOwnershipRegistry() {
    const user = getUserIdentity();
    if (!user.authenticated) return;
    try {
      const localProjects = JSON.parse(localStorage.getItem("lorvyaProjects") || "[]");
      document.querySelectorAll(".recent-chats button, .recent-chats a, #recentChats button, #recentChats a").forEach((el, i) => {
        const label = (el.textContent || "").trim();
        if (label && label.length >= 2) {
          localProjects.push({
            id: "chat_build_" + i + "_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 32),
            name: label.slice(0, 80),
            description: "Created in LORVYA Chat / Task session"
          });
        }
      });
      if (!Array.isArray(localProjects)) return;
      for (const p of localProjects) {
        if (!p || !p.id || !p.name) continue;
        await fetch("/api/explore/register-project", {
          method: "POST",
          headers: apiHeaders(),
          body: JSON.stringify({
            id: p.id,
            name: p.name,
            description: p.description || ""
          })
        });
      }
    } catch (_) {}
  }

  window.lorvyaMountExploreGallery = loadExploreMetaAndData;
  async function loadExploreMetaAndData() {
    state.loading = true;
    state.error = null;
    renderExploreSection();

    try {
      await syncLocalProjectsToOwnershipRegistry();

      const metaRes = await fetch("/api/explore/meta", { headers: apiHeaders() });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        state.isAdmin = Boolean(meta.isAdmin);
        state.eligibleProjects = Array.isArray(meta.eligibleProjects) ? meta.eligibleProjects : [];
      }

      if (state.viewMode === "gallery") {
        const params = new URLSearchParams({
          q: state.search,
          category: state.category,
          sort: state.sort,
          page: String(state.page),
          pageSize: String(state.pageSize)
        });
        const res = await fetch(`/api/explore/projects?${params.toString()}`, { headers: apiHeaders() });
        if (!res.ok) throw new Error("Unable to load community gallery.");
        const data = await res.json();
        state.items = data.items || [];
        state.featuredProjects = data.featuredProjects || [];
        state.pagination = data.pagination || { page: 1, totalPages: 1, total: 0 };
      } else if (state.viewMode === "my_submissions") {
        const res = await fetch("/api/explore/my-submissions", { headers: apiHeaders() });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "Sign in to manage your submissions.");
        state.mySubmissions = data.submissions || [];
      } else if (state.viewMode === "admin") {
        const res = await fetch("/api/explore/admin/submissions", { headers: apiHeaders() });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "Administrator access denied.");
        state.adminData = { submissions: data.submissions || [], reports: data.reports || [] };
      }
    } catch (err) {
      state.error = err.message || "Error loading Explore.";
    } finally {
      state.loading = false;
      renderExploreSection();
    }
  }

  function renderThumbnail(item) {
    if (item.thumbnailReference) {
      return `<img src="${escapeHtml(item.thumbnailReference)}" alt="${escapeHtml(item.title)} thumbnail" loading="lazy" />`;
    }
    return `
      <div class="lv-exp-placeholder-thumb" aria-hidden="true">
        <span class="lv-exp-ph-badge">LORVYA AI</span>
        <span class="lv-exp-ph-cat">${escapeHtml(item.category)}</span>
      </div>
    `;
  }

  function renderProjectCard(item, isFeaturedCard) {
    return `
      <article class="lv-exp-card ${isFeaturedCard ? "is-featured" : ""}">
        <div class="lv-exp-thumb-wrap">
          ${renderThumbnail(item)}${item.featured ? '<span class="lv-exp-featured-pill">Featured</span>' : ""}
          <span class="lv-exp-cat-pill">${escapeHtml(item.category)}</span>
        </div>
        <div class="lv-exp-card-body">
          <h3 class="lv-exp-card-title">${escapeHtml(item.title)}</h3>
          <p class="lv-exp-card-desc">${escapeHtml(item.description)}</p>
          <div class="lv-exp-meta-row">
            <span>By <strong>${escapeHtml(item.creatorDisplayName)}</strong></span>
            <span>${item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : ""}</span>
          </div>
          <div class="lv-exp-stats-row">
            <span>ðŸ‘ ${Number(item.viewCount || 0).toLocaleString()}</span>
            <button type="button" class="lv-exp-like-chip ${item.likedByMe ? "is-liked" : ""}" data-like-id="${escapeHtml(item.id)}" aria-label="Like ${escapeHtml(item.title)}">
              â™¥ ${Number(item.likeCount || 0).toLocaleString()}
            </button>
          </div>
          <div class="lv-exp-card-actions">
            <button type="button" class="lv-sec-primary-btn" data-open-detail-id="${escapeHtml(item.id)}" data-open-preview="true">Preview</button>
            <button type="button" class="lv-sec-outline-btn" data-open-detail-id="${escapeHtml(item.id)}">Details</button>
          </div>
        </div>
      </article>
    `;
  }

  function renderGalleryView() {
    const categoryChips = ["All", ...CFG.CATEGORIES].map((cat) => `
      <button type="button" class="lv-exp-chip ${state.category === cat ? "is-active" : ""}" data-exp-cat="${escapeHtml(cat)}">
        ${escapeHtml(cat)}
      </button>
    `).join("");

    const showFeaturedRow =
      state.sort !== "featured" &&
      state.category === "All" &&
      !state.search &&
      state.featuredProjects.length > 0;

    return `
      <div class="lv-exp-toolbar">
        <div class="lv-exp-search-wrap">
          <input
            type="search"
            id="lvExploreSearchInput"
            placeholder="Search community apps, dashboards, AI tools, or creators..."
            value="${escapeHtml(state.search)}"
            aria-label="Search community projects"
          />
        </div>
        <div class="lv-exp-sort-wrap">
          <label for="lvExploreSortSelect">Sort:</label>
          <select id="lvExploreSortSelect">
            <option value="latest" ${state.sort === "latest" ? "selected" : ""}>Latest</option>
            <option value="most_viewed" ${state.sort === "most_viewed" ? "selected" : ""}>Most Viewed</option>
            <option value="most_liked" ${state.sort === "most_liked" ? "selected" : ""}>Most Liked</option>
            <option value="featured" ${state.sort === "featured" ? "selected" : ""}>Featured</option>
          </select>
        </div>
      </div>

      <div class="lv-exp-categories" role="group" aria-label="Filter by category">
        ${categoryChips}
      </div>

      ${state.loading ? `<div class="lv-sec-loading">Loading approved community projects...</div>` : ""}

      ${!state.loading && state.error ? `
        <div class="lv-sec-empty">
          <h3>Could not load Explore</h3>
          <p>${escapeHtml(state.error)}</p>
          <button type="button" class="lv-sec-primary-btn" id="lvRetryExploreBtn">Retry</button>
        </div>
      ` : ""}

      ${!state.loading && !state.error && showFeaturedRow ? `
        <div class="lv-exp-block">
          <h3 class="lv-exp-block-title">Featured Community Projects</h3>
          <div class="lv-exp-grid">
            ${state.featuredProjects.map((p) => renderProjectCard(p, true)).join("")}
          </div>
        </div>
      ` : ""}

      ${!state.loading && !state.error ? `
        <div class="lv-exp-block">
          <h3 class="lv-exp-block-title">${state.sort === "featured" ? "Featured Projects" : "Published Community Projects"}</h3>
          ${state.items.length === 0 ? `
            <div class="lv-sec-empty">
              <h3>No approved community projects yet</h3>
              <p>Only genuine LORVYA projects submitted by their creators and approved by an administrator appear here. Be the first to submit a project for review!</p>
              <button type="button" class="lv-sec-primary-btn" id="lvEmptySubmitProjectBtn">SUBMIT YOUR PROJECT</button>
            </div>
          ` : `
            <div class="lv-exp-grid">
              ${state.items.map((p) => renderProjectCard(p, false)).join("")}
            </div>
            ${state.pagination.totalPages > 1 ? `
              <div class="lv-exp-pagination">
                <button type="button" class="lv-sec-outline-btn" id="lvExpPrevPage" ${state.pagination.page <= 1 ? "disabled" : ""}>Previous</button>
                <span>Page ${state.pagination.page} of ${state.pagination.totalPages}</span>
                <button type="button" class="lv-sec-outline-btn" id="lvExpNextPage" ${state.pagination.page >= state.pagination.totalPages ? "disabled" : ""}>Next</button>
              </div>
            ` : ""}
          `}
        </div>
      ` : ""}
    `;
  }

  function renderMySubmissionsView() {
    if (state.loading) return `<div class="lv-sec-loading">Loading your submissions...</div>`;
    if (state.error) return `<div class="lv-sec-empty"><h3>Access Notice</h3><p>${escapeHtml(state.error)}</p></div>`;

    if (state.mySubmissions.length === 0) {
      return `
        <div class="lv-sec-empty">
          <h3>You have not submitted any projects yet</h3>
          <p>Submit one of your eligible LORVYA projects to enter the admin approval queue.</p>
          <button type="button" class="lv-sec-primary-btn" id="lvEmptySubmitProjectBtn">SUBMIT YOUR PROJECT</button>
        </div>
      `;
    }

    return `
      <div class="lv-exp-my-list">
        ${state.mySubmissions.map((s) => `
          <div class="lv-exp-my-card">
            <div class="lv-exp-my-top">
              <div>
                <h4>${escapeHtml(s.title)}</h4>
                <span class="lv-exp-meta-small">${escapeHtml(s.category)} Â· Submitted ${new Date(s.createdAt).toLocaleDateString()}</span>
              </div>
              <span class="lv-exp-status-badge status-${escapeHtml(s.status.toLowerCase().replace(/\s+/g, "-"))}">${escapeHtml(s.status)}</span>
            </div>
            <p>${escapeHtml(s.description)}</p>
            ${s.latestFeedback ? `<div class="lv-exp-feedback"><strong>Reviewer Feedback:</strong> ${escapeHtml(s.latestFeedback)}</div>` : ""}
            <div class="lv-exp-my-actions">
              ${(s.status === CFG.STATUSES.CHANGES_REQUESTED || s.status === CFG.STATUSES.REJECTED) ? `
                <button type="button" class="lv-sec-primary-btn" data-resubmit-id="${escapeHtml(s.id)}">Resubmit for Review</button>
              ` : ""}
              ${s.status !== CFG.STATUSES.REMOVED ? `
                <button type="button" class="lv-sec-outline-btn" data-withdraw-id="${escapeHtml(s.id)}">${s.status === CFG.STATUSES.APPROVED ? "Unpublish" : "Withdraw"}</button>
              ` : ""}
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function renderAdminView() {
    if (!state.isAdmin) {
      return `<div class="lv-sec-empty"><h3>Unauthorized</h3><p>Only verified administrators can access moderation controls.</p></div>`;
    }
    if (state.loading) return `<div class="lv-sec-loading">Loading moderation queue...</div>`;

    const subs = state.adminData.submissions || [];
    const reports = state.adminData.reports || [];

    return `
      <div class="lv-exp-block">
        <h3 class="lv-exp-block-title">Admin Moderation Queue (${subs.length} total)</h3>${subs.length === 0 ? `<div class="lv-sec-empty"><p>No community submissions to review yet.</p></div>` : `
          <div class="lv-exp-my-list">
            ${subs.map((s) => `
              <div class="lv-exp-my-card">
                <div class="lv-exp-my-top">
                  <div>
                    <h4>${escapeHtml(s.title)}</h4>
                    <span class="lv-exp-meta-small">Creator: ${escapeHtml(s.creatorDisplayName)} (${escapeHtml(s.creatorUserId)}) Â· Category: ${escapeHtml(s.category)} Â· Submitted: ${new Date(s.createdAt).toLocaleString()}</span>
                  </div>
                  <span class="lv-exp-status-badge status-${escapeHtml(s.status.toLowerCase().replace(/\s+/g, "-"))}">${escapeHtml(s.status)}</span>
                </div>
                <p>${escapeHtml(s.description)}</p>
                <div class="lv-admin-review-controls">
                  <input type="text" class="lv-admin-reason-input" id="adminReason_${escapeHtml(s.id)}" placeholder="Review notes / rejection or change-request explanation..." />
                  <button type="button" class="lv-sec-primary-btn" data-admin-action="approve" data-sub-id="${escapeHtml(s.id)}">Approve</button>
                  <button type="button" class="lv-sec-outline-btn" data-admin-action="request_changes" data-sub-id="${escapeHtml(s.id)}">Request Changes</button>
                  <button type="button" class="lv-sec-outline-btn" data-admin-action="reject" data-sub-id="${escapeHtml(s.id)}">Reject</button>
                  ${s.status === CFG.STATUSES.APPROVED ? `
                    <button type="button" class="lv-sec-outline-btn" data-admin-action="feature" data-featured="${!s.featured}" data-sub-id="${escapeHtml(s.id)}">${s.featured ? "Unfeature" : "Feature"}</button>
                    <button type="button" class="lv-sec-outline-btn" data-admin-action="remove" data-sub-id="${escapeHtml(s.id)}">Remove</button>
                  ` : ""}
                </div>
              </div>
            `).join("")}
          </div>
        `}
      </div>

      <div class="lv-exp-block">
        <h3 class="lv-exp-block-title">Community Reports (${reports.length})</h3>${reports.length === 0 ? `<p class="lv-exp-meta-small">No user reports recorded.</p>` : `
          <div class="lv-exp-my-list">
            ${reports.map((r) => `
              <div class="lv-exp-my-card">
                <strong>${escapeHtml(r.projectTitle)}</strong>
                <p>${escapeHtml(r.reason)}</p>
                <span class="lv-exp-meta-small">Reported by ${escapeHtml(r.reporterUserId)} on${new Date(r.createdAt).toLocaleString()}</span>
              </div>
            `).join("")}
          </div>
        `}
      </div>
    `;
  }

  function renderSubmitModal() {
    if (!state.showSubmitModal) return "";
    const user = getUserIdentity();
    if (!user.authenticated) {
      return `
        <div class="lv-exp-modal-backdrop" id="lvExpModalBackdrop">
          <div class="lv-exp-modal" role="dialog" aria-modal="true" aria-label="Sign in required">
            <div class="lv-exp-modal-head">
              <h3>Sign In Required</h3>
              <button type="button" class="lv-sub-close-btn" id="lvCloseExpModalBtn">&times;</button>
            </div>
            <p>Only authenticated LORVYA AI users can submit their LORVYA projects to the Community Explore gallery.</p>
          </div>
        </div>
      `;
    }

    const projectOptions = state.eligibleProjects.map((p) =>
      `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`
    ).join("");

    return `
      <div class="lv-exp-modal-backdrop" id="lvExpModalBackdrop">
        <div class="lv-exp-modal" role="dialog" aria-modal="true" aria-labelledby="lvSubmitModalTitle">
          <div class="lv-exp-modal-head">
            <div>
              <h3 id="lvSubmitModalTitle">Submit Your LORVYA Project</h3>
              <p>All submissions enter <strong>Pending Review</strong> and appear in public Explore only after administrator approval.</p>
            </div>
            <button type="button" class="lv-sub-close-btn" id="lvCloseExpModalBtn">&times;</button>
          </div>

          ${state.eligibleProjects.length === 0 ? `
            <div class="lv-sec-empty">
              <h4>No eligible LORVYA projects found</h4>
              <p>Create a project in the <strong>Projects</strong> section first. Only verified projects built in your LORVYA account can be submitted.</p>
            </div>
          ` : `
            <form id="lvCommunitySubmitForm" class="lv-exp-form">
              <label>
                <span>Select Your LORVYA Project *</span>
                <select name="projectId" required>${projectOptions}</select>
              </label>

              <label>
                <span>Public Project Title *</span>
                <input type="text" name="title" maxlength="90" required placeholder="e.g. AI Task Planner Dashboard" />
              </label>

              <label>
                <span>Category *</span>
                <select name="category" required>
                  ${CFG.CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
                </select>
              </label>

              <label>
                <span>Short Description *</span>
                <textarea name="description" rows="3" maxlength="500" required placeholder="Describe what your project does and how it was built with LORVYA..."></textarea>
              </label>

              <label>
                <span>Optional Tags (comma-separated)</span>
                <input type="text" name="tags" placeholder="dashboard, analytics, react" />
              </label>

              <label>
                <span>Project Thumbnail (PNG, JPEG, or WebP Â· Max 1.5 MB)</span>
                <input type="file" id="lvThumbFileInput" accept="image/png,image/jpeg,image/webp" />
              </label>

              <label class="lv-exp-checkbox">
                <input type="checkbox" name="confirmPermission" required />
                <span>I confirm I created this project with LORVYA and have permission to publish it publicly.</span>
              </label>

              <label class="lv-exp-checkbox">
                <input type="checkbox" name="confirmNoSecrets" required />
                <span>I confirm this project contains no private data, internal paths, or exposed API keys/credentials.</span>
              </label>

              <div class="lv-exp-form-actions">
                <button type="button" class="lv-sec-outline-btn" id="lvCancelSubmitFormBtn">Cancel</button>
                <button type="submit" class="lv-sec-primary-btn">Submit for Review</button>
              </div>
            </form>
          `}
        </div>
      </div>
    `;
  }

  function renderProjectDetailModal() {
    const p = state.activeProject;
    if (!p) return "";

    const previewFrame = p.previewUrl
      ? ``
      : p.previewHtml
        ? ``
        : `<div class="lv-exp-no-preview">Live interactive preview is not attached for this project. Review the description and use <strong>BUILD SIMILAR</strong> to create your own version in LORVYA AI.</div>`;

    return `
      <div class="lv-exp-modal-backdrop" id="lvExpModalBackdrop">
        <div class="lv-exp-modal lv-exp-detail-modal" role="dialog" aria-modal="true" aria-labelledby="lvDetailModalTitle">
          <div class="lv-exp-modal-head">
            <div>
              <span class="lv-exp-cat-pill">${escapeHtml(p.category)}</span>
              <h3 id="lvDetailModalTitle">${escapeHtml(p.title)}</h3>
              <p>Created by <strong>${escapeHtml(p.creatorDisplayName)}</strong> Â· Published ${p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : "Pending"}</p>
            </div>
            <button type="button" class="lv-sub-close-btn" id="lvCloseExpModalBtn">&times;</button>
          </div>

          <div class="lv-exp-preview-box">
            ${previewFrame}
          </div>

          <p class="lv-exp-detail-desc">${escapeHtml(p.description)}</p>

          ${Array.isArray(p.tags) && p.tags.length > 0 ? `
            <div class="lv-exp-tags-row">
              ${p.tags.map((t) => `<span class="lv-exp-tag">#${escapeHtml(t)}</span>`).join("")}
            </div>
          ` : ""}

          <div class="lv-exp-detail-footer">
            <div class="lv-exp-stats-row">
              <span>ðŸ‘ ${Number(p.viewCount || 0).toLocaleString()} views</span>
              <button type="button" class="lv-exp-like-chip ${p.likedByMe ? "is-liked" : ""}" data-like-id="${escapeHtml(p.id)}">
                â™¥ ${Number(p.likeCount || 0).toLocaleString()} Likes
              </button>
              <button type="button" class="lv-sec-outline-btn" id="lvOpenReportBtn">Report</button>
            </div>
            <button type="button" class="lv-sec-primary-btn" id="lvBuildSimilarBtn">BUILD SIMILAR</button>
          </div>

          ${state.reportTarget === p.id ? `
            <form id="lvReportProjectForm" class="lv-exp-report-box">
              <input type="text" name="reason" required minlength="5" placeholder="Describe why this project is inappropriate or unsafe..." />
              <button type="submit" class="lv-sec-primary-btn">Submit Report</button>
            </form>
          ` : ""}
        </div>
      </div>
    `;
  }

  function renderExploreSection() {
    const host = document.getElementById("lvIndependentSectionHost");
    if (!host || host.hidden || host.dataset.activeView !== "explore") return;

    const user = getUserIdentity();

    host.innerHTML = `
      <div class="lv-exp-container">
        <div class="lv-sec-header">
          <div>
            <h2>EXPLORE</h2>
            <p>Discover applications and projects created by the LORVYA community.</p>
          </div>
          <div class="lv-exp-header-actions">
            ${user.authenticated ? `
              <button type="button" class="lv-sec-outline-btn ${state.viewMode === "my_submissions" ? "is-active-tab" : ""}" id="lvToggleMySubmissionsBtn">
                ${state.viewMode === "my_submissions" ? "Back to Gallery" : "My Submissions"}
              </button>
            ` : ""}
            ${state.isAdmin ? `
              <button type="button" class="lv-sec-outline-btn ${state.viewMode === "admin" ? "is-active-tab" : ""}" id="lvToggleAdminQueueBtn">
                ${state.viewMode === "admin" ? "Back to Gallery" : "Admin Review"}
              </button>
            ` : ""}
            <button type="button" class="lv-sec-primary-btn" id="lvOpenSubmitProjectBtn">SUBMIT YOUR PROJECT</button>
          </div>
        </div>

        ${state.toast ? `
          <div class="lv-sub-notice" role="status">
            <span>${escapeHtml(state.toast)}</span>
            <button type="button" class="lv-notice-dismiss" id="lvDismissExploreToast">&times;</button>
          </div>
        ` : ""}

        ${state.viewMode === "gallery" ? renderGalleryView() : ""}
        ${state.viewMode === "my_submissions" ? renderMySubmissionsView() : ""}
        ${state.viewMode === "admin" ? renderAdminView() : ""}
      </div>

      ${renderSubmitModal()}${renderProjectDetailModal()}
    `;

    bindExploreEvents(host);
  }

  function bindExploreEvents(host) {
    host.querySelector("#lvDismissExploreToast")?.addEventListener("click", () => {
      state.toast = null;
      renderExploreSection();
    });

    host.querySelector("#lvOpenSubmitProjectBtn")?.addEventListener("click", async () => {
      await syncLocalProjectsToOwnershipRegistry();
      try {
        const metaRes = await fetch("/api/explore/meta", { headers: apiHeaders() });
        if (metaRes.ok) {
          const meta = await metaRes.json();
          if (Array.isArray(meta.eligibleProjects) && meta.eligibleProjects.length > 0) {
            state.eligibleProjects = meta.eligibleProjects;
          }
        }
      } catch (_) {}

      if (!Array.isArray(state.eligibleProjects) || state.eligibleProjects.length === 0) {
        try {
          const lp = JSON.parse(localStorage.getItem("lorvyaProjects") || "[]");
          if (Array.isArray(lp)) {
            state.eligibleProjects = lp.filter((p) => p && p.id && p.name).map((p) => ({
              id: p.id,
              name: p.name,
              description: p.description || ""
            }));
          }
        } catch (_) {}
      }

      state.showSubmitModal = true;
      renderExploreSection();
    });

    host.querySelector("#lvEmptySubmitProjectBtn")?.addEventListener("click", () => {
      state.showSubmitModal = true;
      renderExploreSection();
    });

    host.querySelector("#lvToggleMySubmissionsBtn")?.addEventListener("click", () => {
      state.viewMode = state.viewMode === "my_submissions" ? "gallery" : "my_submissions";
      loadExploreMetaAndData();
    });

    host.querySelector("#lvToggleAdminQueueBtn")?.addEventListener("click", () => {
      state.viewMode = state.viewMode === "admin" ? "gallery" : "admin";
      loadExploreMetaAndData();
    });

    host.querySelector("#lvRetryExploreBtn")?.addEventListener("click", () => loadExploreMetaAndData());

    const searchInput = host.querySelector("#lvExploreSearchInput");
    if (searchInput) {
      let timer = null;
      searchInput.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          state.search = searchInput.value;
          state.page = 1;
          loadExploreMetaAndData();
        }, 250);
      });
    }

    host.querySelector("#lvExploreSortSelect")?.addEventListener("change", (e) => {
      state.sort = e.target.value;
      state.page = 1;
      loadExploreMetaAndData();
    });

    host.querySelectorAll("[data-exp-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.expCat;
        state.page = 1;
        loadExploreMetaAndData();
      });
    });

    host.querySelector("#lvExpPrevPage")?.addEventListener("click", () => {
      if (state.page > 1) {
        state.page -= 1;
        loadExploreMetaAndData();
      }
    });

    host.querySelector("#lvExpNextPage")?.addEventListener("click", () => {
      if (state.page < state.pagination.totalPages) {
        state.page += 1;
        loadExploreMetaAndData();
      }
    });

    // Open details & isolated sandboxed preview
    host.querySelectorAll("[data-open-detail-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.openDetailId;
        try {
          const res = await fetch(`/api/explore/projects/${encodeURIComponent(id)}`, { headers: apiHeaders() });
          const data = await res.json();
          if (data.ok && data.project) {
            state.activeProject = data.project;
            state.reportTarget = null;
            renderExploreSection();
          }
        } catch (_) {}
      });
    });

    // Like / Unlike toggle
    host.querySelectorAll("[data-like-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.likeId;
        const res = await fetch(`/api/explore/projects/${encodeURIComponent(id)}/like`, {
          method: "POST",
          headers: apiHeaders()
        });
        const data = await res.json();
        if (!data.ok) {
          state.toast = data.error || "Sign in to like projects.";
          renderExploreSection();
          return;
        }
        if (state.activeProject && state.activeProject.id === id) {
          state.activeProject.likedByMe = data.liked;
          state.activeProject.likeCount = data.likeCount;
        }
        await loadExploreMetaAndData();
      });
    });

    // Close modals
    host.querySelector("#lvCloseExpModalBtn")?.addEventListener("click", () => {
      state.showSubmitModal = false;
      state.activeProject = null;
      renderExploreSection();
    });
    host.querySelector("#lvCancelSubmitFormBtn")?.addEventListener("click", () => {
      state.showSubmitModal = false;
      renderExploreSection();
    });
    host.querySelector("#lvExpModalBackdrop")?.addEventListener("click", (e) => {
      if (e.target.id === "lvExpModalBackdrop") {
        state.showSubmitModal = false;
        state.activeProject = null;
        renderExploreSection();
      }
    });

    // Handle project submission form
    const submitForm = host.querySelector("#lvCommunitySubmitForm");
    if (submitForm) {
      submitForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(submitForm);
        const fileInput = submitForm.querySelector("#lvThumbFileInput");
        let thumbnailDataUrl = "";

        if (fileInput && fileInput.files && fileInput.files[0]) {
          const file = fileInput.files[0];
          if (!CFG.ALLOWED_IMAGE_MIME.includes(file.type)) {
            state.toast = "Only PNG, JPEG, and WebP thumbnails are supported.";
            renderExploreSection();
            return;
          }
          if (file.size > CFG.MAX_THUMBNAIL_BYTES) {
            state.toast = "Thumbnail must be 1.5 MB or smaller.";
            renderExploreSection();
            return;
          }
          thumbnailDataUrl = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || ""));
            reader.readAsDataURL(file);
          });
        }

        const res = await fetch("/api/explore/submissions", {
          method: "POST",
          headers: apiHeaders(),
          body: JSON.stringify({
            projectId: fd.get("projectId"),
            title: fd.get("title"),
            category: fd.get("category"),
            description: fd.get("description"),
            tags: fd.get("tags"),
            thumbnailDataUrl,
            confirmPermission: fd.get("confirmPermission") === "on",
            confirmNoSecrets: fd.get("confirmNoSecrets") === "on"
          })
        });
        const data = await res.json();
        state.showSubmitModal = false;
        state.toast = data.ok ? data.message : (data.error || "Submission failed.");
        if (data.ok) state.viewMode = "my_submissions";
        await loadExploreMetaAndData();
      });
    }

    // My Submissions: Resubmit & Withdraw
    host.querySelectorAll("[data-resubmit-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await fetch(`/api/explore/my-submissions/${encodeURIComponent(btn.dataset.resubmitId)}`, {
          method: "PATCH",
          headers: apiHeaders(),
          body: JSON.stringify({ action: "resubmit" })
        });
        const data = await res.json();
        state.toast = data.message || data.error;
        await loadExploreMetaAndData();
      });
    });

    host.querySelectorAll("[data-withdraw-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await fetch(`/api/explore/my-submissions/${encodeURIComponent(btn.dataset.withdrawId)}`, {
          method: "PATCH",
          headers: apiHeaders(),
          body: JSON.stringify({ action: "withdraw" })
        });
        const data = await res.json();
        state.toast = data.message || data.error;
        await loadExploreMetaAndData();
      });
    });

    // Admin Moderation Actions
    host.querySelectorAll("[data-admin-action]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const subId = btn.dataset.subId;
        const decision = btn.dataset.adminAction;
        const reasonInput = host.querySelector(`#adminReason_${subId}`);
        const reason = reasonInput ? reasonInput.value : "";

        const res = await fetch(`/api/explore/admin/submissions/${encodeURIComponent(subId)}/review`, {
          method: "POST",
          headers: apiHeaders(),
          body: JSON.stringify({
            decision,
            reason,
            featured: btn.dataset.featured === "true"
          })
        });
        const data = await res.json();
        state.toast = data.ok ? `Submission updated (${decision}).` : (data.error || "Review action failed.");
        await loadExploreMetaAndData();
      });
    });

    // Report project
    host.querySelector("#lvOpenReportBtn")?.addEventListener("click", () => {
      state.reportTarget = state.activeProject?.id || null;
      renderExploreSection();
    });

    host.querySelector("#lvReportProjectForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch(`/api/explore/projects/${encodeURIComponent(state.activeProject.id)}/report`, {
        method: "POST",
        headers: apiHeaders(),
        body: JSON.stringify({ reason: fd.get("reason") })
      });
      const data = await res.json();
      state.reportTarget = null;
      state.toast = data.ok ? data.message : (data.error || "Could not submit report.");
      renderExploreSection();
    });

    // BUILD SIMILAR: passes an editable brief to the composer WITHOUT copying private code or spending credits
    host.querySelector("#lvBuildSimilarBtn")?.addEventListener("click", () => {
      const p = state.activeProject;
      if (!p) return;
      state.activeProject = null;

      const homeNav = document.querySelector('[data-lv-section="home"]');
      if (homeNav) homeNav.click();

      setTimeout(() => {
        const input = document.getElementById("taskInput");
        if (input) {
          input.value = `Build an independent ${p.category} project inspired by "${p.title}": ${p.description}. Customize the architecture and features for my own workspace.`;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.focus();
        }
      }, 40);
    });
  }

  // Trigger Explore gallery loading whenever Explore becomes the active view
  const watchExploreActivation = () => {
    const host = document.getElementById("lvIndependentSectionHost");
    if (!host) {
      setTimeout(watchExploreActivation, 100);
      return;
    }
    const obs = new MutationObserver(() => {
      if (!host.hidden && host.dataset.activeView === "explore") {
        loadExploreMetaAndData();
      }
    });
    obs.observe(host, { attributes: true, attributeFilter: ["hidden", "data-active-view"] });
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", watchExploreActivation) : watchExploreActivation();
})();
/* === END LORVYA_COMMUNITY_EXPLORE_GALLERY === */
/* === LORVYA_EXPLORE_AND_CHAT_VISIBILITY_FIX === */
(() => {
  if (window.__lvExploreAndChatVisibilityFix) return;
  window.__lvExploreAndChatVisibilityFix = true;

  const SUBPAGES = new Set(["projects", "tools", "templates", "explore"]);

  function enforceSubpageIsolation(section) {
    const sec = (section || document.body.dataset.lvActiveSection || "home").toLowerCase();
    document.body.dataset.lvActiveSection = sec;
    const isSubpage = SUBPAGES.has(sec);
    const host = document.getElementById("lvIndependentSectionHost");

    if (host && host.parentElement) {
      Array.from(host.parentElement.children).forEach((el) => {
        if (el === host) return;
        if (el.tagName === "HEADER" || el.classList.contains("top-bar") || el.classList.contains("main-header")) return;
        if (isSubpage) {
          el.classList.add("lv-hidden-on-subpage");
        } else {
          el.classList.remove("lv-hidden-on-subpage");
        }
      });
    }

    // Also hide any floating/bottom composer wrapper outside host.parentElement
    const input = document.getElementById("taskInput");
    if (input) {
      let comp = input.parentElement;
      while (comp && comp !== document.body && (!host || !comp.contains(host))) {
        if (comp.parentElement === host?.parentElement || comp.classList.contains("composer-shell") || comp.classList.contains("composer-wrap")) {
          comp.classList.toggle("lv-hidden-on-subpage", isSubpage);
        }
        comp = comp.parentElement;
      }
    }

    if (sec === "explore" && typeof window.lorvyaMountExploreGallery === "function") {
      window.lorvyaMountExploreGallery();
    }
  }

  document.addEventListener("click", (e) => {
    const sidebar = document.querySelector(".sidebar, aside");
    if (!sidebar || !sidebar.contains(e.target)) return;
    if (e.target.closest(".sidebar-footer, .sidebar-user, .user-profile")) return;

    const btn = e.target.closest("button, a, [role='button'], .sidebar-nav-item");
    if (!btn) return;
    const label = (btn.dataset.lvSection || btn.textContent || "").trim().toLowerCase();

    if (SUBPAGES.has(label)) {
      setTimeout(() => enforceSubpageIsolation(label), 0);
      setTimeout(() => enforceSubpageIsolation(label), 40);
    } else if (label === "home" || label === "chats" || label.includes("new task") || btn.closest(".recent-chats, #recentChats")) {
      setTimeout(() => enforceSubpageIsolation("home"), 0);
    }
  }, true);

  document.addEventListener("click", (e) => {
    if (e.target.closest("#newTaskButton, .new-task-btn, .recent-chat-item, #recentChats button, #recentChats a")) {
      setTimeout(() => enforceSubpageIsolation("home"), 0);
    }
  }, true);
})();
/* === END LORVYA_EXPLORE_AND_CHAT_VISIBILITY_FIX === */
/* === LORVYA_REFRESH_ELIGIBLE_ON_MODAL_OPEN === */
document.addEventListener("click", async (e) => {
  const trigger = e.target.closest("#lvOpenSubmitProjectBtn, #lvEmptySubmitProjectBtn");
  if (!trigger) return;

  const user = typeof window.lorvyaResolveSessionUser === "function" ? window.lorvyaResolveSessionUser() : null;
  const userId = user && user.userId ? user.userId : "";
  if (!userId) return;

  try {
    // Sync Projects & Sidebar Recent Chats to backend ownership registry
    const toSync = [];
    try {
      const lp = JSON.parse(localStorage.getItem("lorvyaProjects") || "[]");
      if (Array.isArray(lp)) lp.forEach((p) => { if (p && p.id && p.name) toSync.push(p); });
    } catch (_) {}

    document.querySelectorAll(".recent-chats button, .recent-chats a, #recentChats button, #recentChats a").forEach((el, idx) => {
      const name = (el.textContent || "").trim();
      if (name && name.length >= 2) {
        toSync.push({
          id: "recent_chat_" + idx + "_" + name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 32),
          name: name.slice(0, 80),
          description: "Created in LORVYA Chat / Task"
        });
      }
    });

    for (const item of toSync) {
      await fetch("/api/explore/register-project", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-lorvya-user": userId },
        body: JSON.stringify(item)
      });
    }

    // Re-fetch /api/explore/meta and repopulate the dropdown live if modal is open
    const metaRes = await fetch("/api/explore/meta", {
      headers: { "Content-Type": "application/json", "x-lorvya-user": userId }
    });
    if (metaRes.ok) {
      const meta = await metaRes.json();
      const projects = Array.isArray(meta.eligibleProjects) ? meta.eligibleProjects : [];
      const modal = document.querySelector(".lv-exp-modal");
      if (modal && projects.length > 0 && modal.textContent.includes("No eligible LORVYA projects found")) {
        // Trigger a clean reload of Explore with the modal open
        if (typeof window.lorvyaMountExploreGallery === "function") {
          await window.lorvyaMountExploreGallery();
          document.getElementById("lvOpenSubmitProjectBtn")?.click();
        }
      }
    }
  } catch (_) {}
}, false);
/* === END LORVYA_REFRESH_ELIGIBLE_ON_MODAL_OPEN === */


/* === LORVYA_DOWNLOAD_ZIP_UI === */
(() => {
  if (window.__lvDownloadZipUi) return;
  window.__lvDownloadZipUi = true;

  function triggerZipDownload(projectId, filename) {
    if (!projectId) return;
    const url = `/api/explore/download/${encodeURIComponent(projectId)}`;
    const a = document.createElement("a");
    a.href = url;
    a.download = (filename || projectId) + ".zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const ZIP_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:5px;"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

  const injectButtons = () => {
    // 1. Place ONE Download ZIP button per assistant message containing a generated-apps path
    const seenContainers = new Set();
    document.querySelectorAll("p, code, span, div").forEach((node) => {
      if (node.closest(".sidebar, aside, header, nav")) return;
      // Only match leaf text nodes that directly contain the generated-apps path
      const directText = Array.from(node.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent || "")
        .join("");
      const match = directText.match(/workspaces[\\/]([a-zA-Z0-9-]+)[\\/]generated-apps[\\/](app-[a-zA-Z0-9T.-]+)/);
      if (!match) return;

      // Walk up to the specific assistant message container (contains "Web app created" or message action toolbar, never the whole chat stream)
      let msgBox = node.parentElement;
      while (msgBox && msgBox !== document.body) {
        if (msgBox.id === "chatMessages" || msgBox.classList.contains("chat-messages") || msgBox.classList.contains("messages")) {
          msgBox = null;
          break;
        }
        const t = msgBox.textContent || "";
        if (t.includes("Open index.html") || msgBox.querySelector(".message-actions, .msg-actions")) {
          break;
        }
        msgBox = msgBox.parentElement;
      }
      if (!msgBox) msgBox = node.parentElement;
      if (!msgBox || seenContainers.has(msgBox) || msgBox.querySelector("[data-lv-zip-bar='1']")) return;
      seenContainers.add(msgBox);

      const wsId = match[1];
      const appFolder = match[2];
      const safeProjectId = `ws_${wsId}_${appFolder}`.replace(/[^a-zA-Z0-9_-]/g, "_");

      const bar = document.createElement("div");
      bar.dataset.lvZipBar = "1";
      bar.style.cssText = "margin-top:12px;margin-bottom:4px;display:inline-flex;gap:8px;align-items:center;";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lv-sec-outline-btn";
      btn.style.cssText = "display:inline-flex;align-items:center;padding:6px 13px;border-radius:10px;border:1px solid rgba(16,163,127,0.45);background:rgba(16,163,127,0.12);color:#10A37F;font-size:12.5px;font-weight:600;cursor:pointer;";
      btn.innerHTML = `${ZIP_ICON_SVG}Download ZIP`;
      btn.title = `Download ${appFolder}.zip`;
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        triggerZipDownload(safeProjectId, appFolder);
      });

      bar.appendChild(btn);
      const toolbar = msgBox.querySelector(".message-actions, .msg-actions");
      if (toolbar) {
        toolbar.parentElement.insertBefore(bar, toolbar);
      } else {
        msgBox.appendChild(bar);
      }
    });

    // 2. Explore gallery cards
    document.querySelectorAll(".lv-exp-card").forEach((card) => {
      const actions = card.querySelector(".lv-exp-card-actions");
      if (!actions || actions.querySelector(".lv-zip-btn")) return;
      const detailBtn = actions.querySelector("[data-open-detail-id]");
      const title = (card.querySelector(".lv-exp-card-title")?.textContent || "lorvya-app").trim();
      const subId = detailBtn?.dataset.openDetailId;
      if (!subId) return;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lv-sec-outline-btn lv-zip-btn";
      btn.innerHTML = `${ZIP_ICON_SVG}ZIP`;
      btn.title = "Download project as ZIP";
      btn.addEventListener("click", async () => {
        try {
          const res = await fetch(`/api/explore/projects/${encodeURIComponent(subId)}`);
          const data = await res.json();
          const pid = data?.project?.projectId || subId;
          triggerZipDownload(pid, title.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
        } catch (_) {}
      });
      actions.appendChild(btn);
    });

    // 3. Explore project details modal
    const detailFooter = document.querySelector(".lv-exp-detail-footer");
    if (detailFooter && !detailFooter.querySelector(".lv-zip-detail-btn")) {
      const likeBtn = detailFooter.querySelector("[data-like-id]");
      const subId = likeBtn?.dataset.likeId;
      const title = (document.getElementById("lvDetailModalTitle")?.textContent || "lorvya-app").trim();
      if (subId) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lv-sec-outline-btn lv-zip-detail-btn";
        btn.innerHTML = `${ZIP_ICON_SVG}Download ZIP`;
        btn.addEventListener("click", async () => {
          try {
            const res = await fetch(`/api/explore/projects/${encodeURIComponent(subId)}`);
            const data = await res.json();
            const pid = data?.project?.projectId || subId;
            triggerZipDownload(pid, title.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
          } catch (_) {}
        });
        detailFooter.insertBefore(btn, detailFooter.lastElementChild);
      }
    }
  };

  const boot = () => {
    injectButtons();
    const obs = new MutationObserver(() => injectButtons());
    obs.observe(document.body, { childList: true, subtree: true });
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_DOWNLOAD_ZIP_UI === */

/* === LORVYA_LAUNCH_LIVE_TOOL_UI === */
(() => {
  if (window.__lvLaunchLiveToolUi) return;
  window.__lvLaunchLiveToolUi = true;

  const injectLaunchButtons = () => {
    // 1. Add "Launch Tool" button on Explore gallery cards
    document.querySelectorAll(".lv-exp-card").forEach((card) => {
      const actions = card.querySelector(".lv-exp-card-actions");
      if (!actions || actions.querySelector(".lv-launch-tool-btn")) return;
      const detailBtn = actions.querySelector("[data-open-detail-id]");
      const subId = detailBtn?.dataset.openDetailId;
      if (!subId) return;

      const btn = document.createElement("a");
      btn.href = `/api/explore/live/${encodeURIComponent(subId)}`;
      btn.target = "_blank";
      btn.rel = "noopener noreferrer";
      btn.className = "lv-sec-primary-btn lv-launch-tool-btn";
      btn.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;justify-content:center;";
      btn.textContent = "Launch Tool";
      actions.insertBefore(btn, actions.firstChild);
    });

    // 2. Add "Open Fullscreen Tool" button in Project Details modal
    const detailFooter = document.querySelector(".lv-exp-detail-footer");
    if (detailFooter && !detailFooter.querySelector(".lv-launch-detail-btn")) {
      const likeBtn = detailFooter.querySelector("[data-like-id]");
      const subId = likeBtn?.dataset.likeId;
      if (subId) {
        const btn = document.createElement("a");
        btn.href = `/api/explore/live/${encodeURIComponent(subId)}`;
        btn.target = "_blank";
        btn.rel = "noopener noreferrer";
        btn.className = "lv-sec-primary-btn lv-launch-detail-btn";
        btn.style.cssText = "text-decoration:none;display:inline-flex;align-items:center;";
        btn.textContent = "Open Fullscreen Tool";
        detailFooter.insertBefore(btn, detailFooter.firstChild);
      }
    }
  };

  const boot = () => {
    injectLaunchButtons();
    const obs = new MutationObserver(() => injectLaunchButtons());
    obs.observe(document.body, { childList: true, subtree: true });
  };

  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_LAUNCH_LIVE_TOOL_UI === */



/* === LORVYA_ADMIN_ONECLICK_FIX === */
(() => {
  if (window.__lvAdminOneClickFix) return;
  window.__lvAdminOneClickFix = true;

  document.addEventListener("click", async (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    const label = (btn.textContent || "").trim().toLowerCase();
    if (!["reject", "remove", "request changes"].includes(label)) return;

    // Locate the enclosing admin review card
    let card = btn.parentElement;
    while (card && card !== document.body) {
      if (card.querySelector("input[placeholder*='Review notes']") && card.textContent.includes("Creator:")) {
        break;
      }
      card = card.parentElement;
    }
    if (!card || card === document.body) return;

    const input = card.querySelector("input[placeholder*='Review notes'], input[type='text'], textarea");
    if (input && input.value.trim().length < 5) {
      input.value =
        label === "remove"
          ? "Removed from Explore by administrator."
          : label === "reject"
          ? "Rejected by administrator."
          : "Changes requested by administrator.";
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }

    // Permanent Remove: delete from data/community-explore.json and remove from both Admin Review & Explore
    if (label === "remove") {
      e.preventDefault();
      e.stopImmediatePropagation();

      const subId =
        btn.dataset.submissionId ||
        btn.dataset.id ||
        btn.dataset.reviewId ||
        card.dataset.submissionId ||
        card.dataset.id ||
        card.querySelector("[data-submission-id]")?.dataset?.submissionId ||
        card.querySelector("[data-id]")?.dataset?.id ||
        "";

      // Extract project title from the first heading or top text element in the card
      const titleEl = card.querySelector("h1, h2, h3, h4, strong, [class*='title']");
      const titleText = (titleEl ? titleEl.textContent : "").trim();

      btn.disabled = true;
      btn.textContent = "Removing...";

      try {
        const userEmail =
          localStorage.getItem("lorvya_user_email") ||
          localStorage.getItem("userEmail") ||
          "bhanukeerthana630@gmail.com";

        const res = await fetch("/api/explore/admin/hard-remove", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-lorvya-user": userEmail
          },
          body: JSON.stringify({ id: subId, title: titleText })
        });
        const data = await res.json();

        if (data && data.ok) {
          // 1. Remove card from Admin Review immediately
          card.remove();

          // 2. Remove matching card from public Explore gallery DOM immediately
          if (titleText) {
            document.querySelectorAll(".lv-exp-card").forEach((expCard) => {
              const expTitle = (expCard.querySelector(".lv-exp-card-title")?.textContent || "").trim();
              if (expTitle.toLowerCase() === titleText.toLowerCase()) {
                expCard.remove();
              }
            });
          }
        } else {
          btn.disabled = false;
          btn.textContent = "Remove";
        }
      } catch (_) {
        btn.disabled = false;
        btn.textContent = "Remove";
      }
    }
  }, true);
})();
/* === END LORVYA_ADMIN_ONECLICK_FIX === */

/* === LORVYA_LIVE_ACTION_STATUS === */
(() => {
  if (window.__lvLiveActionStatus) return;
  window.__lvLiveActionStatus = true;

  const style = document.createElement("style");
  style.textContent = `
    @keyframes lvStatusDot { 0%,80%,100% { opacity: 0.25; transform: scale(0.85); } 40% { opacity: 1; transform: scale(1.1); } }
    .lv-action-status { display:inline-flex; align-items:center; gap:10px; color:#d1d5db; font-size:14px; font-weight:500; padding:8px 2px; }
    .lv-action-dots { display:inline-flex; gap:3px; align-items:center; }
    .lv-action-dots span { width:4px; height:4px; border-radius:50%; background:#d1d5db; animation: lvStatusDot 1.2s infinite ease-in-out; }
    .lv-action-dots span:nth-child(2) { animation-delay: 0.2s; }
    .lv-action-dots span:nth-child(3) { animation-delay: 0.4s; }
  `;
  document.head.appendChild(style);

  let currentPrompt = "";
  let stageIdx = 0;
  let stageTimer = null;

  function getStagesForPrompt(prompt) {
    const p = (prompt || "").toLowerCase();
    if (/(build|create|make|generate|app|website|page|dashboard|tool|game|calculator)/.test(p)) {
      return [
        "Analyzing your requirements",
        "Designing layout & interactive architecture",
        "Assembling production application code",
        "Verifying output & bundling preview"
      ];
    }
    if (/(fix|debug|error|bug|issue|not working)/.test(p)) {
      return [
        "Inspecting the issue & context",
        "Tracing root cause",
        "Preparing verified fix"
      ];
    }
    return [
      "Understanding your request",
      "Structuring the response",
      "Finalizing details"
    ];
  }

  function startStages(promptText) {
    currentPrompt = promptText || "";
    stageIdx = 0;
    clearInterval(stageTimer);
    const stages = getStagesForPrompt(currentPrompt);
    stageTimer = setInterval(() => {
      stageIdx = Math.min(stageIdx + 1, stages.length - 1);
      document.querySelectorAll(".lv-action-status-text").forEach((el) => {
        el.textContent = stages[stageIdx];
      });
    }, 2000);
  }

  // Capture prompt on Enter or Send button click
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && e.target && /textarea|input/i.test(e.target.tagName)) {
      startStages(e.target.value);
    }
  }, true);

  document.addEventListener("click", (e) => {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;
    const txt = (btn.textContent || btn.getAttribute("aria-label") || "").toLowerCase();
    if (txt.includes("send") || btn.type === "submit") {
      const input = document.querySelector("textarea, input[type='text']");
      if (input && input.value.trim()) startStages(input.value);
    }
  }, true);

  // Hide live status indicator if an error message is rendered
     function clearStatusOnError() {
       const chatRoot = document.querySelector("#chatMessages, .chat-messages, .messages, main") || document.body;
       if (/Error:\s*The agent could not complete/i.test(chatRoot.textContent || "")) {
         clearInterval(stageTimer);
         chatRoot.querySelectorAll(".lv-action-status").forEach((el) => el.remove());
       }
     }
     // Replace any numeric timer / "Thinking... 2.4s" node in the chat area with the live action status
  function replaceTimers() {
    const chatRoot = document.querySelector("#chatMessages, .chat-messages, .messages, main") || document.body;
    const stages = getStagesForPrompt(currentPrompt);
    const label = stages[Math.min(stageIdx, stages.length - 1)];

    chatRoot.querySelectorAll("span, div, p").forEach((el) => {
      if (el.closest(".lv-action-status, .lv-canvas-card, pre, code")) return;
      if (el.children.length > 1) return;

      const text = (el.textContent || "").trim();
      const isTimerText =
        /^(thinking|working|generating|loading|processing)?\s*\.{0,3}\s*\(?\d+(\.\d+)?\s*(s|sec|secs|ms)\)?$/i.test(text) ||
        /^\d{1,2}:\d{2}$/.test(text);

      if (isTimerText) {
        el.innerHTML = `<span class="lv-action-status"><span class="lv-action-dots"><span></span><span></span><span></span></span><span class="lv-action-status-text">${label}</span></span>`;
      }
    });
  }

  const boot = () => {
    const obs = new MutationObserver(() => { replaceTimers(); clearStatusOnError(); });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_LIVE_ACTION_STATUS === */

/* === LORVYA_CANVAS_BUILDER_UI === */
(() => {
  if (window.__lvCanvasBuilderUi) return;
  window.__lvCanvasBuilderUi = true;

  const style = document.createElement("style");
  style.textContent = `
    .lv-canvas-intro { color:#e5e7eb; font-size:14.5px; line-height:1.6; margin:0 0 14px 0; }
    .lv-canvas-card {
      margin: 14px 0 18px 0;
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 14px;
      background: #141619;
      overflow: hidden;
      box-shadow: 0 14px 36px rgba(0,0,0,0.55);
      width: 100%;
      max-width: 100%;
    }
    .lv-canvas-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 12px;
      background: #1b1e23;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }
    .lv-canvas-title {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #e5e7eb;
      font-size: 12.5px;
      font-weight: 600;
      min-width: 0;
      flex: 1;
    }
    .lv-canvas-title span:last-child { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lv-canvas-tabs {
      display: inline-flex;
      background: #0f1114;
      border: 1px solid rgba(255,255,255,0.1);
      border-radius: 999px;
      padding: 2px;
      gap: 2px;
      flex-shrink: 0;
    }
    .lv-canvas-tab {
      border: none;
      background: transparent;
      color: #9ca3af;
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 999px;
      cursor: pointer;
    }
    .lv-canvas-tab.active { background: #2c313a; color: #ffffff; }
    .lv-canvas-actions { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .lv-canvas-btn {
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.04);
      color: #d1d5db;
      font-size: 11.5px;
      font-weight: 500;
      padding: 4px 9px;
      border-radius: 8px;
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .lv-canvas-btn:hover { background: rgba(16,163,127,0.16); border-color: rgba(16,163,127,0.45); color: #10A37F; }
    .lv-canvas-body { position: relative; height: 520px; background: #0b0d10; }
    .lv-canvas-iframe { width: 100%; height: 100%; border: none; background: #0b0d10; display: block; }
    .lv-canvas-code {
      width: 100%; height: 100%; margin: 0; padding: 16px; overflow: auto;
      color: #e5e7eb; font-family: Consolas, monospace; font-size: 12.5px;
      line-height: 1.5; white-space: pre-wrap; display: none; box-sizing: border-box;
    }
    .lv-canvas-summary { color:#d1d5db; font-size:14px; line-height:1.6; margin: 12px 0 0 0; }
    .lv-canvas-summary ul { margin: 8px 0 0 0; padding-left: 20px; }
    .lv-canvas-summary li { margin-bottom: 6px; }
  `;
  document.head.appendChild(style);

  async function renderCanvasCards() {
    const allNodes = document.querySelectorAll("p, div, span, code");
    for (const node of allNodes) {
      if (node.closest(".sidebar, aside, header, nav, .lv-canvas-card, .lv-canvas-wrap")) continue;
      const text = node.textContent || "";
      const match = text.match(/workspaces[\\/]([a-zA-Z0-9-]+)[\\/]generated-apps[\\/](app-[a-zA-Z0-9T.-]+)/);
      if (!match) continue;

      // Find the smallest message container that holds both "Web app created successfully" and "Location:"
      let msgBox = node;
      while (msgBox && msgBox.parentElement && msgBox.parentElement !== document.body) {
        const t = msgBox.textContent || "";
        if (t.includes("Web app created successfully") || t.includes("Open index.html")) {
          break;
        }
        msgBox = msgBox.parentElement;
      }
      if (!msgBox || msgBox.dataset.lvCanvasMounted === "1") continue;
      msgBox.dataset.lvCanvasMounted = "1";

      const wsId = match[1];
      const appFolder = match[2];
      const safeProjectId = `ws_${wsId}_${appFolder}`.replace(/[^a-zA-Z0-9_-]/g, "_");
      const filesMatch = (msgBox.textContent || "").match(/Files:\s*([^\r\n]+)/i);
      const filesList = filesMatch ? filesMatch[1].trim() : "index.html, style.css, script.js";

      try {
        const res = await fetch(`/api/workspace-app/${encodeURIComponent(wsId)}/${encodeURIComponent(appFolder)}`);
        const data = await res.json();
        if (!data || !data.ok || !data.html) {
          msgBox.dataset.lvCanvasMounted = "0";
          continue;
        }

        // Hide the raw "Web app created successfully / Location / Files / Open index.html / Download ZIP" nodes
        Array.from(msgBox.children).forEach((child) => {
          const ct = child.textContent || "";
          if (
            ct.includes("Web app created successfully") ||
            ct.includes("Location:") ||
            ct.includes("Files:") ||
            ct.includes("Open index.html") ||
            ct.trim() === "Download ZIP"
          ) {
            child.style.display = "none";
          }
        });

        const wrap = document.createElement("div");
        wrap.className = "lv-canvas-wrap";
        wrap.innerHTML = `
          <p class="lv-canvas-intro">I have built <strong></strong> as a live interactive web application. You can test it directly below, switch to <strong>Code</strong> to inspect the source, or export the full project.</p>
          <div class="lv-canvas-card">
            <div class="lv-canvas-head">
              <div class="lv-canvas-title"><span>&#10024;</span><span></span></div>
              <div class="lv-canvas-tabs">
                <button type="button" class="lv-canvas-tab" data-tab="code">Code</button>
                <button type="button" class="lv-canvas-tab active" data-tab="preview">Preview</button>
              </div>
              <div class="lv-canvas-actions">
                <a class="lv-canvas-btn" href="/api/explore/download/${encodeURIComponent(safeProjectId)}" download="${appFolder}.zip">Export</a>
                <button type="button" class="lv-canvas-btn" data-action="fullscreen" title="Open Fullscreen">&#8599;</button>
              </div>
            </div>
            <div class="lv-canvas-body">
              
              <pre class="lv-canvas-code"></pre>
            </div>
          </div>
          <div class="lv-canvas-summary">
            <strong>What's included:</strong>
            <ul>
              <li><strong>Interactive Live Preview:</strong> Bundled and ready to run directly inside LORVYA or fullscreen.</li>
              <li><strong>Generated Project Files:</strong> <code></code></li>
              <li><strong>Exportable Source:</strong> Use <strong>Export</strong> above to download the complete ZIP package.</li>
            </ul>
          </div>
        `;

        const appTitle = data.title || appFolder;
        wrap.querySelector(".lv-canvas-intro strong").textContent = appTitle;
        wrap.querySelector(".lv-canvas-title span:last-child").textContent = appTitle;
        wrap.querySelector(".lv-canvas-summary code").textContent = filesList;

        const iframe = wrap.querySelector(".lv-canvas-iframe");
        const codePre = wrap.querySelector(".lv-canvas-code");
        iframe.srcdoc = data.html;
        codePre.textContent = data.html;

        wrap.querySelectorAll(".lv-canvas-tab").forEach((tabBtn) => {
          tabBtn.addEventListener("click", () => {
            wrap.querySelectorAll(".lv-canvas-tab").forEach((b) => b.classList.remove("active"));
            tabBtn.classList.add("active");
            const isCode = tabBtn.dataset.tab === "code";
            iframe.style.display = isCode ? "none" : "block";
            codePre.style.display = isCode ? "block" : "none";
          });
        });

        wrap.querySelector("[data-action='fullscreen']").addEventListener("click", () => {
          const blob = new Blob([data.html], { type: "text/html" });
          window.open(URL.createObjectURL(blob), "_blank", "noopener");
        });

        msgBox.prepend(wrap);
      } catch (_) {
        msgBox.dataset.lvCanvasMounted = "0";
      }
    }
  }

  const boot = () => {
    renderCanvasCards();
    const obs = new MutationObserver(() => renderCanvasCards());
    obs.observe(document.body, { childList: true, subtree: true });
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
/* === END LORVYA_CANVAS_BUILDER_UI === */

/* LORVYA_REPAIR_LAYOUT_JS_START */
(function repairLorvyaPreviewCard() {
  if (window.__lvRepairPreviewCard) return;
  window.__lvRepairPreviewCard = true;
  const enhanceWrap = (wrap) => {
    wrap.classList.add("lv-gemini-card");
    wrap.style.setProperty("width", "100%", "important");
    wrap.style.setProperty("max-width", "100%", "important");
    wrap.style.setProperty("min-width", "0", "important");
    wrap.style.setProperty("box-sizing", "border-box", "important");
  };
  const scan = () => {
    document.querySelectorAll(".lv-canvas-wrap").forEach(enhanceWrap);
  };
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
/* LORVYA_REPAIR_LAYOUT_JS_END */
