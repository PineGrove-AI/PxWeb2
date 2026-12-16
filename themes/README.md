# Themes

A theme customises the look of PxWeb without changing any tracked files, so
you can keep it while pulling in new versions of PxWeb without merge
conflicts.

Everything in this folder except `README.md` and `example/` is ignored by git.
Put your theme in a folder here, or anywhere else (for instance its own
repository).

## Using a theme

Set `PXWEB2_THEME` when building or running the app. It is either the name of
a folder in `themes/` or a path to a theme folder, relative to the root of the
repository:

```sh
PXWEB2_THEME=example npm run build-style-dictionary
PXWEB2_THEME=example npm start --workspace=@pxweb2/pxweb2

PXWEB2_THEME=example npm run build-artifact
docker build --build-arg PXWEB2_THEME=example .
```

Changes to `tokens.json` need `npm run build-style-dictionary` to take effect.

## What a theme contains

All parts are optional.

```
my-theme/
  tokens.json   Design tokens, merged over the default theme
  public/       Files that replace or add to packages/pxweb2/public
```

### tokens.json

Overrides values in
`packages/pxweb2-ui/style-dictionary/src/default_theme.json`, using the same
structure. You only need to include the tokens you change. Tokens that refer
to others (for example `{color.brand.800}`) follow your overrides.

### public/

Copied over the app's `public` folder in the build, and served in its place by
the dev server. Useful files to override include:

- `theme/custom.css` - extra CSS, loaded after all other styles
- `images/logo.svg`, `images/favicon.svg`, `images/favicon-darkmode.svg`
- `fonts/PxWeb-font-*.ttf`
- `config/config.js`, `content/<language>/content.json`

## Theming a deployed build

A build can also be themed without rebuilding, by replacing
`theme/variables.css`, `theme/custom.css` and other files in its output
folder.
