This is an easy migration: the site is fully static, with no adapter, functions, forms, environment variables, or `netlify.toml`. **The part that needs care is DNS**, because your email depends on it too. I haven't changed anything, and I can't see your Netlify dashboard settings.

## Workers or Pages?

I'd use Workers. Cloudflare [recommends it over Pages for new projects](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/), and a static site needs no Worker code. The catch is that a custom domain on Workers [requires your DNS to be on Cloudflare](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/). Porkbun can remain your registrar.

## The process

**1. Add `wrangler.jsonc`:**

```jsonc
{
  "name": "astreo",
  "compatibility_date": "2026-12-21",
  "assets": {"directory": "./dist"},
}
```

Do this before the first deploy. Without a config, `wrangler deploy` [auto-configures the project](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/) and adds an SSR adapter you don't need.

**2. Connect the GitHub repo in Workers Builds.** Use `yarn build` to build and `npx wrangler deploy` to deploy. Then check the site at its `workers.dev` URL while Netlify stays live.

**3. Move DNS to Cloudflare, still pointing at Netlify.** Add the domain, check the imported records, then change the nameservers at Porkbun. Set all of these to "DNS only" for now:

| Record      | Value                                         |
| ----------- | --------------------------------------------- |
| Apex A      | `75.2.60.5`                                   |
| `www` CNAME | `iridescent-genie-d88815.netlify.app`         |
| MX          | `in1-smtp` and `in2-smtp.messagingengine.com` |
| SPF TXT     | `v=spf1 include:spf.messagingengine.com ?all` |
| DKIM CNAMEs | `fm1`, `fm2`, `fm3._domainkey`                |

Compare against Porkbun's full list, since I could only look up names I guessed.

**4. Switch the site over.** Once the domain is active, replace the `www` CNAME with a Worker custom domain. For the apex, add a proxied DNS record and a redirect rule to `https://www.erikostrom.com`, which Netlify does for you today. Browsers remember your HTTPS-only setting for a year, so check both certificates promptly.

**5. Retire Netlify** after a few quiet days. Until then, you can roll back by restoring the two DNS records.

## What changes for this site

- **Caching:** `public/_headers` [works as is](https://developers.cloudflare.com/workers/static-assets/headers/).
- **404s:** you have no custom 404 page, so you'd lose Netlify's default one. Add `src/pages/404.astro` and set `"not_found_handling": "404-page"` under `assets`.
- **Trailing slashes:** `/arts/shows` will [redirect to `/arts/shows/`](https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/). One internal link uses the slashless form and is worth fixing.
- **Node:** the build image doesn't list `.tool-versions` as a version source. Its [default is Node 24](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/), so it should work, but a `.node-version` file would pin it.
- **Daily rebuilds:** your stale-shows TODO still works, using a Cron Trigger and a [deploy hook](https://developers.cloudflare.com/changelog/post/2026-04-01-deploy-hooks/index.md).

If green hosting is the main reason, first look up a Cloudflare-hosted site in the Green Web Foundation checker. I haven't verified how Cloudflare is rated there or in Ecograder.

I can do the repo side next: the Wrangler config, 404 page, link fix, and Node pin. The dashboard and DNS steps would be yours.
