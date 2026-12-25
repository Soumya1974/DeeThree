import type { NextFunction, Request, Response } from "express";
import type {} from "./auth.middleware";
import redisClient from "../shared/redis/redis";
import { AppError } from "../shared/errors/AppError";

interface RateLimitOptions {
    prefix: string;
    windowSeconds: number;
    maxRequests: number;
    message?: string;
}

const RATE_LIMIT_SCRIPT = `
    local current = redis.call("INCR", KEYS[1])

    if current == 1 then
        redis.call("EXPIRE", KEYS[1], ARGV[1])
    end

    local ttl = redis.call("TTL", KEYS[1])
    return { current, ttl }
`;

export const createRateLimiter = ({
    prefix,
    windowSeconds,
    maxRequests,
    message = "Too many requests. Please try again later"
}: RateLimitOptions) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const identifier = req.user?.id
            ? `user:${req.user.id}`
            : `ip:${req.ip || "unknown"}`;
        const key = `rate_limit:${prefix}:${identifier}`;

        let count: number;
        let ttl: number;

        try {
            const result = (await redisClient.eval(
                RATE_LIMIT_SCRIPT,
                1,
                key,
                windowSeconds
            )) as [number, number];

            count = Number(result[0]);
            ttl = Math.max(Number(result[1]), 1);
        } catch (error) {
            console.error("Rate limiter Redis error (failing open):", error);
            return next();
        }

        const remaining = Math.max(maxRequests - count, 0);
        res.setHeader("X-RateLimit-Limit", String(maxRequests));
        res.setHeader("X-RateLimit-Remaining", String(remaining));
        res.setHeader("X-RateLimit-Reset", String(ttl));

        if (count > maxRequests) {
            res.setHeader("Retry-After", String(ttl));
            throw new AppError(429, message);
        }

        next();
    };
};
