import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface ConversationMessage {
    role: "user" | "assistant";
    content: string;
    createdAt: string;
}

export interface Conversation {
    id: string;
    userId: string;
    title: string;
    messages: ConversationMessage[];
    createdAt: string;
    updatedAt: string;
}

const MAX_CONVERSATIONS_PER_USER = 100;
const MAX_MESSAGES_PER_CONVERSATION = 200;
const MAX_MESSAGE_LENGTH = 10000;
const MAX_TITLE_LENGTH = 120;

function getStorePath(): string {
    const dataDirectory = path.resolve(
        process.env.AUTH_DATA_DIR ??
        path.join(process.cwd(), "data")
    );

    return path.join(dataDirectory, "conversations.json");
}

function ensureStore(): void {
    const file = getStorePath();
    const directory = path.dirname(file);

    fs.mkdirSync(directory, { recursive: true });

    if (!fs.existsSync(file)) {
        fs.writeFileSync(file, "[]", {
            encoding: "utf8",
            flag: "wx"
        });
    }
}

function readAll(): Conversation[] {
    ensureStore();

    const raw = fs.readFileSync(getStorePath(), "utf8");
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
        throw new Error("Conversation storage has an invalid format.");
    }

    return parsed as Conversation[];
}

function writeAll(conversations: Conversation[]): void {
    ensureStore();

    const file = getStorePath();
    const temporary = `${file}.${crypto.randomUUID()}.tmp`;

    try {
        fs.writeFileSync(
            temporary,
            JSON.stringify(conversations, null, 2),
            { encoding: "utf8", flag: "wx" }
        );
        fs.renameSync(temporary, file);
    } finally {
        if (fs.existsSync(temporary)) {
            fs.unlinkSync(temporary);
        }
    }
}

function requireUserId(userId: string): void {
    if (
        typeof userId !== "string" ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)
    ) {
        throw new Error("A valid authenticated user ID is required.");
    }
}

function validateMessages(
    messages: ConversationMessage[]
): ConversationMessage[] {
    if (!Array.isArray(messages)) {
        throw new Error("Messages must be an array.");
    }

    if (messages.length > MAX_MESSAGES_PER_CONVERSATION) {
        throw new Error("Too many messages in this conversation.");
    }

    return messages.map((message) => {
        if (
            !message ||
            (message.role !== "user" && message.role !== "assistant") ||
            typeof message.content !== "string" ||
            message.content.length > MAX_MESSAGE_LENGTH
        ) {
            throw new Error("A conversation message is invalid.");
        }

        return {
            role: message.role,
            content: message.content,
            createdAt:
                typeof message.createdAt === "string" &&
                !Number.isNaN(Date.parse(message.createdAt))
                    ? message.createdAt
                    : new Date().toISOString()
        };
    });
}

export function listConversations(userId: string): Conversation[] {
    requireUserId(userId);

    return readAll()
        .filter((item) => item.userId === userId)
        .sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt)
        )
        .map((item) => ({ ...item, messages: [...item.messages] }));
}

export function getConversation(
    userId: string,
    conversationId: string
): Conversation | undefined {
    requireUserId(userId);

    return readAll().find(
        (item) =>
            item.userId === userId &&
            item.id === conversationId
    );
}

export function saveConversation(
    userId: string,
    input: {
        id?: string;
        title?: string;
        messages: ConversationMessage[];
    }
): Conversation {
    requireUserId(userId);

    const all = readAll();
    const now = new Date().toISOString();
    const existing = input.id
        ? all.find(
            (item) =>
                item.id === input.id &&
                item.userId === userId
        )
        : undefined;

    if (input.id && !existing) {
        throw new Error("Conversation not found.");
    }

    const messages = validateMessages(input.messages);

    const requestedTitle =
        typeof input.title === "string"
            ? input.title.trim()
            : "";

    const firstUserMessage = messages.find(
        (message) => message.role === "user"
    )?.content;

    const title = (
        requestedTitle ||
        firstUserMessage ||
        "New conversation"
    ).slice(0, MAX_TITLE_LENGTH);

    const conversation: Conversation = {
        id: existing?.id ?? crypto.randomUUID(),
        userId,
        title,
        messages,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
    };

    if (existing) {
        const index = all.findIndex(
            (item) => item.id === existing.id && item.userId === userId
        );
        all[index] = conversation;
    } else {
        const userConversations = all.filter(
            (item) => item.userId === userId
        );

        if (userConversations.length >= MAX_CONVERSATIONS_PER_USER) {
            throw new Error("Conversation limit reached.");
        }

        all.push(conversation);
    }

    writeAll(all);
    return conversation;
}

export function deleteConversation(
    userId: string,
    conversationId: string
): boolean {
    requireUserId(userId);

    const all = readAll();
    const filtered = all.filter(
        (item) =>
            !(item.userId === userId && item.id === conversationId)
    );

    if (filtered.length === all.length) {
        return false;
    }

    writeAll(filtered);
    return true;
}
