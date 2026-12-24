# Building BibBot Plus from source

For reviewers at addons.mozilla.org.

Requirements: Node 24 or later with npm, `zip`. Any recent Linux or macOS works. All tools are open source and run locally,
versions are pinned in `package-lock.json`.

```sh
npm ci --ignore-scripts
sh dist-plus.sh
```

The submitted extension is `dist/bibbot-plus-firefox.zip`, the same files are unpacked in `dist/bibbot-plus-firefox/`.

- `build/*.js` is bundled from the TypeScript files in `src/` with rollup. The code is not minified.
- The Firefox manifest is generated from `manifest.json` by `dist-plus.sh` (only the `background` key differs).
- `assets/mvp.css` is an unmodified copy of a third-party stylesheet.

## What the extension does

It detects a paywalled article on a supported German news site, logs in to the press database of the user's public library with the
user's own library card, searches the article there and shows the text in the news page.

- `authenticationInfo`: library card number and password are filled in on the login page of the library chosen by the user.
- `websiteContent`: some words of the article, its date and the newspaper name are sent as a search query to the press database.
- `innerHTML` is used to insert the article text from the press database into the news page.

There is no server of the developer, see `docs/datenschutz.md`. A library account is needed for a full run. Without one, the options page
(library search, saving) and the search box on an article page can be tested.
