import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
    confirmAvatarUpload,
    confirmBannerUpload,
    deleteAvatarContoller,
    deleteBannerContoller,
    getAvatarUploadPresignedUrlController,
    getBannerUploadPresignedUrlController,
    getMyProfileController,
    getProfileByUsernameController,
    updateProfileController
} from "./profile.controller";
import {
    avatarUploadSchema,
    bannerUploadSchema,
    checkUsernameSchema,
    confirmAvatarUploadSchema,
    confirmBannerUploadSchema,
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
    prefix: "profile_uploadavatar",
    windowSeconds: 60,
    maxRequests: 5
})

const avatarDeleteRateLimiter = createRateLimiter({
    prefix: "profile_deleteavatar",
    windowSeconds: 60,
    maxRequests: 5
})

const avatarConfirmRateLimiter = createRateLimiter({
    prefix: "profile_confirmavatar",
    windowSeconds: 60,
    maxRequests: 5
});

const bannerUploadRateLimiter = createRateLimiter({
    prefix: "profile_uploadbanner",
    windowSeconds: 60,
    maxRequests: 5
})

const bannerDeleteRateLimiter = createRateLimiter({
    prefix: "profile_deletebanner",
    windowSeconds: 60,
    maxRequests: 5
})

const bannerConfirmRateLimiter = createRateLimiter({
    prefix: "profile_confirmbanner",
    windowSeconds: 60,
    maxRequests: 5
});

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

profileRouter.delete(
    "/profiles/avatar/delete",
    requireAuth,
    avatarDeleteRateLimiter,
    deleteAvatarContoller
);

profileRouter.post(
    "/profiles/avatar/confirm",
    requireAuth,
    avatarConfirmRateLimiter,
    validate(confirmAvatarUploadSchema),
    confirmAvatarUpload
);

profileRouter.post(
    "/profiles/banner/presigned-url",
    requireAuth,
    bannerUploadRateLimiter,
    validate(bannerUploadSchema),
    getBannerUploadPresignedUrlController
);

profileRouter.delete(
    "/profiles/banner/delete",
    requireAuth,
    bannerDeleteRateLimiter,
    deleteBannerContoller
);

profileRouter.post(
    "/profiles/banner/confirm",
    requireAuth,
    bannerConfirmRateLimiter,
    validate(confirmBannerUploadSchema),
    confirmBannerUpload
);

export default profileRouter;
