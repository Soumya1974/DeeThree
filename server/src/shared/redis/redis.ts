import Redis from "ioredis";

const redisClient = new Redis(
    process.env.REDIS_URL!,
    {
        lazyConnect: true,
        maxRetriesPerRequest: 3
    }
);

redisClient.on("error", (error) => {
    console.error("Redis connection error:", error);
});

export const connectRedis = async () => {
    if (redisClient.status === "wait") {
        await redisClient.connect();
    }
};

export default redisClient;
