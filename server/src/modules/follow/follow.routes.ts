import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
    followUserController,
    getFollowersController,
    getFollowingController,
    unfollowUserController
} from "./follow.controller";
import { followListSchema, followParamsSchema } from "./follow.validation";

const followRouter: Router = Router();

const followRateLimiter = createRateLimiter({
    prefix: "follow",
    windowSeconds: 60,
    maxRequests: 30
});

followRouter.post(
    "/follows/:userId",
    requireAuth,
    followRateLimiter,
    validate(followParamsSchema),
    followUserController
);

followRouter.delete(
    "/follows/:userId",
    requireAuth,
    followRateLimiter,
    validate(followParamsSchema),
    unfollowUserController
);

followRouter.get(
    "/follows/:userId/followers",
    validate(followListSchema),
    getFollowersController
);

followRouter.get(
    "/follows/:userId/following",
    validate(followListSchema),
    getFollowingController
);

export default followRouter;
