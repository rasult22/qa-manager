const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const isWatch = process.argv.includes('--watch');

// Build backend (CLI + server)
async function buildBackend() {
  const ctx = await esbuild.context({
    entryPoints: ['src/cli/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'node18',
    outfile: 'dist/cli/index.js',
    format: 'cjs',
    external: ['express', 'open', 'gray-matter', 'chalk', 'commander', 'marked'],
    sourcemap: true,
  });

  if (isWatch) {
    await ctx.watch();
    console.log('Watching backend...');
  } else {
    await ctx.rebuild();
    ctx.dispose();
  }
}

// Build frontend (Preact SPA)
async function buildFrontend() {
  const ctx = await esbuild.context({
    entryPoints: ['src/web/app.jsx'],
    bundle: true,
    platform: 'browser',
    target: 'es2020',
    outfile: 'dist/web/app.js',
    format: 'esm',
    jsxFactory: 'h',
    jsxFragment: 'Fragment',
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    minify: !isWatch,
    sourcemap: isWatch,
  });

  if (isWatch) {
    await ctx.watch();
    console.log('Watching frontend...');
  } else {
    await ctx.rebuild();
    ctx.dispose();
  }
}

// Copy static files
function copyStatic() {
  const webDist = path.join(__dirname, 'dist', 'web');
  if (!fs.existsSync(webDist)) fs.mkdirSync(webDist, { recursive: true });

  fs.copyFileSync(
    path.join(__dirname, 'src', 'web', 'index.html'),
    path.join(webDist, 'index.html')
  );
  fs.copyFileSync(
    path.join(__dirname, 'src', 'web', 'styles.css'),
    path.join(webDist, 'styles.css')
  );
}

async function main() {
  copyStatic();
  await Promise.all([buildBackend(), buildFrontend()]);
  if (!isWatch) console.log('Build complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
