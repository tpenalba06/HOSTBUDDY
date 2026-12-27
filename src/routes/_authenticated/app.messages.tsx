import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { FriendlyError, Loading } from "@/components/app/Friendly";
import { orgQuery, useOrg } from "@/components/app/useOrg";
import { listConversations } from "@/lib/data/messages";
import { ManagerMessagesScreen } from "@/components/app/ManagerScreens";

const conversationsQuery = (orgId: string) =>
  queryOptions({ queryKey: ["conversations", orgId], queryFn: () => listConversations(orgId) });

export const Route = createFileRoute("/_authenticated/app/messages")({
  validateSearch: (s: Record<string, unknown>): { filter?: "unread" } =>
    s["filter"] === "unread" ? { filter: "unread" } : {},
  head: () => ({
    meta: [
      { title: "Messages — NONA" },
      { name: "description", content: "Messages reçus depuis vos guides voyageurs." },
      { property: "og:title", content: "Messages — NONA" },
      { property: "og:description", content: "Messages reçus depuis vos guides voyageurs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    const org = await context.queryClient.ensureQueryData(orgQuery);
    await context.queryClient.ensureQueryData(conversationsQuery(org.id));
  },
  pendingComponent: Loading,
  errorComponent: FriendlyError,
  component: MessagesPage,
});

function MessagesPage() {
  const org = useOrg();
  const nav = useNavigate();
  const { filter } = Route.useSearch();
  const { data } = useSuspenseQuery(conversationsQuery(org.id));

  const { t } = useI18n();
  const guides = useQuery({
    queryKey: ["message-settings-guides", org.id],
    enabled: !data.length && org.role !== "member",
    queryFn: async () => {
      const result = await supabase
        .from("properties")
        .select("id,name")
        .eq("organization_id", org.id)
        .neq("status", "archived")
        .order("name");
      if (result.error) throw result.error;
      return result.data;
    },
  });
  return (
    <ManagerMessagesScreen
      contact={
        !data.length && guides.data?.length ? (
          <div className="mt-4 grid gap-2">
            {guides.data.map((guide) => (
              <Link
                key={guide.id}
                to="/app/p/$id"
                params={{ id: guide.id }}
                search={{ step: "contact" }}
                className="btn btn-secondary min-h-12 break-words"
              >
                {t("edit.checkContact")} · {guide.name}
              </Link>
            ))}
          </div>
        ) : undefined
      }
      conversations={data}
      unreadOnly={filter === "unread"}
      showAll={() => nav({ to: "/app/messages", search: {}, replace: true })}
      onBack={() => nav({ to: "/app" })}
      onOpen={(id) => nav({ to: "/app/messages/$id", params: { id } })}
    />
  );
}
