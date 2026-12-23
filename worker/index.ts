import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import { z } from "zod";

// Minimal structural types so the Worker code does not require DOM/Node type
// clashes with the Vite client tsconfig.
interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  run(): Promise<unknown>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown>;
}

interface FetcherLike {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1DatabaseLike;
  ASSETS: FetcherLike;
}

const CREATE_APPOINTMENTS_TABLE = `
  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    service TEXT NOT NULL,
    preferredDate TEXT NOT NULL,
    preferredTime TEXT NOT NULL,
    notes TEXT,
    createdAt TEXT NOT NULL DEFAULT (datetime('now'))
  )
`;

const context = initTRPC.context<{ env: Env }>().create({
  transformer: superjson,
});

const appointmentInput = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(32),
  email: z.string().trim().email().max(320).optional().or(z.literal("")),
  service: z.string().trim().min(2).max(64),
  preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  preferredTime: z.string().trim().min(2).max(32),
  notes: z.string().trim().max(1000).optional(),
});

const appRouter = context.router({
  auth: context.router({
    me: context.procedure.query(() => null),
  }),
  appointment: context.router({
    create: context.procedure.input(appointmentInput).mutation(async ({ input, ctx }) => {
      const insert = ctx.env.DB.prepare(
        `INSERT INTO appointments (name, phone, email, service, preferredDate, preferredTime, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        input.name,
        input.phone,
        input.email || null,
        input.service,
        input.preferredDate,
        input.preferredTime,
        input.notes || null
      );

      await ctx.env.DB.batch([ctx.env.DB.prepare(CREATE_APPOINTMENTS_TABLE), insert]);
      return { success: true } as const;
    }),
  }),
});

const PLATFORM_CONFIG_SCRIPT =
  'window.__MANUS_CONFIG__={"projectId":"","oauthPortalUrl":"","apiUrl":"","apiBrowserKey":""};';

export default {
  async fetch(request: Request, env: Env, _ctx: unknown): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return Response.json({ status: "ok" });
    }

    if (url.pathname === "/api/platform/config.js") {
      return new Response(PLATFORM_CONFIG_SCRIPT, {
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }

    if (url.pathname === "/api/trpc" || url.pathname.startsWith("/api/trpc/")) {
      return fetchRequestHandler({
        endpoint: "/api/trpc",
        req: request,
        router: appRouter,
        createContext: () => ({ env }),
      });
    }

    if (url.pathname.startsWith("/api/")) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    // Static assets, including the SPA fallback to index.html, are served from
    // the assets binding configured in wrangler.jsonc.
    return env.ASSETS.fetch(request);
  },
};
