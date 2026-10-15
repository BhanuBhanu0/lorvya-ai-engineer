import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

export interface User {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    createdAt: string;
}

function getDataDirectory(): string {
    return path.resolve(
        process.env.AUTH_DATA_DIR ??
        path.join(process.cwd(), "data")
    );
}

function getUsersFile(): string {
    return path.join(getDataDirectory(), "users.json");
}

function ensureUserFile(): void {
    if (!fs.existsSync(getDataDirectory())) {
        fs.mkdirSync(getDataDirectory(), {
            recursive: true
        });
    }

    if (!fs.existsSync(getUsersFile())) {
        fs.writeFileSync(
            getUsersFile(),
            "[]",
            "utf8"
        );
    }
}

function readUsers(): User[] {
    ensureUserFile();

    const content =
        fs.readFileSync(
            getUsersFile(),
            "utf8"
        );

    return JSON.parse(content) as User[];
}

function writeUsers(
    users: User[]
): void {
    ensureUserFile();

    fs.writeFileSync(
        getUsersFile(),
        JSON.stringify(
            users,
            null,
            2
        ),
        "utf8"
    );
}

export async function createUser(
    name: string,
    email: string,
    password: string
): Promise<User> {

    const users = readUsers();

    const normalizedEmail =
        email.trim().toLowerCase();

    const existingUser =
        users.find(
            (user: User) =>
                user.email ===
                normalizedEmail
        );

    if (existingUser) {
        throw new Error(
            "An account with this email already exists."
        );
    }

    const passwordHash =
        await bcrypt.hash(
            password,
            12
        );

    const user: User = {
        id: crypto.randomUUID(),
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        createdAt:
            new Date().toISOString()
    };

    users.push(user);

    writeUsers(users);

    return user;
}

export function findUserByEmail(
    email: string
): User | undefined {

    const users = readUsers();

    const normalizedEmail =
        email.trim().toLowerCase();

    return users.find(
        (user: User) =>
            user.email ===
            normalizedEmail
    );
}

export function findUserById(
    id: string
): User | undefined {

    const users = readUsers();

    return users.find(
        (user: User) =>
            user.id === id
    );
}

export async function verifyPassword(
    password: string,
    passwordHash: string
): Promise<boolean> {

    return bcrypt.compare(
        password,
        passwordHash
    );
}
