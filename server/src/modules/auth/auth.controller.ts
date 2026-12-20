import type { Request, Response } from "express";
import {
    handleForgotPassword,
    handleResendOtp,
    handleResetPassword,
    handleUserLogin,
    handleUserReactivate,
    handleUserRegister,
    handleVerifyEmail,
    type AuthResponse
} from "./auth.service";
import type {
    ForgotPasswordInput,
    LoginInput,
    RegisterInput,
    ResendOtpInput,
    ResetPasswordInput,
    VerifyEmailInput
} from "./auth.validation";
import { googleOAuthClient } from "../../shared/config/googleOAuth";

type TypedRequest<TBody> = Request<unknown, unknown, TBody>;

const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

const sendAuthResponse = (
    res: Response,
    statusCode: number,
    { user, accessToken, refreshToken }: AuthResponse
) => {
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: REFRESH_COOKIE_MAX_AGE,
        path: "/"
    });

    return res.status(statusCode).json({
        success: true,
        user,
        accessToken
    });
};

export const registerController = async (
    req: TypedRequest<RegisterInput>,
    res: Response
) => {
    const data = await handleUserRegister(req.body);

    return res.status(201).json({
        success: true,
        ...data
    });
};

export const loginController = async (
    req: TypedRequest<LoginInput>,
    res: Response
) => {
    const data = await handleUserLogin(req.body);
    return sendAuthResponse(res, 200, data);
};

export const reactivateController = async (
    req: TypedRequest<LoginInput>,
    res: Response
) => {
    const data = await handleUserReactivate(req.body);
    return sendAuthResponse(res, 200, data);
};

export const verifyEmailController = async (
    req: TypedRequest<VerifyEmailInput>,
    res: Response
) => {
    const { email, otp } = req.body;
    const data = await handleVerifyEmail(email, otp);
    return sendAuthResponse(res, 200, data);
};

export const resendOtpController = async (
    req: TypedRequest<ResendOtpInput>,
    res: Response
) => {
    const { email } = req.body;
    const data = await handleResendOtp(email);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const forgotPasswordController = async (
    req: TypedRequest<ForgotPasswordInput>,
    res: Response
) => {
    const { email } = req.body;
    const data = await handleForgotPassword(email);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const resetPasswordController = async (
    req: TypedRequest<ResetPasswordInput>,
    res: Response
) => {
    const data = await handleResetPassword(req.body);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const handleGoogleLogin = (
    req: Request,
    res: Response
) => {
    const url = googleOAuthClient.generateAuthUrl({
        access_type: "online",
        scope: [
            "openid",
            "email",
            "profile"
        ]
    });

    res.redirect(url);
};