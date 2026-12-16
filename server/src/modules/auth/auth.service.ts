import bcrypt from "bcrypt";
import { generateAccessToken, generateRefreshToken } from "../../utils/jwt";
import { createUser, findUserByEmail, reactivateUser, updateUserPassword, verifyUserEmail } from "./auth.repository";
import { AppError } from "../../shared/errors/AppError";
import type { GetUser, LoginInput, RegisterInput, ResetPasswordInput, User } from "./auth.types";
import { clearOtpIfMatches, generateOtp, storeOtp, verifyOtp } from "./auth.otp";
import { sendVerificationEmail } from "../../services/email.service";

const SALT_ROUNDS = 10;

export interface AuthResponse {
    user: GetUser;
    accessToken: string;
    refreshToken: string;
}

export interface RegisterResponse {
    message: string;
    email: string;
}

const buildAuthResponse = (user: GetUser): AuthResponse => ({
    user: {
        id: user.id,
        name: user.name,
        email: user.email
    },
    accessToken: generateAccessToken(user.id),
    refreshToken: generateRefreshToken(user.id)
});

const verifyUserCredentials = async (
    email: string,
    password: string
): Promise<User> => {
    const user = await findUserByEmail(email);

    if (!user || !user.password_hash) {
        throw new AppError(401, "Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
        throw new AppError(401, "Invalid email or password");
    }

    return user;
};

const issueAndSendVerificationOtp = async (email: string): Promise<void> => {
    const otp = generateOtp();
    const stored = await storeOtp(email, otp);

    if (!stored) {
        throw new AppError(429, "Please wait before requesting another OTP");
    }

    try {
        await sendVerificationEmail(email, otp);
    } catch (error) {
        await clearOtpIfMatches(email, otp);
        throw error;
    }
};

export const handleUserRegister = async ({
    name,
    email,
    password
}: RegisterInput): Promise<RegisterResponse> => {

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
        throw new AppError(409, "Email is already registered");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    await createUser(name, normalizedEmail, passwordHash);

    await issueAndSendVerificationOtp(normalizedEmail);

    return {
        message: "Verification OTP sent successfully",
        email: normalizedEmail
    };
};

export const handleResendOtp = async (
    email: string
): Promise<RegisterResponse> => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
        throw new AppError(404, "User not found");
    }

    if (user.email_verified_at) {
        throw new AppError(400, "Email already verified");
    }

    await issueAndSendVerificationOtp(normalizedEmail);

    return {
        message: "Verification OTP sent successfully",
        email: normalizedEmail
    };
};

export const handleUserLogin = async ({
    email,
    password
}: LoginInput): Promise<AuthResponse> => {
    const user = await verifyUserCredentials(email, password);

    if (!user.email_verified_at) {
        throw new AppError(403, "Please verify your email");
    }
    
    return buildAuthResponse(user);
};

export const handleUserReactivate = async ({
    email,
    password
}: LoginInput): Promise<AuthResponse> => {
    const user = await verifyUserCredentials(email, password);

    if (!user.email_verified_at) {
        throw new AppError(403, "Please verify your email");
    }

    if (user.is_active) {
        throw new AppError(400, "Account is already active");
    }

    await reactivateUser(user.id);

    return buildAuthResponse(user);
};

const assertValidOtp = async (email: string, otp: string): Promise<void> => {
    const otpStatus = await verifyOtp(email, otp);

    if (otpStatus !== "valid") {
        const errorMessage =
            otpStatus === "attempts_exceeded"
                ? "Too many invalid OTP attempts. Please request a new OTP"
                : "Invalid or expired OTP";
        throw new AppError(400, errorMessage);
    }
};

export const handleVerifyEmail = async (
    email: string,
    otp: string
): Promise<AuthResponse> => {

    const user = await findUserByEmail(email);

    if (!user) {
        throw new AppError(404, "User not found");
    }

    if (user.email_verified_at) {
        throw new AppError(400, "Email already verified");
    }

    await assertValidOtp(email, otp);

    const verifiedUser = await verifyUserEmail(user.id);

    if (!verifiedUser) {
        throw new AppError(400, "Email verification failed");
    }

    return buildAuthResponse(verifiedUser);
};

export const handleResetPassword = async ({
    email,
    otp,
    newPassword
}: ResetPasswordInput): Promise<{ message: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
        throw new AppError(404, "User not found");
    }

    await assertValidOtp(normalizedEmail, otp);

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await updateUserPassword(user.id, passwordHash);

    return {
        message: "Password reset successfully"
    };
};