import type { Request, Response } from "express";
import {
    handleForgotPassword,
    handleGoogleCallback,
    handleRefreshToken,
    handleResendOtp,
    handleResetPassword,
    handleUserLogin,
    handleUserLogout,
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
import { CodeChallengeMethod } from "google-auth-library";
import { googleOAuthClient } from "../../shared/config/googleOAuth";
import { storeOAuthData } from "../../utils/oauthStore";
import { generateCodeChallenge, generateCodeVerifier, generateOAuthState } from "../../utils/pkce";
import type { GoogleCallbackQuery } from "./auth.types";
import { AppError } from "../../shared/errors/AppError";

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

export const googleLoginController = async (
    req: Request,
    res: Response
) => {
    const state = generateOAuthState();
    const verifier = generateCodeVerifier();
    const challenge = generateCodeChallenge(verifier);

    await storeOAuthData(state, verifier);

    res.cookie("google_oauth_state", state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 5 * 60 * 1000,
        path: "/api/auth/google/callback"
    });

    const url = googleOAuthClient.generateAuthUrl({
        access_type: "online",
        scope: ["openid", "email", "profile"],
        state,
        code_challenge: challenge,
        code_challenge_method: CodeChallengeMethod.S256
    });

    res.redirect(url);
};

export const googleCallbackController = async (
    req: Request<{}, {}, {}, GoogleCallbackQuery>,
    res: Response
) => {
    const { code, state, error } = req.query;
    const cookieState =
        typeof req.cookies?.google_oauth_state === "string"
            ? req.cookies.google_oauth_state
            : undefined;

    res.clearCookie("google_oauth_state", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/auth/google/callback"
    });

    if (error) {
        throw new AppError(400, "Google authentication failed or was cancelled");
    }

    const data = await handleGoogleCallback({ code, state, cookieState });
    return sendAuthResponse(res, 200, data);
};

export const logoutController = async (req: Request, res: Response) => {
    const refreshToken =
        typeof req.cookies?.refreshToken === "string"
            ? req.cookies.refreshToken
            : undefined;

    const data = await handleUserLogout(refreshToken);

    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const refreshTokenController = async (req: Request, res: Response) => {
    const refreshToken =
        typeof req.cookies?.refreshToken === "string"
            ? req.cookies.refreshToken
            : undefined;

    const data = await handleRefreshToken(refreshToken);
    return sendAuthResponse(res, 200, data);
};