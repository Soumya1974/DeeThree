import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
    getAvatarUploadPresignedUrlController,
    getMyProfileController,
    getProfileByUsernameController,
    updateProfileController
} from "./profile.controller";
import {
    avatarUploadSchema,
    checkUsernameSchema,
    updateProfileSchema
} from "./profile.validation";

const profileRouter: Router = Router();

const profileUpdateRateLimiter = createRateLimiter({
    prefix: "profile_update",
    windowSeconds: 60,
    maxRequests: 20
});

const profileGetMeRateLimiter = createRateLimiter({
    prefix: "profile_getme",
    windowSeconds: 60,
    maxRequests: 100
})

const profileGetUserRateLimiter = createRateLimiter({
    prefix: "profile_getuser",
    windowSeconds: 60,
    maxRequests: 60
})

const avatarUploadRateLimiter = createRateLimiter({
    prefix: "profile_avatar",
    windowSeconds: 60,
    maxRequests: 5
})

profileRouter.get(
    "/profiles/me",
    requireAuth,
    profileGetMeRateLimiter,
    getMyProfileController
);

profileRouter.patch(
    "/profiles/me",
    requireAuth,
    profileUpdateRateLimiter,
    validate(updateProfileSchema),
    updateProfileController
);

profileRouter.get(
    "/profiles/:username",
    profileGetUserRateLimiter,
    validate(checkUsernameSchema),
    getProfileByUsernameController
);

profileRouter.post(
    "/profiles/avatar/presigned-url",
    requireAuth,
    avatarUploadRateLimiter,
    validate(avatarUploadSchema),
    getAvatarUploadPresignedUrlController
);

export default profileRouter;
