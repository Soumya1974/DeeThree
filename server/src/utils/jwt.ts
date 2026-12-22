import jwt from "jsonwebtoken";

const ACCESS_SECRET = process.env.ACCESS_SECRET!;
const REFRESH_SECRET = process.env.REFRESH_SECRET!;

export interface AccessTokenPayload {
    id: string;
    username: string;
    email: string;
    isVerified: boolean;
}

export interface RefreshTokenPayload {
    userId: string;
}

export const generateAccessToken = (payload: AccessTokenPayload): string => {
    return jwt.sign(
        {
            id: payload.id,
            username: payload.username,
            email: payload.email,
            isVerified: payload.isVerified
        },
        ACCESS_SECRET,
        { expiresIn: "15m" }
    );
};

export const generateRefreshToken = (userId: string): string => {
    return jwt.sign(
        { userId },
        REFRESH_SECRET,
        { expiresIn: "7d" }
    );
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
    return jwt.verify(token, ACCESS_SECRET) as AccessTokenPayload;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
    return jwt.verify(token, REFRESH_SECRET) as RefreshTokenPayload;
};
