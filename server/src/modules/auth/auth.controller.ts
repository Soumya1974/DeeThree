import type { Request, Response } from "express";
import {
    handleForgotPassword,
    handleResendOtp,
    handleResetPassword,
    handleUserLogin,
    handleUserReactivate,
    handleUserRegister,
    handleVerifyEmail
} from "./auth.service";
import type {
    ForgotPasswordInput,
    LoginInput,
    RegisterInput,
    ResendOtpInput,
    ResetPasswordInput,
    VerifyEmailInput
} from "./auth.validation";

type TypedRequest<TBody> = Request<unknown, unknown, TBody>;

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

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const reactivateController = async (
    req: TypedRequest<LoginInput>,
    res: Response
) => {
    const data = await handleUserReactivate(req.body);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const verifyEmailController = async (
    req: TypedRequest<VerifyEmailInput>,
    res: Response
) => {
    const { email, otp } = req.body;
    const data = await handleVerifyEmail(email, otp);

    return res.status(200).json({
        success: true,
        ...data
    });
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
