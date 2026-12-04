import Script from "next/script";

/** Microsoft Clarity — heatmaps, scroll depth, rage/dead clicks and session replays. */
export function ClarityScript() {
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  if (!clarityId) return null;

  // The id is JSON-encoded so a malformed env value can't break out of the string.
  const snippet = `
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", ${JSON.stringify(clarityId)});`;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">
      {snippet}
    </Script>
  );
}
