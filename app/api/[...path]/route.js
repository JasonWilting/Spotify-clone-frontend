export const dynamic = "force-dynamic";

async function proxy(request) {
  const incoming = new URL(request.url);
  const origin = request.headers.get("origin");
  if (origin) {
    let browserOrigin;
    try {
      browserOrigin = new URL(origin);
    } catch {
      return Response.json({ message: "Ongeldige websiteherkomst." }, { status: 403 });
    }
    if (!["http:", "https:"].includes(browserOrigin.protocol)
        || browserOrigin.host !== request.headers.get("host")) {
      return Response.json({ message: "Deze website heeft geen toegang." }, { status: 403 });
    }
  }
  const upstream = new URL(incoming.pathname + incoming.search,
    process.env.BACKEND_URL || "http://localhost:8080");
  const headers = new Headers();
  // The proxy checks the browser origin before making the internal server request.
  for (const name of ["content-type", "cookie", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(35000),
    });
    const outgoing = new Headers({ "Cache-Control": "no-store" });
    const contentType = response.headers.get("content-type");
    if (contentType) outgoing.set("Content-Type", contentType);
    for (const cookie of response.headers.getSetCookie()) outgoing.append("Set-Cookie", cookie);
    const body = response.status === 204 || request.method === "HEAD" ? null : await response.arrayBuffer();
    return new Response(body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ message: "De backend is niet bereikbaar." }, { status: 502 });
  }
}

export { proxy as GET, proxy as HEAD, proxy as POST, proxy as PUT, proxy as DELETE };
