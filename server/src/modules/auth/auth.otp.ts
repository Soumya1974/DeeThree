import crypto from "crypto";
import redisClient from "../../shared/redis/redis";

const OTP_TTL = 300;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN = 60;

const OTP_SECRET = process.env.OTP_SECRET;

if (!OTP_SECRET) {
    throw new Error("OTP_SECRET is missing");
}

// Generate a cryptographically secure six-digit OTP.
export const generateOtp = (): string => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Normalize email before generating Redis keys.
const normalizeEmail = (email: string): string => {
    return email.trim().toLowerCase();
};

// Hash email so raw email addresses are not exposed in Redis keys.
const getEmailKey = (email: string): string => {
    return crypto
        .createHash("sha256")
        .update(normalizeEmail(email))
        .digest("hex");
};

// Store a keyed hash of the OTP.
const hashOtp = (otp: string): string => {
    return crypto
        .createHmac("sha256", OTP_SECRET!)
        .update(otp)
        .digest("hex");
};

// Atomically create OTP and resend cooldown.
const STORE_OTP_SCRIPT = `
    if redis.call("EXISTS", KEYS[2]) == 1 then
        return 0
    end

    redis.call("HSET", KEYS[1],
        "hash", ARGV[1],
        "attempts", 0
    )

    redis.call("EXPIRE", KEYS[1], ARGV[2])

    redis.call("SET", KEYS[2], "1",
        "EX", ARGV[3]
    )

    return 1
`;

export type OtpPurpose = "verify_email" | "password_reset";

// Build namespaced Redis keys so verification and password-reset OTPs never collide.
const getOtpKeys = (email: string, purpose: OtpPurpose = "verify_email") => {
    const emailKey = getEmailKey(email);
    const prefix =
        purpose === "verify_email" ? "auth:otp" : `auth:otp:${purpose}`;

    return {
        otpKey: `${prefix}:${emailKey}`,
        cooldownKey: `${prefix}:cooldown:${emailKey}`
    };
};

// Store OTP in Redis.
export const storeOtp = async (
    email: string,
    otp: string,
    purpose: OtpPurpose = "verify_email"
): Promise<boolean> => {
    const { otpKey, cooldownKey } = getOtpKeys(email, purpose);

    const result = await redisClient.eval(
        STORE_OTP_SCRIPT,
        2,
        otpKey,
        cooldownKey,
        hashOtp(otp),
        OTP_TTL,
        RESEND_COOLDOWN
    );

    return result === 1;
};

// Atomically verify and consume OTP.
const VERIFY_OTP_SCRIPT = `
    local storedHash = redis.call("HGET", KEYS[1], "hash")

    if not storedHash then
        return -1
    end

    local attempts = redis.call("HINCRBY", KEYS[1], "attempts", 1)

    if storedHash == ARGV[1] then
        redis.call("DEL", KEYS[1])
        return 1
    end

    if attempts >= tonumber(ARGV[2]) then
        redis.call("DEL", KEYS[1])
        return -2
    end

    return 0
`;

export type OtpVerificationResult =
    | "valid"
    | "invalid"
    | "expired"
    | "attempts_exceeded";

export const verifyOtp = async (
    email: string,
    submittedOtp: string,
    purpose: OtpPurpose = "verify_email"
): Promise<OtpVerificationResult> => {
    if (!/^\d{6}$/.test(submittedOtp)) {
        return "invalid";
    }

    const { otpKey } = getOtpKeys(email, purpose);

    const result = await redisClient.eval(
        VERIFY_OTP_SCRIPT,
        1,
        otpKey,
        hashOtp(submittedOtp),
        OTP_MAX_ATTEMPTS
    );

    switch (result) {
        case 1:
            return "valid";

        case 0:
            return "invalid";

        case -2:
            return "attempts_exceeded";

        default:
            return "expired";
    }
};

// Atomically remove OTP and cooldown only if the stored hash matches this OTP.
const CLEAR_OTP_IF_MATCHES_SCRIPT = `
    local storedHash = redis.call("HGET", KEYS[1], "hash")

    if storedHash == ARGV[1] then
        redis.call("DEL", KEYS[1], KEYS[2])
        return 1
    end

    return 0
`;

// Roll back OTP and cooldown on delivery failure without deleting a newer OTP.
export const clearOtpIfMatches = async (
    email: string,
    otp: string,
    purpose: OtpPurpose = "verify_email"
): Promise<boolean> => {
    const { otpKey, cooldownKey } = getOtpKeys(email, purpose);

    const result = await redisClient.eval(
        CLEAR_OTP_IF_MATCHES_SCRIPT,
        2,
        otpKey,
        cooldownKey,
        hashOtp(otp)
    );

    return result === 1;
};
