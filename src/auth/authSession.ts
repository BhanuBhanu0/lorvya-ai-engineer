import fs from "fs";
import path from "path";
import crypto from "crypto";

interface Session {
    token: string;
    userId: string;
    createdAt: string;
    expiresAt: string;
}

function getDataDirectory(): string {
    return path.resolve(
        process.env.AUTH_DATA_DIR ??
        path.join(process.cwd(), "data")
    );
}

function getSessionsFile(): string {
    return path.join(getDataDirectory(), "sessions.json");
}

const SESSION_DURATION_MS =
    7 * 24 * 60 * 60 * 1000;


function ensureSessionFile(): void {

    if (!fs.existsSync(getDataDirectory())) {
        fs.mkdirSync(getDataDirectory(), {
            recursive: true
        });
    }

    if (!fs.existsSync(getSessionsFile())) {
        fs.writeFileSync(
            getSessionsFile(),
            "[]",
            "utf8"
        );
    }
}


function readSessions(): Session[] {

    ensureSessionFile();

    const content =
        fs.readFileSync(
            getSessionsFile(),
            "utf8"
        );

    return JSON.parse(
        content
    ) as Session[];
}


function writeSessions(
    sessions: Session[]
): void {

    ensureSessionFile();

    fs.writeFileSync(
        getSessionsFile(),
        JSON.stringify(
            sessions,
            null,
            2
        ),
        "utf8"
    );
}


function removeExpiredSessions(
    sessions: Session[]
): Session[] {

    const now = Date.now();

    return sessions.filter(
        (session: Session) =>
            new Date(
                session.expiresAt
            ).getTime() > now
    );
}


export function createSession(
    userId: string
): string {

    const sessions =
        removeExpiredSessions(
            readSessions()
        );

    const token =
        crypto
            .randomBytes(32)
            .toString("hex");

    const createdAt =
        new Date();

    const expiresAt =
        new Date(
            createdAt.getTime() +
            SESSION_DURATION_MS
        );

    const session: Session = {
        token,
        userId,
        createdAt:
            createdAt.toISOString(),
        expiresAt:
            expiresAt.toISOString()
    };

    sessions.push(session);

    writeSessions(sessions);

    return token;
}


export function getSession(
    token: string
): Session | undefined {

    const sessions =
        readSessions();

    const validSessions =
        removeExpiredSessions(
            sessions
        );

    if (
        validSessions.length !==
        sessions.length
    ) {
        writeSessions(
            validSessions
        );
    }

    return validSessions.find(
        (session: Session) =>
            session.token === token
    );
}


export function deleteSession(
    token: string
): void {

    const sessions =
        readSessions();

    const remainingSessions =
        sessions.filter(
            (session: Session) =>
                session.token !== token
        );

    writeSessions(
        removeExpiredSessions(
            remainingSessions
        )
    );
}
