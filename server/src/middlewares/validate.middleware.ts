import { Request, Response, NextFunction } from "express";
import { z, ZodType } from "zod";

type RequestSchema = ZodType<{
    body?: unknown;
    params?: Record<string, unknown>;
    query?: Record<string, unknown>;
}>;

export const validate = (schema: RequestSchema) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const result = await schema.safeParseAsync({
            body: req.body,
            params: req.params,
            query: req.query
        });

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: z.flattenError(result.error)
            });
        }

        if (result.data.body !== undefined) {
            req.body = result.data.body;
        }
        if (result.data.params !== undefined) {
            Object.assign(req.params, result.data.params);
        }
        if (result.data.query !== undefined) {
            Object.assign(req.query, result.data.query);
        }

        next();
    };
};