import { NextResponse } from "next/server";
import { requireCompanySession } from "@/lib/api-helpers";
import { subscribeCompanyEvents } from "@/lib/realtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireCompanySession();
  if (!session.ok) return session.response;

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

      send("connected", {
        companyId: session.company.id,
        timestamp: new Date().toISOString(),
      });

      const unsubscribe = subscribeCompanyEvents(session.company.id, (event) => {
        send("dispatch", {
          type: event.type,
          jobId: event.jobId,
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
