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

export const registerController = async (req: Request, res: Response) => {
    const data = await handleUserRegister(req.body as RegisterInput);

    return res.status(201).json({
        success: true,
        ...data
    });
};

export const loginController = async (req: Request, res: Response) => {
    const data = await handleUserLogin(req.body as LoginInput);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const reactivateController = async (req: Request, res: Response) => {
    const data = await handleUserReactivate(req.body as LoginInput);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const verifyEmailController = async (req: Request, res: Response) => {
    const { email, otp } = req.body as VerifyEmailInput;
    const data = await handleVerifyEmail(email, otp);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const resendOtpController = async (req: Request, res: Response) => {
    const { email } = req.body as ResendOtpInput;
    const data = await handleResendOtp(email);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const forgotPasswordController = async (req: Request, res: Response) => {
    const { email } = req.body as ForgotPasswordInput;
    const data = await handleForgotPassword(email);

    return res.status(200).json({
        success: true,
        ...data
    });
};

export const resetPasswordController = async (req: Request, res: Response) => {
    const data = await handleResetPassword(req.body as ResetPasswordInput);

    return res.status(200).json({
        success: true,
        ...data
    });
};
