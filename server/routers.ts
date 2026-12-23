import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { notifyOwner } from "./_core/notification";
import { createAppointment } from "./db";
import { z } from "zod";

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  appointment: router({
    create: publicProcedure
      .input(
        z.object({
          name: z.string().trim().min(2).max(120),
          phone: z.string().trim().min(7).max(32),
          email: z.string().trim().email().max(320).optional().or(z.literal("")),
          service: z.string().trim().min(2).max(64),
          preferredDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          preferredTime: z.string().trim().min(2).max(32),
          notes: z.string().trim().max(1000).optional(),
        })
      )
      .mutation(async ({ input }) => {
        await createAppointment({ ...input, email: input.email || null, notes: input.notes || null });
        try {
          await notifyOwner({
            title: `New appointment: ${input.name}`,
            content: `${input.service} on ${input.preferredDate} (${input.preferredTime})\nPhone: ${input.phone}\nEmail: ${input.email || "-"}\nNotes: ${input.notes || "-"}`,
          });
        } catch (e) {
          console.warn("[appointment] owner notification failed", e);
        }
        return { success: true } as const;
      }),
  }),

  // TODO: add feature routers here, e.g.
  // todo: router({
  //   list: protectedProcedure.query(({ ctx }) =>
  //     db.getUserTodos(ctx.user.id)
  //   ),
  // }),
});

export type AppRouter = typeof appRouter;
