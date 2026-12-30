import { nodeResolve } from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import camelcase from 'lodash.camelcase';
import path from 'path';
import type { Plugin } from 'rollup';
import { nodeExternals } from 'rollup-plugin-node-externals';
import swc from 'ts-swc-rollup-plugin';

import { globals, input, pkg, tsconfig } from '../lib/rolling-options.ts';

// @ts-expect-error @rollup/plugin-terser types describe its ES module build as CommonJS
const minify: Plugin[] = [terser()];

export default {
  input,
  output: {
    file: path.join(process.cwd(), 'dist', 'umd', `${pkg.name}.min.cjs`),
    format: 'umd',
    name: camelcase(pkg.name),
    sourcemap: true,
    plugins: minify,
    globals,
  },
  plugins: [nodeExternals({ devDeps: false, builtinsPrefix: 'strip' }), nodeResolve(), swc({ tsconfig })],
};
