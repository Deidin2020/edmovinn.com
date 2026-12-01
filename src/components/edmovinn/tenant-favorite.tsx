import { Heart } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/localization";
import { useAuthUI } from "@/lib/auth-ui";
import { useTenantSession, websiteRequest } from "@/lib/student-api";

export type TenantFavorites = {
  properties: { id: number; slug: string }[];
  rooms: { id: number; property_id: number; property_slug: string }[];
};
export function useTenantFavorites() {
  const session = useTenantSession();
  return useQuery({
    queryKey: ["tenant", session.data?.user.id, "favorites"],
    enabled: !!session.data,
    queryFn: ({ signal }) => websiteRequest<TenantFavorites>("/tenant/favorites", { signal }),
    retry: false,
  });
}
export function TenantFavorite({ kind, id }: { kind: "property" | "room"; id: number }) {
  const { t } = useLanguage();
  const session = useTenantSession();
  const favorites = useTenantFavorites();
  const client = useQueryClient();
  const { openAuth } = useAuthUI();
  const saved =
    (kind === "property" ? favorites.data?.properties : favorites.data?.rooms)?.some(
      (item) => item.id === id,
    ) ?? false;
  const mutation = useMutation({
    mutationFn: async () => {
      if (!session.data) return;
      await websiteRequest("/tenant/favorites", {
        method: saved ? "DELETE" : "POST",
        body: { kind, id },
        csrf: session.data.csrf,
      });
      await client.invalidateQueries({ queryKey: ["tenant", session.data.user.id, "favorites"] });
    },
  });
  return (
    <span className="live-favorite">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="favorite-button"
        aria-label={t(saved ? "featured.removeSaved" : "featured.save")}
        aria-pressed={saved}
        disabled={mutation.isPending || session.isPending}
        onClick={() => (session.data ? mutation.mutate() : openAuth("login"))}
      >
        <Heart fill={saved ? "currentColor" : "none"} />
      </Button>
      {mutation.error && (
        <span role="alert" className="live-inline-error">
          {t("live.saveError")}
        </span>
      )}
    </span>
  );
}
