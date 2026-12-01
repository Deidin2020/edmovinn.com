import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { getRouter } from "@/router";
import { renderToString } from "react-dom/server";
import { ManagedContent } from "@/components/edmovinn/managed-content";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("preserves server-rendered public content on hydration without serializing student sessions", async () => {
    const server = getRouter();
    const client = getRouter();
    const serverQueries = server.options.context!.queryClient;
    const clientQueries = client.options.context!.queryClient;
    serverQueries.setQueryData(["website-page", "faq", "en"], {
      title: "Questions",
      body: "Admin-managed answers",
      sections: [],
      email: "",
      phone: "",
      address: "",
    });
    serverQueries.setQueryData(["tenant-session"], {
      csrf: "private-token",
      user: { email: "private@example.invalid" },
    });
    const html = (queryClient: QueryClient) =>
      renderToString(
        <QueryClientProvider client={queryClient}>
          <ManagedContent slug="faq" />
        </QueryClientProvider>,
      );
    const initialHtml = html(serverQueries);
    expect(initialHtml).toContain("Admin-managed answers");
    const serialized = JSON.stringify(await server.options.dehydrate!());
    expect(serialized).not.toContain("private-token");
    expect(serialized).not.toContain("private@example.invalid");
    await client.options.hydrate!(JSON.parse(serialized));
    expect(html(clientQueries)).toBe(initialHtml);
  });
});
