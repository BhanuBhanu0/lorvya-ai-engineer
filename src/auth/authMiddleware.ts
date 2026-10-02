import {
    Request,
    Response,
    NextFunction
} from "express";

import {
    getSession
} from "./authSession";

export interface AuthenticatedRequest
    extends Request {
    userId?: string;
}

export function requireAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): void {

    const authorization =
        req.headers.authorization;

    if (
        typeof authorization !== "string" ||
        !authorization.startsWith("Bearer ")
    ) {
        res.status(401).json({
            success: false,
            error: "Authentication required."
        });

        return;
    }

    const token =
        authorization.slice(7).trim();

    if (!token) {
        res.status(401).json({
            success: false,
            error: "Authentication required."
        });

        return;
    }

    const session =
        getSession(token);

    if (!session) {
        res.status(401).json({
            success: false,
            error: "Invalid or expired session."
        });

        return;
    }

    req.userId =
        session.userId;

    next();
}