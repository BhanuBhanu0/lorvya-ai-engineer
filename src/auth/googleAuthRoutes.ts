import "dotenv/config";

import { Router } from "express";
import { OAuth2Client } from "google-auth-library";
import { randomBytes } from "node:crypto";

import {
    createUser,
    findUserByEmail,
} from "./userStore";

import { createSession } from "./authSession";

const router = Router();
const googleClient = new OAuth2Client();

router.get("/google/config", (_req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();

    if (!clientId) {
        return res.status(503).json({
            success: false,
            error: "Google authentication is not configured yet."
        });
    }

    return res.setHeader("Cache-Control", "no-store")
        .json({
            success: true,
            clientId
        });
});

router.post("/google", async (req, res) => {
    try {
        const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
        const credential = req.body?.credential;

        if (!clientId) {
            return res.status(503).json({
                success: false,
                error: "Google authentication is not configured."
            });
        }

        if (
            typeof credential !== "string" ||
            credential.length < 20 ||
            credential.length > 10000
        ) {
            return res.status(400).json({
                success: false,
                error: "A valid Google credential is required."
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: clientId
        });

        const payload = ticket.getPayload();

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            return res.status(401).json({
                success: false,
                error: "Google account verification failed."
            });
        }

        const email = payload.email.trim().toLowerCase();

        let user = findUserByEmail(email);

        if (!user) {
            const generatedPassword =
                randomBytes(48).toString("base64url");

            const displayName =
                payload.name?.trim() ||
                email.split("@")[0];

            try {
                user = await createUser(
                    displayName,
                    email,
                    generatedPassword
                );
            } catch {
                // Recheck in case another request created
                // the same account at the same time.
                user = findUserByEmail(email);

                if (!user) {
                    throw new Error("Google account creation failed.");
                }
            }
        }

        const token = createSession(user.id);

        return res.setHeader("Cache-Control", "no-store")
            .json({
                success: true,
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    createdAt: user.createdAt
                }
            });

    } catch (error) {
        console.error(
            "Google authentication failed:",
            error instanceof Error ? error.message : "Unknown error."
        );

        return res.status(401).json({
            success: false,
            error: "Google sign-in could not be verified. Please try again."
        });
    }
});

export default router;
