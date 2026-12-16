export interface User {
    id: string;
    name: string;
    email: string;
    password_hash: string;
    is_verified: boolean;
    is_active: boolean;
    created_at: Date;
    updated_at: Date;
}

export interface RegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface LoginInput {
    email: string;
    password: string;
}