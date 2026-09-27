import { NextResponse } from "next/server";

export function proxy(request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  const apex = host === "pathandroam.com";
  const trailingSlash = url.pathname !== "/" && url.pathname.endsWith("/");

  if (!apex && !trailingSlash) return NextResponse.next();

  if (apex || host === "www.pathandroam.com") {
    url.protocol = "https:";
    url.hostname = "www.pathandroam.com";
    url.port = "";
  }
  if (trailingSlash) url.pathname = url.pathname.replace(/\/+$/, "");

  return NextResponse.redirect(url, 308);
}
