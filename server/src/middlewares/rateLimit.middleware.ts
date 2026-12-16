import type { NextFunction, Request, Response } from "express";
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

    return current
`;

export const createRateLimiter = ({
    prefix,
    windowSeconds,
    maxRequests,
    message = "Too many requests. Please try again later"
}: RateLimitOptions) => {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const identifier = req.ip || "unknown";
        const key = `rate_limit:${prefix}:${identifier}`;

        const count = Number(
            await redisClient.eval(RATE_LIMIT_SCRIPT, 1, key, windowSeconds)
        );

        if (count > maxRequests) {
            throw new AppError(429, message);
        }

        next();
    };
};
