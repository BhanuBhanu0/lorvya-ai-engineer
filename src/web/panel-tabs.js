"use strict";

(() => {
    const panel = document.getElementById("lorvyaToolsPanel");
    const tabList = document.getElementById("lorvyaPanelTabs");
    if (!panel || !tabList) return;

    const tabs = Array.from(tabList.querySelectorAll("[data-lorvya-panel-tab]"));
    if (!tabs.length) return;

    let content = document.getElementById("lorvyaPanelTabContent");
    if (!content) {
        content = document.createElement("section");
        content.id = "lorvyaPanelTabContent";
        content.className = "lorvya-panel-tab-content";
        content.setAttribute("aria-live", "polite");
        content.hidden = true;
        tabList.insertAdjacentElement("afterend", content);
    }

    const toolsHeading = panel.querySelector(".lorvya-tools-heading");
    const toolsDescription = panel.querySelector(".lorvya-tools-description");
    const toolsGrid = panel.querySelector(".lorvya-tools-grid");
    const projectCard = panel.querySelector(".lorvya-current-project");

    // Keep the current project card visible in every workspace view.
    // Quick Tools content is hidden when a workspace tab is selected.
    const originalSections = [
        toolsHeading,
        toolsDescription,
        toolsGrid
    ].filter(Boolean);

    /* STEP 45 - LIVE CODE TAB */
    function renderCodeView() {
        content.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Code";
        content.appendChild(heading);

        const chatArea = document.getElementById("chat");
        const blocks = chatArea
            ? Array.from(chatArea.querySelectorAll(".agent-message .lorvya-code-block"))
            : [];

        if (!blocks.length) {
            const card = document.createElement("section");
            card.className = "lorvya-panel-code-card lorvya-home-code-preview";

            const toolbar = document.createElement("div");
            toolbar.className = "lorvya-panel-code-toolbar";

            const filename = document.createElement("span");
            filename.textContent = "index.html";

            const hint = document.createElement("span");
            hint.textContent = "HTML";

            toolbar.append(filename, hint);

            const pre = document.createElement("pre");
            const code = document.createElement("code");

            const sample = [
                "<!DOCTYPE html>",
                '<html lang="en">',
                "<head>",
                '  <meta charset="UTF-8" />',
                '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
                "  <title>My Portfolio</title>",
                '  <link rel="stylesheet" href="style.css" />',
                "</head>",
                "<body>",
                '  <header class="nav">',
                "    <h1>My Portfolio</h1>",
                "  </header>",
                "</body>",
                "</html>"
            ].join("\n");

            code.textContent = sample;
            pre.appendChild(code);
            card.append(toolbar, pre);

            const note = document.createElement("p");
            note.className = "lorvya-code-preview-note";
            note.textContent = "Your generated code will appear here.";

            content.append(card, note);
            return;
        }

        blocks.forEach((sourceBlock, index) => {
            const codeElement = sourceBlock.querySelector("pre code");
            if (!codeElement) return;

            const card = document.createElement("section");
            card.className = "lorvya-panel-code-card";

            const toolbar = document.createElement("div");
            toolbar.className = "lorvya-panel-code-toolbar";

            const language = document.createElement("span");
            language.textContent =
                sourceBlock.querySelector(".lorvya-code-language")?.textContent?.trim()
                || "code";

            const copyButton = document.createElement("button");
            copyButton.type = "button";
            copyButton.className = "lorvya-panel-code-copy";
            copyButton.textContent = "Copy";
            copyButton.setAttribute("aria-label", "Copy code snippet " + (index + 1));

            copyButton.addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(codeElement.textContent || "");
                    copyButton.textContent = "Copied";
                } catch (error) {
                    console.error("Code copy failed:", error);
                    copyButton.textContent = "Copy failed";
                }
            });

            const pre = document.createElement("pre");
            const code = document.createElement("code");
            code.textContent = codeElement.textContent || "";
            code.className = codeElement.className;
            pre.appendChild(code);

            toolbar.append(language, copyButton);
            card.append(toolbar, pre);
            content.appendChild(card);
        });
    }
    /* END STEP 45 */
    /* STEP 40 - LIVE FILES TAB */
    function renderFilesView() {
        content.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Files";
        content.appendChild(heading);

        const chatArea = document.getElementById("chat");
        const names = new Set();

        if (chatArea) {
            chatArea.querySelectorAll(".agent-message").forEach((message) => {
                const lines = (message.innerText || "").split(/\r?\n/);
                let inFileSection = false;

                lines.forEach((line) => {
                    const clean = line.trim().replace(/^#+\s*/, "").replace(/\*\*/g, "");

                    /* STEP 42 - FILE FORMAT SUPPORT */
                    const inlineFiles = clean.match(/^Files\s*:\s*(.+)$/i);
                    if (inlineFiles) {
                        inlineFiles[1].split(",").forEach((entry) => {
                            const name = entry.trim().replace(/^["'']|["'']$/g, "");
                            if (name && name.length <= 240) names.add(name);
                        });
                        inFileSection = false;
                        return;
                    }

                    if (/^(Generated files|Related files)\s*:?\s*$/i.test(clean)) {
                        inFileSection = true;
                        return;
                    }

                    if (inFileSection && !clean) return;

                    if (inFileSection && /^[-*â€¢]\s+/.test(clean)) {
                        const name = clean.replace(/^[-*â€¢â€¢]\s+/, "").trim();
                        if (name && name.length <= 240) names.add(name);
                        return;
                    }

                    if (inFileSection) inFileSection = false;
                });
            });
        }

        if (!names.size) {
            const message = document.createElement("p");
            message.textContent = "No generated files are available in this conversation yet.";
            content.appendChild(message);
            return;
        }

        const list = document.createElement("ul");
        list.className = "lorvya-generated-files-list";

        names.forEach((name) => {
            const item = document.createElement("li");
            item.textContent = name;
            list.appendChild(item);
        });

        content.appendChild(list);
    }
    /* END STEP 40 */
    /* STEP 68H - AUTHENTICATED GENERATED APP PREVIEW */
    let latestPreviewAppId = window.lorvyaLatestGeneratedAppId || null;
    let activePreviewLoadToken = 0;

    function getCleanAuthToken() {
        try {
            return (localStorage.getItem("authToken") || "").replace(/^["']|["']$/g, "").trim();
        } catch {
            return "";
        }
    }

    window.addEventListener("lorvya:app-created", (event) => {
        const id = event.detail?.appId;

        // Ignore null or invalid events; preserve an existing valid app ID.
        if (!/^app-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/.test(id || "")) {
            return;
        }

        latestPreviewAppId = id;
        window.lorvyaLatestGeneratedAppId = id;

        // Activate the existing Preview tab. selectTab renders the preview.
        selectTab("preview");
    });

    async function renderPreviewView() {
        content.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Preview";

        const toolbar = document.createElement("div");
        toolbar.className = "lorvya-preview-toolbar";

        const status = document.createElement("p");
        status.className = "lorvya-preview-status";
        status.setAttribute("role", "status");

        const reload = document.createElement("button");
        reload.type = "button";
        reload.className = "lorvya-preview-reload";
        reload.textContent = "Refresh preview";

        const frame = document.createElement("iframe");
        frame.className = "lorvya-preview-frame";
        frame.title = "Generated application preview";
        frame.setAttribute("sandbox", "allow-scripts allow-forms allow-modals allow-popups");

        const previewViewport = document.createElement("div");
        previewViewport.className = "lorvya-preview-viewport";

        const emptyState = document.createElement("div");
        emptyState.className = "lorvya-preview-empty";
        emptyState.innerHTML = "<div class='lorvya-preview-empty-icon'>◇</div><strong>No preview available</strong><span>Create a web app with LORVYA AI to see it here.</span>";

        const errorBox = document.createElement("div");
        errorBox.className = "lorvya-preview-error";
        errorBox.hidden = true;
        const errorText = document.createElement("span");
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "lorvya-preview-retry";
        retryBtn.textContent = "Retry loading";
        errorBox.append(errorText, retryBtn);

        const devices = document.createElement("div");
        devices.className = "lorvya-preview-devices";
        const deviceOptions = [
            { name: "desktop", label: "Desktop", width: "100%" },
            { name: "tablet", label: "Tablet", width: "768px" },
            { name: "mobile", label: "Mobile", width: "375px" }
        ];

        let selectedDevice = deviceOptions[0];

        deviceOptions.forEach((device) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "lorvya-preview-device";
            button.dataset.device = device.name;
            button.textContent = device.label;
            button.addEventListener("click", () => {
                selectedDevice = device;
                applyDeviceViewport();
                devices.querySelectorAll("button").forEach((item) => {
                    const active = item === button;
                    item.classList.toggle("is-active", active);
                    item.setAttribute("aria-pressed", String(active));
                });
            });
            devices.appendChild(button);
        });

        function applyDeviceViewport() {
            const desktop = selectedDevice.name === "desktop";
            const availableWidth = previewViewport.clientWidth;
            const targetWidth = desktop ? availableWidth : Number.parseInt(selectedDevice.width, 10);

            frame.style.width = desktop ? "100%" : `${targetWidth}px`;
            frame.style.maxWidth = desktop ? "100%" : "none";
            frame.style.flex = "0 0 auto";
            frame.style.marginInline = "auto";
            frame.style.transformOrigin = "top center";

            const scale = desktop || !availableWidth
                ? 1
                : Math.min(1, availableWidth / targetWidth);

            frame.style.transform = scale < 1 ? `scale(${scale})` : "none";
            const frameHeight = frame.offsetHeight || 560;
            previewViewport.style.height = desktop
                ? ""
                : `${Math.max(420, Math.round(frameHeight * scale))}px`;
            previewViewport.style.overflowX = "hidden";
        }

        const previewResizeObserver = new ResizeObserver(() => {
            applyDeviceViewport();
        });
        previewResizeObserver.observe(previewViewport);
        devices.querySelector('[data-device="desktop"]').classList.add("is-active");
        devices.querySelector('[data-device="desktop"]').setAttribute("aria-pressed", "true");
        applyDeviceViewport();

        toolbar.appendChild(reload);
        previewViewport.append(emptyState, errorBox, frame);
        content.append(heading, devices, toolbar, status, previewViewport);

        async function fetchWithWriteRetry(url, headers, retries = 5) {
            for (let attempt = 0; attempt < retries; attempt++) {
                const res = await fetch(url, { headers, cache: "no-store" });
                if ((res.status === 404 || res.status === 409) && attempt < retries - 1) {
                    await new Promise((r) => setTimeout(r, 350));
                    continue;
                }
                return res;
            }
            return fetch(url, { headers, cache: "no-store" });
        }

        async function loadPreview() {
            const loadId = ++activePreviewLoadToken;
            const appId = latestPreviewAppId || window.lorvyaLatestGeneratedAppId;
            errorBox.hidden = true;

            if (!appId) {
                status.textContent = "Waiting for a generated app.";
                frame.removeAttribute("srcdoc");
                frame.hidden = true;
                emptyState.hidden = false;
                return;
            }

            const token = getCleanAuthToken();
            if (!token) {
                status.textContent = "Authentication required.";
                errorText.textContent = "Your session token is missing or expired. Please sign in again to load your preview.";
                errorBox.hidden = false;
                frame.removeAttribute("srcdoc");
                frame.hidden = true;
                emptyState.hidden = true;
                return;
            }

            emptyState.hidden = true;
            frame.hidden = false;
            reload.disabled = true;
            status.textContent = `Loading preview (${appId})...`;

            try {
                const base = `${window.location.origin}/api/preview/${encodeURIComponent(appId)}/`;
                const headers = { Authorization: `Bearer ${token}` };

                const htmlResponse = await fetchWithWriteRetry(base + "index.html", headers);

                if (loadId !== activePreviewLoadToken) return;

                if (htmlResponse.status === 401 || htmlResponse.status === 403) {
                    throw new Error("Session expired or unauthorized. Please sign in again and retry.");
                }

                if (!htmlResponse.ok) {
                    throw new Error(`Required preview file index.html failed (${htmlResponse.status}).`);
                }

                const readOptionalAsset = async (filename) => {
                    const response = await fetch(base + filename, { headers, cache: "no-store" });
                    if (response.status === 404) return "";
                    if (!response.ok) {
                        throw new Error(`Optional preview file ${filename} failed (${response.status}).`);
                    }
                    return response.text();
                };

                const [html, css, js] = await Promise.all([
                    htmlResponse.text(),
                    readOptionalAsset("style.css"),
                    readOptionalAsset("script.js")
                ]);

                if (loadId !== activePreviewLoadToken) return;

                const parsed = new DOMParser().parseFromString(html, "text/html");

                // Inline local style.css and script.js while preserving external CDN stylesheets/scripts
                parsed.querySelectorAll("link[rel~='stylesheet']").forEach((link) => {
                    const href = (link.getAttribute("href") || "").trim();
                    if (!href || href === "style.css" || href === "./style.css") {
                        link.remove();
                    }
                });
                parsed.querySelectorAll("script[src]").forEach((sc) => {
                    const src = (sc.getAttribute("src") || "").trim();
                    if (!src || src === "script.js" || src === "./script.js") {
                        sc.remove();
                    }
                });
                parsed.querySelectorAll("meta[http-equiv='Content-Security-Policy'], base").forEach((node) => node.remove());

                const baseEl = document.createElement("base");
                baseEl.href = base;
                parsed.head.prepend(baseEl);

                const policy = document.createElement("meta");
                policy.httpEquiv = "Content-Security-Policy";
                policy.content = "default-src 'self' data: blob: https:; img-src * data: blob:; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; font-src * data:; connect-src 'self' https: data: blob:; media-src * data: blob:; form-action 'self' javascript:;";
                parsed.head.prepend(policy);

                if (css.trim()) {
                    const styles = document.createElement("style");
                    styles.textContent = css.replace(/<\/style/gi, "<\\/style");
                    parsed.head.appendChild(styles);
                }

                if (js.trim()) {
                    const script = document.createElement("script");
                    script.textContent = js.replace(/<\/script/gi, "<\\/script");
                    parsed.body.appendChild(script);
                }

                frame.onload = () => {
                    applyDeviceViewport();
                };
                frame.srcdoc = "<!DOCTYPE html>\n" + parsed.documentElement.outerHTML;
                status.textContent = `Preview active (${appId}).`;
            } catch (error) {
                if (loadId !== activePreviewLoadToken) return;
                frame.removeAttribute("srcdoc");
                frame.hidden = true;
                errorText.textContent = error instanceof Error ? error.message : "Unable to load preview.";
                errorBox.hidden = false;
                status.textContent = "Preview failed to load.";
            } finally {
                if (loadId === activePreviewLoadToken) {
                    reload.disabled = false;
                }
            }
        }

        reload.addEventListener("click", loadPreview);
        retryBtn.addEventListener("click", loadPreview);
        await loadPreview();
    }
    /* END STEP 68H */
    /* STEP 246K - PROFESSIONAL LOCAL FILE EXPLORER */
    let localWorkspaceMode = false;

    function renderHighlightedPreview(code, source, extension) {
        const fragment = document.createDocumentFragment();
        const keywords = new Set((
            "const let var function return if else for while do switch case break " +
            "class extends new this import export from default async await try catch " +
            "throw typeof instanceof interface type enum public private static " +
            "def self lambda pass raise with as elif in not and or True False None " +
            "print int str list dict for while import"
        ).split(/\s+/));

        const lines = source.split("\n");
        const tokenPattern = /(\/\/.*|#.*|\/\*.*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*\b/g;

        lines.forEach((line, index) => {
            const row = document.createElement("div");
            row.className = "lorvya-code-line";

            const number = document.createElement("span");
            number.className = "lorvya-code-line-number";
            number.textContent = String(index + 1);

            const body = document.createElement("span");
            body.className = "lorvya-code-line-content";

            let cursor = 0;
            for (const match of line.matchAll(tokenPattern)) {
                const value = match[0];
                const start = match.index;

                if (start > cursor) {
                    body.appendChild(document.createTextNode(line.slice(cursor, start)));
                }

                const token = document.createElement("span");
                token.textContent = value;

                if (/^(\/\/|#|\/\*)/.test(value)) {
                    token.className = "lorvya-token-comment";
                } else if (/^["'`]/.test(value)) {
                    token.className = "lorvya-token-string";
                } else if (/^\d/.test(value)) {
                    token.className = "lorvya-token-number";
                } else if (keywords.has(value)) {
                    token.className = "lorvya-token-keyword";
                } else if (/^[A-Za-z_$]/.test(value)) {
                    token.className = "lorvya-token-name";
                }

                body.appendChild(token);
                cursor = start + value.length;
            }

            if (cursor < line.length) {
                body.appendChild(document.createTextNode(line.slice(cursor)));
            }

            if (!line.length) {
                body.appendChild(document.createTextNode(" "));
            }

            row.append(number, body);
            fragment.appendChild(row);
        });

        code.replaceChildren(fragment);
    }
    async function openLocalFilePreview(filePath) {
        content.replaceChildren();

        const header = document.createElement("div");
        header.className = "lorvya-file-preview-header";

        const back = document.createElement("button");
        back.type = "button";
        back.className = "lorvya-file-preview-back";
        back.textContent = "â† Back to files";
        back.addEventListener("click", renderLocalWorkspace);

        const title = document.createElement("h3");
        title.textContent = filePath.split("/").pop() || "File preview";

        const pathLabel = document.createElement("p");
        pathLabel.className = "lorvya-file-preview-path";
        pathLabel.textContent = filePath;

        const actions = document.createElement("div");
        actions.className = "lorvya-file-preview-actions";

        const language = document.createElement("span");
        const extension = filePath.includes(".")
            ? filePath.split(".").pop().toLowerCase()
            : "text";

        const languageNames = {
            ts: "TypeScript", tsx: "TSX", js: "JavaScript",
            jsx: "JSX", json: "JSON", html: "HTML",
            css: "CSS", scss: "SCSS", py: "Python",
            ps1: "PowerShell", md: "Markdown", yml: "YAML",
            yaml: "YAML", sql: "SQL", txt: "Text"
        };

        language.textContent = languageNames[extension] || extension.toUpperCase();

        const copy = document.createElement("button");
        copy.type = "button";
        copy.className = "lorvya-file-preview-copy";
        copy.textContent = "Copy";
        copy.disabled = true;

        const wrap = document.createElement("button");
        wrap.type = "button";
        wrap.className = "lorvya-file-preview-wrap";
        wrap.textContent = "Wrap: Off";
        wrap.setAttribute("aria-pressed", "false");

        wrap.addEventListener("click", () => {
            const enabled = code.classList.toggle("is-wrapped");
            wrap.textContent = enabled ? "Wrap: On" : "Wrap: Off";
            wrap.setAttribute("aria-pressed", String(enabled));
        });

        actions.append(language, wrap, copy);

        const code = document.createElement("pre");
        code.className = "lorvya-file-preview-code";
        code.textContent = "Loading file preview...";

        header.append(back, title, pathLabel, actions);
        content.append(header, code);

        try {
            const response = await fetch(
                "/api/local-project/read?path=" + encodeURIComponent(filePath),
                {
                    method: "GET",
                    cache: "no-store",
                    headers: { "Accept": "application/json" }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Could not load file preview.");
            }

            if (!content.isConnected) return;

            renderHighlightedPreview(code, data.content, extension);
            copy.disabled = false;

            copy.addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(data.content);
                    copy.textContent = "Copied";
                } catch {
                    copy.textContent = "Copy failed";
                }
            });
        } catch (error) {
            if (!content.isConnected) return;
            code.textContent = error instanceof Error
                ? error.message
                : "Could not load file preview.";
        }
    }
    async function renderLocalWorkspace() {
        content.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "LORVYA AI Workspace";

        const description = document.createElement("p");
        description.className = "lorvya-workspace-description";
        description.textContent = "Local development project Â· Read-only";

        const status = document.createElement("p");
        status.className = "lorvya-workspace-status";
        status.textContent = "Loading project files...";

        content.append(heading, description, status);

        try {
            const response = await fetch("/api/local-project/files", {
                method: "GET",
                cache: "no-store",
                headers: { "Accept": "application/json" }
            });

            const data = await response.json();

            if (!response.ok || !data.success || !Array.isArray(data.files)) {
                throw new Error(data.error || "Could not load project files.");
            }

            if (!content.isConnected) return;

            content.replaceChildren();

            const title = document.createElement("h3");
            title.textContent = data.project || "Local Project";

            const toolbar = document.createElement("div");
            toolbar.className = "lorvya-workspace-toolbar";

            const search = document.createElement("input");
            search.type = "search";
            search.className = "lorvya-workspace-search";
            search.placeholder = "Search files and folders...";
            search.setAttribute("aria-label", "Search project files");

            const backupLabel = document.createElement("label");
            backupLabel.className = "lorvya-workspace-backup-toggle";

            const backupToggle = document.createElement("input");
            backupToggle.type = "checkbox";

            const backupText = document.createElement("span");
            backupText.textContent = "Show backups";

            backupLabel.append(backupToggle, backupText);
            toolbar.append(search, backupLabel);

            const count = document.createElement("p");
            count.className = "lorvya-workspace-count";

            const tree = document.createElement("div");
            tree.className = "lorvya-workspace-tree";
            tree.setAttribute("role", "region");
            tree.setAttribute("aria-label", "Local project files");

            content.append(title, toolbar, count, tree);

            function isBackup(entry) {
                const segments = entry.path.split("/");
                return segments.some((part) =>
                    /^(backups?|backup|\.backup)$/i.test(part)
                ) || /\.(bak|backup|tmp)$/i.test(entry.name)
                  || /\.step\d+.*\.bak$/i.test(entry.name)
                  || /\.before-workspace-ignore-/i.test(entry.name);
            }

            function fileIcon(name) {
                const extension = name.includes(".")
                    ? name.split(".").pop().toLowerCase()
                    : "";

                const icons = {
                    ts: "TS", tsx: "TSX", js: "JS", jsx: "JSX",
                    mjs: "JS", cjs: "JS", html: "HTML", css: "CSS",
                    scss: "SCSS", json: "JSON", md: "MD",
                    py: "PY", yml: "YML", yaml: "YML",
                    svg: "SVG", png: "IMG", jpg: "IMG",
                    jpeg: "IMG", webp: "IMG", sql: "SQL",
                    sh: "SH", ps1: "PS", txt: "TXT"
                };

                return icons[extension] || "FILE";
            }

            function buildTree(entries) {
                const rootNode = {
                    name: data.project || "Project",
                    path: "",
                    type: "directory",
                    children: new Map()
                };

                entries.forEach((entry) => {
                    const segments = entry.path.split("/").filter(Boolean);
                    let parent = rootNode;
                    let currentPath = "";

                    segments.forEach((segment, index) => {
                        currentPath = currentPath
                            ? currentPath + "/" + segment
                            : segment;

                        let node = parent.children.get(segment);

                        if (!node) {
                            node = {
                                name: segment,
                                path: currentPath,
                                type: index === segments.length - 1
                                    ? entry.type
                                    : "directory",
                                children: new Map()
                            };
                            parent.children.set(segment, node);
                        } else if (index === segments.length - 1) {
                            node.type = entry.type;
                        }

                        parent = node;
                    });
                });

                return rootNode;
            }

            function drawTree() {
                const showBackups = backupToggle.checked;
                const query = search.value.trim().toLowerCase();

                const visibleEntries = data.files.filter((entry) => {
                    if (!showBackups && isBackup(entry)) return false;
                    return true;
                });

                const rootNode = buildTree(visibleEntries);
                let visibleCount = 0;

                function matches(node) {
                    if (!query || node.path.toLowerCase().includes(query)) {
                        return true;
                    }

                    if (node.type === "directory") {
                        return Array.from(node.children.values()).some(matches);
                    }

                    return false;
                }

                function renderChildren(parent, depth) {
                    const nodes = Array.from(parent.children.values()).sort(
                        (a, b) => {
                            if (a.type !== b.type) {
                                return a.type === "directory" ? -1 : 1;
                            }
                            return a.name.localeCompare(b.name);
                        }
                    );

                    nodes.forEach((node) => {
                        if (!matches(node)) return;

                        visibleCount++;

                        if (node.type === "directory") {
                            const details = document.createElement("details");
                            details.className = "lorvya-workspace-folder";
                            
                            details.open = Boolean(query) || depth === 0;

                            const summary = document.createElement("summary");

                            const icon = document.createElement("span");
                            icon.className = "lorvya-workspace-folder-icon";
                            icon.textContent = "\u{1F4C1}";

                            const label = document.createElement("span");
                            label.className = "lorvya-workspace-entry-name";
                            label.textContent = node.name;

                            summary.append(icon, label);
                            details.appendChild(summary);

                            const children = document.createElement("div");
                            children.className = "lorvya-workspace-children";
                            

                            details.appendChild(children);
                            parent.element.appendChild(details);

                            const childParent = {
                                children: node.children,
                                element: children
                            };

                            renderChildren(childParent, depth + 1);
                        } else {
                            const row = document.createElement("button");
                            row.type = "button";
                            row.className = "lorvya-workspace-file";
                            
                            row.title = "Preview " + node.path;
                            row.dataset.filePath = node.path;

                            const icon = document.createElement("span");
                            icon.className = "lorvya-workspace-file-icon";
                            icon.textContent = fileIcon(node.name);

                            const label = document.createElement("span");
                            label.className = "lorvya-workspace-entry-name";
                            label.textContent = node.name;

                            row.append(icon, label);
                            row.addEventListener("click", () => {
                                openLocalFilePreview(node.path);
                            });
                            parent.element.appendChild(row);
                        }
                    });
                }

                tree.replaceChildren();

                const treeRoot = {
                    children: rootNode.children,
                    element: tree
                };

                renderChildren(treeRoot, 0);

                count.textContent = visibleCount + " visible entries \u00B7 " + data.files.length + " total entries";

                if (!visibleCount) {
                    const empty = document.createElement("p");
                    empty.className = "lorvya-workspace-empty";
                    empty.textContent = query
                        ? "No files or folders match your search."
                        : "No visible project files.";
                    tree.appendChild(empty);
                }
            }

            search.addEventListener("input", drawTree);
            backupToggle.addEventListener("change", drawTree);

            drawTree();
        } catch (error) {
            if (!content.isConnected) return;

            content.replaceChildren();

            const errorHeading = document.createElement("h3");
            errorHeading.textContent = "Workspace unavailable";

            const message = document.createElement("p");
            message.textContent = error instanceof Error
                ? error.message
                : "Could not load local project files.";

            const retry = document.createElement("button");
            retry.type = "button";
            retry.textContent = "Retry";
            retry.addEventListener("click", renderLocalWorkspace);

            content.append(errorHeading, message, retry);
        }
    }
    /* END STEP 246K - PROFESSIONAL LOCAL FILE EXPLORER */
    const placeholders = {
        code: {
            title: "Code",
            message: "Code snippets from your conversation can be reviewed here. Send a coding request to LORVYA AI to get started."
        },
        preview: {
            title: "Preview",
            message: "A live preview is not connected yet. Preview content will appear here when a preview renderer is available."
        },
        files: {
            title: "Files",
            message: "No generated files are available in this panel yet. File listing will be connected to real task results in a later step."
        }
    };

    function selectTab(name) {
        const isChat = name === "chat";

        tabs.forEach((tab) => {
            const active = tab.dataset.lorvyaPanelTab === name;
            tab.classList.toggle("is-active", active);
            tab.setAttribute("aria-selected", String(active));
            tab.tabIndex = active ? 0 : -1;
        });

        originalSections.forEach((section) => {
            section.hidden = !isChat;
        });

        content.hidden = isChat;

        if (!isChat) {
            if (name === "preview") {
                renderPreviewView();
                return;
            }

            if (name === "files") {
                if (localWorkspaceMode) {
                    renderLocalWorkspace();
                    return;
                }
                renderFilesView();
                return;
            }

            if (name === "code") {
                renderCodeView();
                return;
            }

            const info = placeholders[name];
            if (!info) return;

            content.replaceChildren();

            const heading = document.createElement("h3");
            heading.textContent = info.title;

            const message = document.createElement("p");
            message.textContent = info.message;

            content.append(heading, message);
        }
    }

    /* STEP 246H - OPEN LOCAL PROJECT WORKSPACE */
    document.getElementById("lorvyaWorkspaceButton")?.addEventListener("click", () => {
        localWorkspaceMode = true;
        selectTab("files");
    });
    /* END STEP 246H - OPEN LOCAL PROJECT WORKSPACE */
    tabList.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-lorvya-panel-tab]");
        if (!tab || !tabList.contains(tab)) return;
        if (tab.dataset.lorvyaPanelTab === "files") localWorkspaceMode = false;
        selectTab(tab.dataset.lorvyaPanelTab);
    });

    tabList.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
        const currentIndex = tabs.findIndex((tab) => tab === document.activeElement);
        if (currentIndex < 0) return;

        event.preventDefault();

        let nextIndex = currentIndex;
        if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % tabs.length;
        if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = tabs.length - 1;

        tabs[nextIndex].focus();
        selectTab(tabs[nextIndex].dataset.lorvyaPanelTab);
    });

    selectTab("code");
})();
