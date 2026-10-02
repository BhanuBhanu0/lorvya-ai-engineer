import crypto from "crypto";

interface Session {
    token: string;
    userId: string;
    createdAt: string;
}

const sessions = new Map<
    string,
    Session
>();

export function createSession(
    userId: string
): string {

    const token =
        crypto.randomBytes(32).toString("hex");

    const session: Session = {
        token,
        userId,
        createdAt:
            new Date().toISOString()
    };

    sessions.set(
        token,
        session
    );

    return token;
}

export function getSession(
    token: string
): Session | undefined {

    return sessions.get(token);
}

export function deleteSession(
    token: string
): void {

    sessions.delete(token);
}