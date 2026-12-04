/** Server-side view of which analytics tools are configured, for the /admin quick-launch strip. */
export type AnalyticsTool = {
  key: "ga4" | "posthog" | "clarity";
  name: string;
  connected: boolean;
  detail: string;
  dashboardUrl: string;
};

function posthogAppUrl(host: string) {
  try {
    const h = new URL(host).host;
    if (h.startsWith("eu.")) return "https://eu.posthog.com";
    if (h.startsWith("us.")) return "https://us.posthog.com";
    return `https://${h}`;
  } catch {
    return "https://app.posthog.com";
  }
}

function mask(value: string) {
  return value.length <= 8 ? value : `${value.slice(0, 4)}…${value.slice(-4)}`;
}

export function getAnalyticsTools(): AnalyticsTool[] {
  const gaId = process.env.NEXT_PUBLIC_GA_ID || "";
  const phKey = process.env.NEXT_PUBLIC_POSTHOG_KEY || "";
  const phHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID || "";

  return [
    {
      key: "ga4",
      name: "Google Analytics 4",
      connected: Boolean(gaId),
      detail: gaId ? gaId : "Set NEXT_PUBLIC_GA_ID",
      dashboardUrl: process.env.NEXT_PUBLIC_GA_DASHBOARD_URL || "https://analytics.google.com/analytics/web/",
    },
    {
      key: "posthog",
      name: "PostHog",
      connected: Boolean(phKey),
      detail: phKey ? `${mask(phKey)} · ${phHost.replace(/^https?:\/\//, "")}` : "Set NEXT_PUBLIC_POSTHOG_KEY",
      dashboardUrl: process.env.NEXT_PUBLIC_POSTHOG_DASHBOARD_URL || posthogAppUrl(phHost),
    },
    {
      key: "clarity",
      name: "Microsoft Clarity",
      connected: Boolean(clarityId),
      detail: clarityId ? clarityId : "Set NEXT_PUBLIC_CLARITY_ID",
      dashboardUrl:
        process.env.NEXT_PUBLIC_CLARITY_DASHBOARD_URL ||
        (clarityId
          ? `https://clarity.microsoft.com/projects/view/${encodeURIComponent(clarityId)}/dashboard`
          : "https://clarity.microsoft.com/"),
    },
  ];
}
