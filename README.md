# blog.brunobrant.net

Source for [blog.brunobrant.net](https://blog.brunobrant.net), built with [Astro](https://astro.build).

Pushing to `master` runs `.github/workflows/deploy.yml`, which builds the site and publishes it with GitHub Pages
(Settings → Pages → Source must be **GitHub Actions**). Pull requests run a build-only check (`ci.yml`).

```bash
npm ci
npm run dev     # local dev server
npm run build   # output in dist/
```

Posts live in `src/content/blog/{en,pt-br}`. Every post needs the `<!--more-->` excerpt separator, or the build fails.
