import { QueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    // Route loaders populate the server cache. Carry only public data to the
    // browser so its first render matches the HTML without exposing sessions.
    dehydrate: () => ({
      queryState: JSON.stringify(
        dehydrate(queryClient, {
          shouldDehydrateQuery: (query) =>
            query.state.status === "success" &&
            ["website-page", "public-property", "public-catalog"].includes(
              String(query.queryKey[0]),
            ),
          shouldDehydrateMutation: () => false,
        }),
      ),
    }),
    hydrate: (state) => hydrate(queryClient, JSON.parse(state.queryState)),
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};
