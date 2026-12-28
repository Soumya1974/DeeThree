import { Router } from "express"
import { requireAuth } from "../../middlewares/auth.middleware"
import { createRateLimiter } from "../../middlewares/rateLimit.middleware"
import { validate } from "../../middlewares/validate.middleware"
import { animationUploadSchema } from "./animation.validation";
import { getAnimationUploadPresignedUrlController } from "./animation.controller";

const animationRouter: Router = Router();

const animationUploadRateLimiter = createRateLimiter({
    prefix: "animation_uploadanimation",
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

