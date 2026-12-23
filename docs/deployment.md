# Cloudflare Pages

1. Authorize Cloudflare to read the [library repository](https://github.com/deployed-core/library).
2. In Workers & Pages create a Pages project connected to that GitHub repository. Select **Next.js (Static HTML Export)**. Use production branch `main`, repository root, build command `npm run build` and output directory `out`. No project secrets are required.
3. Test the assigned Pages URL, including a direct article URL and its PNG. The production redirect and security rules are in [public/_redirects](../public/_redirects) and [public/_headers](../public/_headers).
4. In the Pages project's **Custom domains** section add `library.deployed.md`. Confirm Cloudflare's DNS record or, with external DNS, create a CNAME for `library` pointing to the assigned project hostname under `pages.dev`. Associate the domain in Pages before creating the record.
5. Verify HTTPS, the redirect, a deep link and the social preview on the custom domain. Future changes go through Git.

See [Cloudflare's static Next.js guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/) and [custom domain instructions](https://developers.cloudflare.com/pages/configuration/custom-domains/).
