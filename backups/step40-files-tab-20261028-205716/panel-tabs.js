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

    const originalSections = [
        toolsHeading,
        toolsDescription,
        toolsGrid,
        projectCard
    ].filter(Boolean);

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

    tabList.addEventListener("click", (event) => {
        const tab = event.target.closest("[data-lorvya-panel-tab]");
        if (!tab || !tabList.contains(tab)) return;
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

    selectTab("chat");
})();
