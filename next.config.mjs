import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

export default function config(phase) {
  return {
    devIndicators: false,
    poweredByHeader: false,
    images: { unoptimized: true },
    // Production redirects are served by Cloudflare Pages from public/_redirects.
    ...(phase === PHASE_DEVELOPMENT_SERVER
      ? {
          async redirects() {
            return [
              { source: "/", destination: "/healthcare", permanent: false },
              {
                source: "/preview/home",
                destination: "/preview/healthcare.png",
                permanent: false,
              },
            ];
          },
        }
      : { output: "export" }),
  };
}
