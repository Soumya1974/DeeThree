import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
    getMyProfileController,
    getProfileByUsernameController,
    updateProfileController
} from "./profile.controller";
import {
    checkUsernameSchema,
    updateProfileSchema
} from "./profile.validation";

const profileRouter: Router = Router();

const profileUpdateRateLimiter = createRateLimiter({
    prefix: "profile_update",
    windowSeconds: 60,
    maxRequests: 20
});

profileRouter.get("/profiles/me", requireAuth, getMyProfileController);

profileRouter.patch(
    "/profiles/me",
    requireAuth,
    profileUpdateRateLimiter,
    validate(updateProfileSchema),
    updateProfileController
);

profileRouter.get(
    "/profiles/:username",
    validate(checkUsernameSchema),
    getProfileByUsernameController
);

export default profileRouter;
