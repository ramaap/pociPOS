import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|favicon.png|icon.png|icon-192.png|icon-512.png|logo.jpg|logo.png|logo-poci.jpg|logo-struk.png|manifest.json|images/|platforms/|gate|api/gate).*)",
  ],
};

async function computeExpectedToken(secret: string, key: string): Promise<string> {
  const enc = new TextEncoder();
  const keyData = enc.encode(key);
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(secret));
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

function unauthorizedResponse(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Sesi akses gerbang habis. Silakan verifikasi ulang di halaman Gate." },
      { status: 401 }
    );
  }
  const url = request.nextUrl.clone();
  url.pathname = "/gate";
  return NextResponse.redirect(url);
}

export async function middleware(request: NextRequest) {
  const gateToken = request.cookies.get("gate_token")?.value;
  const gateSecret = process.env.GATE_SECRET || "tehpoci2024";
  const signKey = process.env.GATE_SIGN_KEY || "c8f4a1b9e2d7e5f3a6b8c1d4e7f9a2b5";

  if (!gateToken) {
    return unauthorizedResponse(request);
  }

  try {
    const expectedToken = await computeExpectedToken(gateSecret, signKey);
    if (!timingSafeEqualStr(gateToken, expectedToken)) {
      return unauthorizedResponse(request);
    }
  } catch {
    return unauthorizedResponse(request);
  }

  return NextResponse.next();
}
