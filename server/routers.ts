      .input(z.object({ accessCode: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        const code = input.accessCode.toUpperCase().trim();
        const ipAddress = ctx.req.headers['x-forwarded-for'] as string || ctx.req.ip || 'unknown';

        // Find debate by plain access code
        const debate = await db.getDebateByAccessCode(code);
        if (!debate) {
          await db.logRoomAccess({ debateId: 0, ipAddress, success: false });
          throw new Error("Invalid access code. Room not found.");
        }

        // Rate limiting check
        const recentAttempts = await db.getRecentAccessAttempts(debate.id, ipAddress, RATE_LIMIT_WINDOW);
        if (recentAttempts >= RATE_LIMIT_MAX) {
          throw new Error("Too many failed attempts. Please try again later.");
        }

        // Verify hash
        const codeHash = hashAccessCode(code);
        if (codeHash !== debate.accessCodeHash) {
          await db.logRoomAccess({ debateId: debate.id, ipAddress, success: false });
          throw new Error("Invalid access code.");
        }

        // Check expiry
        if (debate.expiresAt && new Date(debate.expiresAt) < new Date()) {
          throw new Error("This room has expired.");
        }

        // Log successful access
        await db.logRoomAccess({
          debateId: debate.id,
          userId: ctx.user?.id,
          ipAddress,
          success: true,
        });

        return { debateId: debate.id, title: debate.title };
      }),
