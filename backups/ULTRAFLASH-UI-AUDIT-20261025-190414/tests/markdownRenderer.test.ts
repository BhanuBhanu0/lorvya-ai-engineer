import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";

const appSource = readFileSync(
    resolve(process.cwd(), "src/web/app.js"),
    "utf8"
);

const startMarker = "function renderBasicMarkdown(text) {";
const endMarker = 'chat?.addEventListener("click", async (event) => {';
const start = appSource.indexOf(startMarker);
const end = appSource.indexOf(endMarker, start);

if (start < 0 || end <= start) {
    throw new Error("Could not locate Markdown renderer in app.js");
}

const rendererSource = appSource.slice(start, end);
const renderBasicMarkdown = runInNewContext(
    `${rendererSource}\nrenderBasicMarkdown`
);

describe("LORVYA Markdown code panels", () => {
    it("renders a fenced JavaScript block with a language label and copy button", () => {
        const html = renderBasicMarkdown(
            "Example:\n```js\nconst answer = 42;\n```"
        );

        expect(html).toContain('class="lorvya-code-block"');
        expect(html).toContain('class="lorvya-code-language">js</span>');
        expect(html).toContain('class="lorvya-code-copy"');
        expect(html).toContain("const answer = 42;");
    });

    it("escapes HTML in code instead of interpreting it as markup", () => {
        const html = renderBasicMarkdown(
            "```html\n<img src=x onerror=alert(1)>\n```"
        );

        expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
        expect(html).not.toContain("<img src=x");
    });

    it("preserves headings, lists, inline code, bold, and italic", () => {
        const html = renderBasicMarkdown(
            "# Heading\n- item\nUse `npm test`, **bold**, and *italic*."
        );

        expect(html).toContain("<h1>Heading</h1>");
        expect(html).toContain("<ul>");
        expect(html).toContain("<li>item</li>");
        expect(html).toContain("<code>npm test</code>");
        expect(html).toContain("<strong>bold</strong>");
        expect(html).toContain("<em>italic</em>");
    });

    it("safely renders an unclosed fenced block", () => {
        const html = renderBasicMarkdown("```ts\nconst x = <unsafe>;");
        expect(html).toContain('class="lorvya-code-block"');
        expect(html).toContain("&lt;unsafe&gt;");
    });
});