import { NextResponse, type NextRequest } from "next/server";

// Protita page-er jonno notun nonce: injected script browser-e cholbe na.
export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === "development";
  const https = (process.env.APP_URL ?? "").startsWith("https://");
  // Meta Pixel sudhu landing page-e chole, admin-e na
  const meta = request.nextUrl.pathname === "/" ? " https://www.facebook.com https://connect.facebook.net" : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${meta && " https://connect.facebook.net"}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://res.cloudinary.com${meta}`,
    "font-src 'self'",
    `connect-src 'self'${meta}${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    `form-action 'self'${meta}`,
    ...(meta ? [`frame-src 'self'${meta}`] : []),
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  const path = request.nextUrl.pathname;
  if (path.startsWith("/ekhone-admin") || path.startsWith("/api") || path.startsWith("/join") || path.startsWith("/mail-off")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icons/|images/|favicon.png).*)"],
};
