import { NextRequest, NextResponse } from "next/server";
import { getSession } from "./lib/auth/auth";

export default async function proxy(request: NextRequest) {
  const session = await getSession();
  const isDashboard = request.nextUrl.pathname.startsWith("/dashboard");

  if (isDashboard && !session?.user) {
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  if (!isDashboard && session?.user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

// Only run on the pages that depend on being signed in or out
export const config = {
  matcher: ["/sign-in", "/sign-up", "/dashboard/:path*"],
};
