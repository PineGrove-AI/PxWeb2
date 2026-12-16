import { Plugin, defineConfig } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import fs from 'fs';
import path from 'path';
import { virtualModulePlugin } from './vite-plugin-virtual-module.ts';
import pkg from '../../package.json' with { type: 'json' };

const buildNumber =
  process.env.BUILD_NUMBER ?? process.env.GITHUB_RUN_NUMBER ?? 'local';

const themeStylesheets = ['variables.css', 'custom.css'].map(
  (file) =>
    `<link rel="stylesheet" href="./theme/${file}?v=__APP_VERSION__" />`,
);

// Custom plugin to handle theme CSS injection
const themeInjectorPlugin = (): Plugin => ({
  name: 'theme-injector',
  transformIndexHtml(html) {
    // Remove the theme CSS links from the original HTML
    for (const stylesheet of themeStylesheets) {
      html = html.replace(stylesheet, '');
    }
    // Inject them at the end of head to ensure they load last
    html = html.replace('</head>', `${themeStylesheets.join('')}</head>`);
    // Replace cache busting build date placeholder
    return html.replace(/__APP_VERSION__/g, `${pkg.version}+${buildNumber}`);
  },
});

// PXWEB2_THEME is either the name of a folder in /themes or a path to a theme
// folder (relative to the repository root). See /themes/README.md.
function resolveThemeDir(theme: string | undefined) {
  if (!theme) {
    return undefined;
  }

  const repoRoot = path.resolve(import.meta.dirname, '../..');
  const namedTheme = path.join(repoRoot, 'themes', theme);
  const themeDir = fs.existsSync(namedTheme)
    ? namedTheme
    : path.resolve(repoRoot, theme);

  if (!fs.existsSync(themeDir)) {
    throw new Error(`Theme "${theme}" not found, looked for ${themeDir}`);
  }

  return themeDir;
}

const contentTypes: Record<string, string> = {
  '.css': 'text/css',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Files in the theme's public folder replace (or add to) the files in the
// app's public folder, both in the dev server and in the build output
const themePublicPlugin = (themeDir: string | undefined): Plugin => {
  const themePublicDir = themeDir && path.join(themeDir, 'public');
  let outDir = '';

  return {
    name: 'theme-public',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      if (!themePublicDir || !fs.existsSync(themePublicDir)) {
        return;
      }

      server.middlewares.use((req, res, next) => {
        const pathname = decodeURIComponent(
          new URL(req.url ?? '/', 'http://localhost').pathname,
        );
        const file = path.join(themePublicDir, pathname);

        if (
          !file.startsWith(themePublicDir + path.sep) ||
          !fs.statSync(file, { throwIfNoEntry: false })?.isFile()
        ) {
          return next();
        }

        res.setHeader(
          'Content-Type',
          contentTypes[path.extname(file).toLowerCase()] ??
            'application/octet-stream',
        );
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (themePublicDir && fs.existsSync(themePublicDir)) {
        fs.cpSync(themePublicDir, outDir, { recursive: true });
      }
    },
  };
};

const themeDir = resolveThemeDir(process.env.PXWEB2_THEME);

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/pxweb2',
  base: './',
  server: {
    port: 4200,
    host: 'localhost',
  },
  preview: {
    port: 4300,
    host: 'localhost',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    themeInjectorPlugin(),
    themePublicPlugin(themeDir),
    virtualModulePlugin(),
  ],
  build: {
    outDir: './dist/',
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  resolve: {
    alias: {
      $ui: path.resolve('../pxweb2-ui/'),
    },
  },
  define: {
    // Used for cache busting of configuration files.
    __APP_VERSION__: JSON.stringify(`${pkg.version}+${buildNumber}`),
  },
});
