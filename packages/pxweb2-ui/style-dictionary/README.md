## Build

Go to the root of the entire project and run
`npm run build-style-dictionary`

## Custom theme

Themes live in `/themes` at the root of the repository and are selected with
the `PXWEB2_THEME` environment variable. A theme's `tokens.json` is merged over
`default_theme.json`. See `/themes/README.md` for details.

An untracked `src/custom_theme.json` is also merged over `default_theme.json`,
before the selected theme.
