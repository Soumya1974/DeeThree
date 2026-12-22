export interface User {
    id: string;
    email: string;
    username: string;
    password_hash: string | null;
    google_id: string | null;
    email_verified_at: Date | null;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface GetUser {
    id: string;
    email: string;
    username: string;
}

export interface VerifiedUser {
    id: string;
    email: string;
    username: string;
    email_verified_at: Date;
}

export interface RegisterInput {
    username: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}

export interface ResetPasswordInput {
    email: string;
    otp: string;
    newPassword: string;
}

export interface GoogleCallbackQuery {
    code?: string;
    state?: string;
    error?: string;
}

export interface GoogleCallbackInput {
    code?: string;
    state?: string;
    cookieState?: string;
}
