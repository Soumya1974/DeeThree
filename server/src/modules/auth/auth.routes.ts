import { Router } from "express";
import { validate } from "../../middlewares/validate.middleware";
import { createRateLimiter } from "../../middlewares/rateLimit.middleware";
import {
    forgotPasswordController,
    googleCallbackController,
    googleLoginController,
    loginController,
    logoutController,
    reactivateController,
    refreshTokenController,
    registerController,
    resendOtpController,
    resetPasswordController,
    verifyEmailController
} from "./auth.controller";
import {
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resendOtpSchema,
    resetPasswordSchema,
    verifyEmailSchema
} from "./auth.validation";

const authRouter: Router = Router();

const authRateLimiter = createRateLimiter({
    prefix: "auth",
    windowSeconds: 15 * 60,
    maxRequests: 20
});

const forgotPasswordRateLimiter = createRateLimiter({
    prefix: "forgot_password",
    windowSeconds: 15 * 60,
    maxRequests: 5
});

const resetPasswordRateLimiter = createRateLimiter({
    prefix: "reset_password",
    windowSeconds: 15 * 60,
    maxRequests: 10
});

authRouter.post(
    "/auth/register",
    authRateLimiter,
    validate(registerSchema),
    registerController
);

authRouter.post(
    "/auth/login",
    authRateLimiter,
    validate(loginSchema),
    loginController
);

authRouter.post(
    "/auth/reactivate",
    authRateLimiter,
    validate(loginSchema),
    reactivateController
);

authRouter.post(
    "/auth/verify-email",
    authRateLimiter,
    validate(verifyEmailSchema),
    verifyEmailController
);

authRouter.post(
    "/auth/resend-otp",
    forgotPasswordRateLimiter,
    validate(resendOtpSchema),
    resendOtpController
);

authRouter.post(
    "/auth/forgot-password",
    forgotPasswordRateLimiter,
    validate(forgotPasswordSchema),
    forgotPasswordController
);

authRouter.post(
    "/auth/reset-password",
    resetPasswordRateLimiter,
    validate(resetPasswordSchema),
    resetPasswordController
);

authRouter.post(
    "/auth/refresh",
    authRateLimiter,
    refreshTokenController
);

authRouter.post(
    "/auth/logout",
    authRateLimiter,
    logoutController
);

authRouter.get(
    "/auth/google",
    authRateLimiter,
    googleLoginController
);

authRouter.get(
    "/auth/google/callback",
    authRateLimiter,
    googleCallbackController
);

export default authRouter;
