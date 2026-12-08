import type { MetadataRoute } from "next";
import { HOOKS_DATA } from "@/lib/hooks-data";

export const dynamic = "force-static";

const BASE_URL = "https://tanushbhootra576.github.io/use-web-kit";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/docs",
    "/docs/api",
    "/docs/quick-start",
    "/docs/installation",
    "/docs/playground",
    "/sandbox",
    "/docs/examples",
    "/docs/performance",
    "/docs/usage",
    "/docs/migration",
    "/architecture",
    "/use-cases",
    "/about",
    "/contributing",
    "/roadmap",
    "/security",
  ];

  const hookRoutes = HOOKS_DATA.map((h) => `/docs/hooks/${h.id}`);

  return [...staticRoutes, ...hookRoutes].map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route.startsWith("/docs") ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route.startsWith("/docs/hooks/") ? 0.8 : 0.7,
  }));
}
