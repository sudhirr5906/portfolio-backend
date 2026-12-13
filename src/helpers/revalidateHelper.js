import { env } from "../config/env.js";

/**
 * Triggers Next.js on-demand ISR revalidation on configured frontend origins.
 * Runs asynchronously with a short timeout so admin mutations never fail if frontend is offline.
 */
export const triggerFrontendRevalidation = (slug) => {
  if (env.NODE_ENV === "test") return;

  for (const origin of env.FRONTEND_URLS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    fetch(`${origin}/api/revalidate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.REVALIDATE_SECRET
          ? { "x-revalidate-secret": env.REVALIDATE_SECRET }
          : {}),
      },
      body: JSON.stringify(slug ? { slug } : {}),
      signal: controller.signal,
    })
      .catch(() => {
        // Non-fatal: frontend ISR will still refresh within its revalidate window
      })
      .finally(() => clearTimeout(timer));
  }
};
