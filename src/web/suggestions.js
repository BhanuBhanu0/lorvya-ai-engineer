/* LORVYA SUGGESTION CARD BEHAVIOR 2026-10-19 */
(() => {
    "use strict";

    function connectSuggestionCards() {
        const chat = document.getElementById("chat");
        const input = document.getElementById("taskInput");

        if (!chat || !input || chat.dataset.suggestionsConnected === "true") {
            return;
        }

        chat.addEventListener("click", (event) => {
            const card = event.target.closest(".suggestion-card");
            if (!card || !chat.contains(card)) return;

            const prompt = card.getAttribute("data-prompt");
            if (!prompt) return;

            input.value = prompt;
            input.focus();
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });

        chat.dataset.suggestionsConnected = "true";
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", connectSuggestionCards, { once: true });
    } else {
        connectSuggestionCards();
    }
})();
