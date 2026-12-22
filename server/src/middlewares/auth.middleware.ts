import type { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError";
import { verifyAccessToken, type AccessTokenPayload } from "../utils/jwt";

declare global {
    namespace Express {
        interface Request {
            user?: AccessTokenPayload;
        }
    }
}

export const requireAuth = (
    req: Request,
    _res: Response,
    next: NextFunction
) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError(401, "Authentication required");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        throw new AppError(401, "Authentication required");
    }

    try {
        req.user = verifyAccessToken(token);
        next();
    } catch {
        throw new AppError(401, "Invalid or expired access token");
    }
};
