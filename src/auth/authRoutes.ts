import express, {
    Request,
    Response
} from "express";

import {
    createUser,
    findUserByEmail,
    findUserById,
    verifyPassword,
    User
} from "./userStore";

import {
    createSession,
    deleteSession
} from "./authSession";

import {
    requireAuth,
    AuthenticatedRequest
} from "./authMiddleware";

import { rateLimit } from "express-rate-limit";

const router = express.Router();
const signupRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test"
});

const loginRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test"
});


/* Signup */

router.post(
    "/signup",
    signupRateLimit,
    async (
        req: Request,
        res: Response
    ) => {

        try {
            const {
                name,
                email,
                password
            } = req.body;

            if (
                typeof name !== "string" ||
                typeof email !== "string" ||
                typeof password !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    error:
                        "Name, email, and password are required."
                });
            }

            if (name.trim().length < 2) {
                return res.status(400).json({
                    success: false,
                    error:
                        "Name must contain at least 2 characters."
                });
            }

            if (!email.includes("@")) {
                return res.status(400).json({
                    success: false,
                    error:
                        "Please enter a valid email address."
                });
            }

            if (password.length < 8) {
                return res.status(400).json({
                    success: false,
                    error:
                        "Password must contain at least 8 characters."
                });
            }

            const user =
                await createUser(
                    name,
                    email,
                    password
                );

            return res.status(201).json({
                success: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    createdAt: user.createdAt
                }
            });

        } catch (error) {

            const message =
                error instanceof Error
                    ? error.message
                    : "Unable to create account.";

            return res.status(409).json({
                success: false,
                error: message
            });
        }
    }
);


/* Login */

router.post(
    "/login",
    loginRateLimit,
    async (
        req: Request,
        res: Response
    ) => {

        try {
            const {
                email,
                password
            } = req.body;

            if (
                typeof email !== "string" ||
                typeof password !== "string"
            ) {
                return res.status(400).json({
                    success: false,
                    error:
                        "Email and password are required."
                });
            }

            const user =
                findUserByEmail(email);

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error:
                        "Invalid email or password."
                });
            }

            const passwordValid =
                await verifyPassword(
                    password,
                    user.passwordHash
                );

            if (!passwordValid) {
                return res.status(401).json({
                    success: false,
                    error:
                        "Invalid email or password."
                });
            }

            const token =
                createSession(user.id);

            return res.json({
                success: true,
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    createdAt: user.createdAt
                }
            });

        } catch {

            return res.status(500).json({
                success: false,
                error:
                    "Unable to log in."
            });
        }
    }
);


/* Current authenticated user */

router.get(
    "/me",
    requireAuth,
    (
        req: AuthenticatedRequest,
        res: Response
    ) => {

        const userId =
            req.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                error:
                    "Authentication required."
            });
        }

        const user: User | undefined =
            findUserById(userId);

        if (user === undefined) {
            return res.status(404).json({
                success: false,
                error:
                    "User not found."
            });
        }

        const safeUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt
        };

        return res.json({
            success: true,
            user: safeUser
        });
    }
);


/* Logout */

router.post(
    "/logout",
    requireAuth,
    (
        req: AuthenticatedRequest,
        res: Response
    ) => {

        const authorization =
            req.headers.authorization;

        if (
            typeof authorization !== "string" ||
            !authorization.startsWith("Bearer ")
        ) {
            return res.status(401).json({
                success: false,
                error:
                    "Authentication required."
            });
        }

        const token =
            authorization.slice(7).trim();

        deleteSession(token);

        return res.json({
            success: true,
            message:
                "Logged out successfully."
        });
    }
);


export default router;