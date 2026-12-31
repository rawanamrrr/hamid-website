import "server-only";
import { z } from "zod";
import { SUPPORTED_LOCALES } from "@hamid/core";
import { logActivityNow } from "@/lib/activity/log";
import { getSessionUser } from "@/lib/auth/rbac";
import { withDbTimeout } from "@/lib/db-timeout";
import { answer, plainAsk, suggest, tell, type Person } from "@/lib/divo/answer";
import { checkRateLimit } from "@/lib/rate-limit";

const lang = z.enum(SUPPORTED_LOCALES as unknown as ["en", "ar"]);
const body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("ask"), lang, question: z.string().trim().min(1).max(300), last: z.object({ key: z.string().max(60), text: z.string().max(300) }).nullish() }),
  z.object({ do: z.literal("tell"), lang, key: z.string().max(60) }),
  z.object({ do: z.literal("suggest"), lang, path: z.string().max(200) }),
  z.object({ do: z.literal("report"), lang, question: z.string().trim().min(1).max(300) }),
]);

/**
 * DIVO, the dashboard's assistant. Everything is answered here from content.ts and the shop's
 * own database; no question or figure is sent to any outside service. What a person may be told
 * follows the same permissions as the pages.
 */
export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session || session.permissions.length === 0) return Response.json({ error: "signed-out" }, { status: 401 });
  if (!checkRateLimit(`divo:${session.id}`, 60, 60_000)) return Response.json({ error: "busy" }, { status: 429 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "bad-request" }, { status: 400 });
  const ask = parsed.data;
  const user: Person = {
    id: Number(session.id),
    name: session.name ?? session.email ?? "",
    email: session.email ?? "",
    roles: session.roles,
    permissions: session.permissions,
  };

  try {
    if (ask.do === "suggest") return Response.json({ choices: suggest(ask.path, ask.lang, user) });
    if (ask.do === "report") {
      await withDbTimeout(logActivityNow({ actorUserId: user.id, action: "divo.unanswered", entityType: "assistant", changes: { question: ask.question } }));
      return Response.json({ ok: true });
    }
    const reply = await withDbTimeout(ask.do === "ask" ? answer(ask.question, user, ask.lang, ask.last) : plainAsk(ask.lang, user).then((a) => tell(ask.key, a)));
    return reply ? Response.json(reply) : Response.json({ error: "bad-request" }, { status: 400 });
  } catch (err) {
    console.error("[divo]", err);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
