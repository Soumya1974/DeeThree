import { z } from "zod";

const emailField = z.string().trim().toLowerCase().email().max(255);
const passwordField = z.string().min(8).max(72);
const otpField = z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits");

const usernameField = z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(
        /^[a-zA-Z0-9_]{3,30}$/,
        "Username must be 3-30 characters and contain only letters, numbers, and underscores"
    );

export const registerSchema = z.object({
    body: z.object({
        username: usernameField,
        email: emailField,
        password: passwordField
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: emailField,
        password: passwordField
    })
});

export const verifyEmailSchema = z.object({
    body: z.object({
        email: emailField,
        otp: otpField
    })
});

export const resendOtpSchema = z.object({
    body: z.object({
        email: emailField
    })
});

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: emailField
    })
});

export const resetPasswordSchema = z.object({
    body: z.object({
        email: emailField,
        otp: otpField,
        newPassword: passwordField
    })
});

export type RegisterInput = z.infer<typeof registerSchema>["body"];
export type LoginInput = z.infer<typeof loginSchema>["body"];
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>["body"];
export type ResendOtpInput = z.infer<typeof resendOtpSchema>["body"];
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>["body"];
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>["body"];
