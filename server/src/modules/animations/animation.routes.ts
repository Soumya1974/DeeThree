import { Router } from "express"
import { requireAuth } from "../../middlewares/auth.middleware"
import { createRateLimiter } from "../../middlewares/rateLimit.middleware"
import { validate } from "../../middlewares/validate.middleware"
import { animationUploadSchema, confirmAnimationUploadSchema } from "./animation.validation";
import { confirmAnimationUpload, getAnimationUploadPresignedUrlController } from "./animation.controller";

const animationRouter: Router = Router();

const animationUploadRateLimiter = createRateLimiter({
    prefix: "animation_uploadanimation",
    windowSeconds: 60,
    maxRequests: 5
})

const animationConfirmRateLimiter = createRateLimiter({
    prefix: "animation_confirmupload",
    windowSeconds: 60,
    maxRequests: 5
})

animationRouter.post(
    "/animations/upload/presigned-url",
    requireAuth,
    animationUploadRateLimiter,
    validate(animationUploadSchema),
    getAnimationUploadPresignedUrlController
)

animationRouter.post(
    "/animations/upload/confirm",
    requireAuth,
    animationConfirmRateLimiter,
    validate(confirmAnimationUploadSchema),
    confirmAnimationUpload
);

