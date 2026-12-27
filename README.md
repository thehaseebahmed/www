# thehaseebahmed.com

A static site built with [Astro](https://astro.build) and deployed to GitHub Pages.

```sh
npm install
npm run dev      # local server
npm run build    # writes dist/
```

- **Copy and career facts:** `src/data/site.ts` and `src/pages/index.astro`
- **Motion:** one hundred dots on a canvas over the whole window. They are part of the postcard, then its stamp, then a scene beside each section. On phones a page with room to spare gives it to the scene, above or below the text. On a full page the dots go behind the text and along the sides, in a scene of their own for each section. `src/motion/scenes.ts` says where they go, and `src/motion/stage.ts` moves them there and turns the card. People who prefer reduced motion get still pictures.
- **Project demos:** the animations for Orlok and Gots in `src/shows` are the ones that lead [orlok.thehaseebahmed.com](https://orlok.thehaseebahmed.com) and [hermesgots.dev](https://hermesgots.dev), copied from `website/src/demo` and `website/src/components/hero` in their repositories. They don't update by themselves. They load just before they are scrolled to, and play while they are on screen.
- **Light and dark:** the page follows the visitor's system setting until they use the switch in the header. The colours are at the top of `src/styles/global.css`, and the switch is in `src/layouts/Base.astro`.
- **Sounds:** off until a visitor turns them on, on the postcard or in the header. [tonette](https://tonette.maybepratik.com) makes them in the browser, without audio files. Elements name theirs with `data-sound`, and `src/scripts/sound.ts` starts it and runs the switch in the header. With `npm run dev`, a panel at the bottom right changes them, and Save writes the changes to the code.
- **Layout:** the page opens on the postcard (`src/components/Postcard.astro`), which turns over after a little scrolling. Below it the text scrolls beside the dots from 768px, and over them on phones. Windows taller than they are wide get an upright card. If you change the drawing, change the matching measurements in `scenes.ts`.
- **One page at a time:** `src/scripts/pages.ts` cuts the sections into pages one screen tall and carries long lists over, so scrolling always lands on whole things. Nothing needs a fixed length: it measures the text again when the window changes. Without JavaScript, or if something can't fit, the page scrolls as usual.
- **Posts:** the six newest, read from the Substack feed on each build. `popular` and `unlisted` in `src/data/site.ts` mark a post or leave it out. `src/data/posts.json` is used when Substack can't be reached.
- **Reading list:** read from Hardcover on each build when the `HARDCOVER_TOKEN` repository secret is set. `src/data/books.json` is used otherwise.

## Going live on GitHub Pages

1. In Settings, Pages, set the source to **GitHub Actions** and the custom domain to `thehaseebahmed.com`. The links on the site expect that domain, so `thehaseebahmed.github.io/www` won't look right.
2. At the DNS provider, replace the apex records with four `A` records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`. Point the `www` `CNAME` at `thehaseebahmed.github.io`.
3. Once the certificate is issued, turn on **Enforce HTTPS**.

`.github/workflows/deploy.yml` deploys every push to `main` and rebuilds each morning.

## License

Copyright © 2026 Haseeb Ahmed. All rights reserved. You're welcome to read the code, but not to copy or reuse the code, design, illustrations or text. See [LICENSE](LICENSE).
