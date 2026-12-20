import redisClient from "../shared/redis/redis";

const getOAuthKey = (state: string) => `oauth:google:${state}`;

export const storeOAuthData = async (
    state: string,
    verifier: string
): Promise<void> => {
    
    await redisClient.set(
        getOAuthKey(state),
        verifier,
        "EX",
        300,
        "NX"
    );
};

export const consumeOAuthData = async (
    state: string
): Promise<string | null> => {

    const script = `
        local value = redis.call("GET", KEYS[1])
        if value then
            redis.call("DEL", KEYS[1])
        end
        return value
    `;

    return await redisClient.eval(
        script,
        1,
        getOAuthKey(state)
    ) as string | null;
};
