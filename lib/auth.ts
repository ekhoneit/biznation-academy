import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { db } from "./db";
import { env } from "./env";

const create = () =>
  betterAuth({
    appName: "Biznation Academy",
    baseURL: env.appUrl,
    secret: env.authSecret,
    trustedOrigins: [env.appUrl],
    database: prismaAdapter(db(), { provider: "postgresql" }),
    // Bahire theke account khola bondho. Admin sudhu "npm run setup" diye toiri hoy.
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12, maxPasswordLength: 128 },
    session: { expiresIn: 60 * 60 * 24 * 3, updateAge: 60 * 60 * 12 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 900, max: 5 },
        "/two-factor/*": { window: 900, max: 8 },
        "/change-password": { window: 900, max: 5 },
      },
    },
    advanced: {
      cookiePrefix: "academy",
      useSecureCookies: env.appUrl.startsWith("https://"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "strict" },
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
    telemetry: { enabled: false },
    plugins: [twoFactor({ issuer: "Biznation Academy" }), nextCookies()],
  });

let instance: ReturnType<typeof create> | undefined;
export const auth = () => (instance ??= create());
