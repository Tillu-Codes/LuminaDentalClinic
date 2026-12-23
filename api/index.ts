import type { IncomingMessage, ServerResponse } from "http";
import { createApiApp } from "../server/_core/app";

// Vercel routes every /api/* request here (see vercel.json). Reusing the same
// Express app keeps health, platform config, OAuth, and tRPC behaviour
// identical to the local Node server.
const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const rawUrl = req.url ?? "/";
  const [path, query] = rawUrl.split("?");
  // Some Vercel rewrites expose the destination path here; restore the
  // original /api/* path so Express routes match.
  if (path === "/api" || path === "/api/index") {
    const original =
      req.headers["x-matched-path"] ??
      req.headers["x-original-url"] ??
      req.headers["x-forwarded-uri"];
    if (typeof original === "string" && original.startsWith("/api/")) {
      req.url = query ? `${original}?${query}` : original;
    }
  }
  return app(req as any, res as any);
}
