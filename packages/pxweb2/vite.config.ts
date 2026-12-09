import { Plugin, defineConfig } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import path from 'path';
import type { Plugin as PostcssPlugin } from 'postcss';
import { virtualModulePlugin } from './vite-plugin-virtual-module.ts';
import pkg from '../../package.json' with { type: 'json' };

const buildNumber =
  process.env.BUILD_NUMBER ?? process.env.GITHUB_RUN_NUMBER ?? 'local';

// Custom plugin to handle theme CSS injection
const themeInjectorPlugin = (): Plugin => ({
  name: 'theme-injector',
  transformIndexHtml(html) {
    // Remove the theme CSS link from the original HTML
    html = html.replace(
      '<link rel="stylesheet" href="./theme/variables.css?v=__APP_VERSION__" />',
      '',
    );
    // Inject it at the end of head to ensure it loads last,
    // followed by the deployment's optional overrides in custom.css
    html = html.replace(
      '</head>',
      '<link rel="stylesheet" href="./theme/variables.css?v=__APP_VERSION__" />' +
        '<link rel="stylesheet" href="./theme/custom.css?v=__APP_VERSION__" /></head>',
    );
    // Replace cache busting build date placeholder
    return html.replace(/__APP_VERSION__/g, `${pkg.version}+${buildNumber}`);
  },
});

// Readable, prefixed CSS module class names (e.g. px-Link-link) so deployments
// can target components from theme/custom.css. Fails the build if two module
// files share a name, since their class names would collide.
const cssModuleFiles = new Map<string, string>();
const generateScopedName = (local: string, filename: string) => {
  const file = filename.split('?')[0];
  const name = path.basename(file).replace(/\.module\.s?css$/, '');
  const existing = cssModuleFiles.get(name);
  if (existing && existing !== file) {
    throw new Error(
      `Duplicate CSS module file name "${name}": ${file} and ${existing}`,
    );
  }
  cssModuleFiles.set(name, file);
  return `px-${name}-${local}`;
};

// Put all of the app's own CSS in the "pxweb" cascade layer. Unlayered styles
// always win over layered ones, so theme/variables.css and theme/custom.css
// (served as-is, outside the layer) override the app regardless of load order
// or selector specificity, in dev as well as in a build.
const pxwebCssLayer: PostcssPlugin = {
  postcssPlugin: 'pxweb-css-layer',
  OnceExit(root, { AtRule }) {
    root.append(
      new AtRule({ name: 'layer', params: 'pxweb' }).append(root.nodes),
    );
  },
};

export default defineConfig({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/pxweb2',
  base: './',
  css: {
    modules: { generateScopedName },
    postcss: { plugins: [pxwebCssLayer] },
  },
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
