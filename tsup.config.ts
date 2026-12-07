import { defineConfig } from 'tsup';

export default defineConfig({
    entry: {
        index: 'src/index.ts',
        bom: 'src/bom/index.ts',
        dom: 'src/dom/index.ts',
        concurrency: 'src/concurrency/index.ts',
        state: 'src/state/index.ts',
        pipelines: 'src/pipelines/index.ts',
        ai: 'src/ai/index.ts',
        experimental: 'src/experimental/index.ts',
    },
    format: ['esm', 'cjs'],
    dts: true,
    sourcemap: true,
    clean: true,
    minify: true,
    external: ['react', 'react-dom'],
    treeshake: true,
    splitting: false,
    outExtension({ format }) {
        return { js: format === 'cjs' ? '.cjs' : '.mjs' };
    },
    banner: {
        js: '"use client";'
    }
});
