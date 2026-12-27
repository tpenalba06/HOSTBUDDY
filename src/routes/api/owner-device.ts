import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/owner-device")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { ownerDevice } = await import("@/lib/owner-device.server");
        return ownerDevice(request);
      },
    },
  },
});
