# projecthorizons.github.io

The website of [Project Horizons](https://github.com/ProjectHorizons/Horizons), made with Astro and Starlight.

## Run it

You need Node 24, and a checkout of Horizons for the Luau reference. Put it in `horizons/`, or set `HORIZONS` to where it is.

```sh
git clone --depth 1 https://github.com/ProjectHorizons/Horizons horizons
npm ci
npm run dev
```

## What to edit

- The guides are in `src/content/docs/play` and `src/content/docs/luau`.
- The landing page is `src/pages/index.astro`.
- The Luau reference is generated. Its text comes from the `---` comments in `modkit/types` in Horizons, so change it there.

## How it updates

A push to `main` here publishes the site. So does a change to `modkit/types` or a new release in Horizons: its `site.yml` starts the workflow here with the secret `SITE_TOKEN`, a fine-grained token for this repository alone with **Actions: read and write**. When the token expires, those updates stop until it is replaced.
