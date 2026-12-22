import { z } from "zod";

export const followParamsSchema = z.object({
    params: z.object({
        userId: z.string().uuid("Invalid user ID")
    })
});

export const followListSchema = z.object({
    params: z.object({
        userId: z.string().uuid("Invalid user ID")
    }),
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(20)
    })
});

export type FollowParamsInput = z.infer<typeof followParamsSchema>["params"];
export type FollowListQueryInput = z.infer<typeof followListSchema>["query"];
