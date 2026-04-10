import { getWatcher } from "@/lib/git-watcher";
import { getRepoPath, setActiveRepo } from "@/lib/git-service";
import type { GitEvent } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const repoId = searchParams.get("repo");
  if (repoId) setActiveRepo(repoId);

  const encoder = new TextEncoder();
  const watcher = getWatcher(getRepoPath());

  let unsubscribe: (() => void) | null = null;
  let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      // Send initial heartbeat
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "heartbeat", data: { timestamp: new Date().toISOString() } })}\n\n`
        )
      );

      const handler = (event: GitEvent) => {
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
          );
        } catch {
          // Controller closed
        }
      };

      unsubscribe = watcher.subscribe(handler);

      // Heartbeat every 30s
      heartbeatInterval = setInterval(() => {
        try {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "heartbeat", data: { timestamp: new Date().toISOString() } })}\n\n`
            )
          );
        } catch {
          // Controller closed
        }
      }, 30000);
    },
    cancel() {
      unsubscribe?.();
      if (heartbeatInterval) clearInterval(heartbeatInterval);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
