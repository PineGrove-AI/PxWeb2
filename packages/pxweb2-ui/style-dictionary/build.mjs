import fs from 'node:fs';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';

const repoRoot = path.resolve(import.meta.dirname, '../../..');

// PXWEB2_THEME is either the name of a folder in /themes or a path to a theme
// folder (relative to the repository root). See /themes/README.md.
function resolveThemeDir(theme) {
  if (!theme) {
    return undefined;
  }

  const namedTheme = path.join(repoRoot, 'themes', theme);
  const themeDir = fs.existsSync(namedTheme)
    ? namedTheme
    : path.resolve(repoRoot, theme);

  if (!fs.existsSync(themeDir)) {
    throw new Error(`Theme "${theme}" not found, looked for ${themeDir}`);
  }

  return themeDir;
}

const themeDir = resolveThemeDir(process.env.PXWEB2_THEME);

// Later sources override earlier ones
const themeSources = [
  './style-dictionary/src/default_theme.json',
  './style-dictionary/src/custom_theme.json',
  themeDir && path.join(themeDir, 'tokens.json'),
].filter((source) => source && fs.existsSync(source));

async function buildDictionary(config) {
  console.log(`Building styles from: ${config.source.join(', ')}`);

  const sd = new StyleDictionary(config);

  await sd.hasInitialized;

  sd.buildAllPlatforms();
}

const configs = [
  {
    source: themeSources,
    platforms: {
      css_ui: {
        prefix: 'px-',
        transformGroup: 'css',
        buildPath: './style-dictionary/dist/css/',
        files: [
          {
            destination: 'variables.css',
            format: 'css/variables',
            options: { outputReferences: true },
          },
        ],
      },
      css: {
        prefix: 'px-',
        transformGroup: 'css',
        buildPath: '../pxweb2/public/theme/',
        files: [
          {
            destination: 'variables.css',
            format: 'css/variables',
            options: { outputReferences: true },
          },
        ],
      },
      ts: {
        transformGroup: 'js',
        buildPath: './style-dictionary/dist/js/',
        files: [
          {
            destination: 'css-variables.js',
            format: 'javascript/es6',
          },
          {
            destination: 'css-variables.d.ts',
            format: 'typescript/es6-declarations',
          },
        ],
      },
    },
  },
  {
    source: [
      './style-dictionary/src/global-tokens/spacing.json',
      './style-dictionary/src/global-tokens/breakpoints.json',
    ],
    platforms: {
      scss: {
        transformGroup: 'scss',
        buildPath: './style-dictionary/dist/scss/',
        files: [
          {
            destination: 'fixed-variables.scss',
            format: 'scss/variables',
          },
        ],
      },
      ts: {
        transformGroup: 'js',
        buildPath: './style-dictionary/dist/js/',
        files: [
          {
            destination: 'fixed-variables.js',
            format: 'javascript/es6',
          },
          {
            destination: 'fixed-variables.d.ts',
            format: 'typescript/es6-declarations',
          },
        ],
      },
    },
  },
];

configs.forEach((config) => {
  buildDictionary(config);
});
