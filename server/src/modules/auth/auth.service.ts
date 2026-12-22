import crypto from "crypto";
import bcrypt from "bcrypt";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../../utils/jwt";
import {
    createUserWithProfile,
    deleteAllUserRefreshTokens,
    findActiveRefreshTokensByUserId,
    findOrCreateGoogleUser,
    findUserByEmail,
    findUserById,
    isUsernameTaken,
    reactivateUser,
    resetUserPasswordAndRevokeTokens,
    rotateRefreshToken,
    saveRefreshToken,
    verifyUserEmail
} from "./auth.repository";
import { AppError } from "../../shared/errors/AppError";
import type { GetUser, GoogleCallbackInput, LoginInput, RegisterInput, ResetPasswordInput, User } from "./auth.types";
import { clearOtpIfMatches, generateOtp, storeOtp, verifyOtp, type OtpPurpose } from "./auth.otp";
import { sendPasswordResetEmail, sendVerificationEmail } from "../../services/email.service";
import { googleOAuthClient } from "../../shared/config/googleOAuth";
import { consumeOAuthData } from "../../utils/oauthStore";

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

const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Pre-hash with SHA-256 so bcrypt's 72-byte limit never truncates the JWT.
const preHashToken = (token: string): string => {
    return crypto.createHash("sha256").update(token).digest("hex");
};

const buildAuthResponse = async (
    user: Pick<User, "id" | "email" | "username" | "email_verified_at">
): Promise<AuthResponse> => {
    const isVerified = Boolean(user.email_verified_at);
    const refreshToken = generateRefreshToken(user.id);
    const tokenHash = await bcrypt.hash(preHashToken(refreshToken), SALT_ROUNDS);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    await saveRefreshToken(user.id, tokenHash, expiresAt);

    return {
        user: {
            id: user.id,
            email: user.email,
            username: user.username
        },
        accessToken: generateAccessToken({
            id: user.id,
            username: user.username,
            email: user.email,
            isVerified
        }),
        refreshToken
    };
};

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

const issueAndSendOtp = async (
    email: string,
    purpose: OtpPurpose = "verify_email"
): Promise<void> => {
    const otp = generateOtp();
    const stored = await storeOtp(email, otp, purpose);

    if (!stored) {
        throw new AppError(429, "Please wait before requesting another OTP");
    }

    try {
        if (purpose === "password_reset") {
            await sendPasswordResetEmail(email, otp);
        } else {
            await sendVerificationEmail(email, otp);
        }
    } catch (error) {
        await clearOtpIfMatches(email, otp, purpose);
        throw error;
    }
};

export const handleUserRegister = async ({
    username,
    email,
    password
}: RegisterInput): Promise<RegisterResponse> => {

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
        throw new AppError(409, "Email is already registered");
    }

    if (await isUsernameTaken(username)) {
        throw new AppError(409, "Username is already taken");
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    await createUserWithProfile(username, normalizedEmail, passwordHash);

    await issueAndSendOtp(normalizedEmail);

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

    await issueAndSendOtp(normalizedEmail);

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

    return await buildAuthResponse(user);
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

    return await buildAuthResponse(user);
};

const assertValidOtp = async (
    email: string,
    otp: string,
    purpose: OtpPurpose = "verify_email"
): Promise<void> => {
    const otpStatus = await verifyOtp(email, otp, purpose);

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

    return await buildAuthResponse(verifiedUser);
};

export const handleForgotPassword = async (
    email: string
): Promise<{ message: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    const genericResponse = {
        message: "If the account exists, a reset OTP will be sent."
    };

    if (!user || !user.is_active) {
        return genericResponse;
    }

    await issueAndSendOtp(normalizedEmail, "password_reset");

    return genericResponse;
};

export const handleResetPassword = async ({
    email,
    otp,
    newPassword
}: ResetPasswordInput): Promise<{ message: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await findUserByEmail(normalizedEmail);

    if (!user || !user.is_active) {
        throw new AppError(400, "Invalid or expired OTP");
    }

    await assertValidOtp(normalizedEmail, otp, "password_reset");

    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    await resetUserPasswordAndRevokeTokens(user.id, passwordHash);

    return {
        message: "Password reset successfully"
    };
};

const statesMatch = (a: string, b: string): boolean => {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

export const handleGoogleCallback = async ({
    code,
    state,
    cookieState
}: GoogleCallbackInput): Promise<AuthResponse> => {
    if (!code || !state || !cookieState || !statesMatch(state, cookieState)) {
        throw new AppError(400, "Invalid Google OAuth state or code");
    }

    const codeVerifier = await consumeOAuthData(state);
    if (!codeVerifier) {
        throw new AppError(400, "Expired or invalid Google OAuth session");
    }

    const { tokens } = await googleOAuthClient.getToken({
        code,
        codeVerifier,
        redirect_uri: process.env.GOOGLE_CALLBACK_URL
    });

    if (!tokens.id_token) {
        throw new AppError(401, "Google ID token missing");
    }

    const ticket = await googleOAuthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || !payload.email_verified) {
        throw new AppError(401, "Verified Google account email is required");
    }

    const user = await findOrCreateGoogleUser(
        payload.name?.trim() || payload.email.split("@")[0],
        payload.email.trim().toLowerCase(),
        payload.sub
    );

    if (!user.is_active) {
        throw new AppError(403, "Account is deactivated. Please reactivate your account");
    }

    return await buildAuthResponse(user);
};

export const handleUserLogout = async (
    refreshToken?: string
): Promise<{ message: string }> => {
    
    if (!refreshToken) {
        return { message: "Logged out successfully" };
    }

    try {
        const { userId } = verifyRefreshToken(refreshToken);
        await deleteAllUserRefreshTokens(userId);
    } catch {
        // Ignore expired/invalid tokens; cookie will still be cleared.
    }

    return { message: "Logged out successfully" };
};

export const handleRefreshToken = async (
    refreshToken?: string
): Promise<AuthResponse> => {
    if (!refreshToken) {
        throw new AppError(401, "Refresh token missing");
    }

    let userId: string;
    try {
        ({ userId } = verifyRefreshToken(refreshToken));
    } catch {
        throw new AppError(401, "Invalid or expired refresh token");
    }

    const user = await findUserById(userId);
    if (!user || !user.is_active) {
        throw new AppError(401, "Invalid or expired refresh token");
    }

    const digest = preHashToken(refreshToken);
    const activeTokens = await findActiveRefreshTokensByUserId(userId);

    let matchedTokenId: string | null = null;
    for (const row of activeTokens) {
        if (await bcrypt.compare(digest, row.token_hash)) {
            matchedTokenId = row.id;
            break;
        }
    }

    if (!matchedTokenId) {
        throw new AppError(401, "Invalid or expired refresh token");
    }

    const newRefreshToken = generateRefreshToken(user.id);
    const newTokenHash = await bcrypt.hash(preHashToken(newRefreshToken), SALT_ROUNDS);
    const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

    const rotated = await rotateRefreshToken(
        matchedTokenId,
        user.id,
        newTokenHash,
        newExpiresAt
    );

    if (!rotated) {
        throw new AppError(401, "Invalid or expired refresh token");
    }

    return {
        user: {
            id: user.id,
            email: user.email,
            username: user.username
        },
        accessToken: generateAccessToken({
            id: user.id,
            username: user.username,
            email: user.email,
            isVerified: Boolean(user.email_verified_at)
        }),
        refreshToken: newRefreshToken
    };
};