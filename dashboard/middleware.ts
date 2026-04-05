import { NextRequest, NextResponse } from "next/server";

const PASSWORD = process.env.DASHBOARD_PASSWORD || "";
const COOKIE = "dash_auth";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Always allow the login page and its POST handler
  if (pathname === "/login") return NextResponse.next();

  // Check auth cookie
  const cookie = req.cookies.get(COOKIE);
  if (!cookie || cookie.value !== PASSWORD) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|api/).*)"],
};
