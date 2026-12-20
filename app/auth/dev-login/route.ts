import { NextRequest, NextResponse } from "next/server";
import { exchangeLocalDevLogin } from "../../../lib/server/backend";
import { privateResponse } from "../../../lib/server/http";
import { cookieOptions, sealSession, SESSION_COOKIE } from "../../../lib/server/session";

export async function POST(request: NextRequest) {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.LOCAL_DEV_LOGIN_ENABLED !== "true" ||
    request.nextUrl.hostname !== "localhost"
  ) {
    return privateResponse(new NextResponse(null, { status: 404 }));
  }
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return privateResponse(new NextResponse(null, { status: 403 }));
  }
  try {
    const session = await exchangeLocalDevLogin();
    const response = NextResponse.redirect(new URL("/workspaces", request.url), 303);
    response.cookies.set(SESSION_COOKIE, sealSession(session), cookieOptions());
    return privateResponse(response);
  } catch {
    return privateResponse(
      NextResponse.redirect(new URL("/login?error=dev", request.url), 303),
    );
  }
}
