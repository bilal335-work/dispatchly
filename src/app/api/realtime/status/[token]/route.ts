import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { subscribeTokenEvents } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  if (!token || token.length < 8) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const job = await prisma.job.findUnique({
    where: { statusToken: token },
    select: { id: true },
  });

  if (!job) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | undefined;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (eventName: string, payload: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(
              `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`
            )
          );
        } catch {
          // Stream already closed
        }
      };

      send("connected", { timestamp: new Date().toISOString() });

      const unsubscribe = subscribeTokenEvents(token, (event) => {
        send("status", {
          type: event.type,
          timestamp: event.timestamp,
        });
      });

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          // Stream closed
        }
      }, 20_000);

      const close = () => {
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      cleanup = close;
      request.signal.addEventListener("abort", close);
    },
    cancel() {
      cleanup?.();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
