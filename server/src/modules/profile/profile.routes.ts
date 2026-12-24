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

const profileGetMeRateLimiter = createRateLimiter({
    prefix: "profile_get",
    windowSeconds: 60,
    maxRequests: 100
})

const profileGetUserRateLimiter = createRateLimiter({
    prefix: "profile_get",
    windowSeconds: 60,
    maxRequests: 60
})

const avatarUploadRateLimiter = createRateLimiter({
    prefix: "profile_get",
    windowSeconds: 60,
    maxRequests: 60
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

// profileRouter.post(
//     "/avatar/presigned-url",
//     requireAuth,
//     avatarUploadRateLimiter,
//     validateAvatarUpload,
//     getAvatarPresignedUrl
// );

export default profileRouter;
