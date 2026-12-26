import "server-only";

function need(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} env-e nai. "npm run setup" chalan.`);
  return value;
}

export const env = {
  get databaseUrl() { return need("DATABASE_URL"); },
  get redisUrl() { return process.env.REDIS_URL; },
  get authSecret() { return need("BETTER_AUTH_SECRET"); },
  get encryptionKey() { return need("ENCRYPTION_KEY"); },
  get cloudinary() {
    const cloud = process.env.CLOUDINARY_CLOUD_NAME, preset = process.env.CLOUDINARY_UPLOAD_PRESET;
    return cloud && preset ? { cloud, preset } : null;
  },
  get appUrl() {
    return process.env.NODE_ENV === "development" ? "http://localhost:3000" : new URL(need("APP_URL")).origin;
  },
};
