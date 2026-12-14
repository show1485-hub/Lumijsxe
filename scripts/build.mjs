// Bundles src/frontend.js and src/backend.js into dist/ (ESM), like the token-receipt port.
for (const [entry, target] of [['frontend', 'browser'], ['backend', 'bun']]) {
  const build = await Bun.build({
    entrypoints: [`src/${entry}.js`], outdir: 'dist', target, format: 'esm', write: true,
  });
  if (!build.success) throw new Error(build.logs.join('\n'));
}
console.log('Built dist/frontend.js and dist/backend.js');
