// lib/redis.js
import Redis from "ioredis";

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: process.env.REDIS_PORT,
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
});

redis.on("connect", () => {
  console.log("✅ Conectado a Redis Cloud");
});

redis.on("error", (err) => {
  console.error("❌ Error de Redis:", err);
});

export default redis;
