import { createFileRoute } from "@tanstack/react-router";

let lastRun = 0;
export const Route = createFileRoute("/api/booking-network-test")({
  server: {
    handlers: {
      GET: async () => {
        const { isOtaTestPreview } = await import("@/lib/import-engine/ota-access.server");
        if (!isOtaTestPreview(process.env)) return new Response(null, { status: 404 });
        if (Date.now() - lastRun < 30_000) return new Response(null, { status: 429 });
        lastRun = Date.now();
        const { inspectBookingNetwork } =
          await import("@/lib/import-engine/booking-network-diagnostic.server");
        return Response.json(await inspectBookingNetwork(), {
          headers: { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
        });
      },
    },
  },
});
