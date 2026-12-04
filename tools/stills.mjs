// usage: VIDEO=02_sliced_bread REMOTION_LOOK=full node tools/stills.mjs <outDir> <comp: Preview|Video> <frames comma>
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path'; import fs from 'fs'; import webpack from 'webpack';
const [out, id, frames] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true});
const v = process.env.VIDEO || '02_sliced_bread', full = process.env.REMOTION_LOOK === 'full';
const webpackOverride = (c) => ({...c,
  plugins: full ? [...(c.plugins ?? []), new webpack.NormalModuleReplacementPlugin(/(^|\/)chars\/(rig|charparts|faceLight)$/, (r) => { r.request = r.request.replace(/chars\/(rig|charparts|faceLight)$/, 'chars_full/$1'); })] : c.plugins,
  resolve: {...c.resolve, alias: {...(c.resolve?.alias ?? {}), '@story': path.resolve(process.cwd(), 'src/videos', v)}}});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts'), webpackOverride, publicDir: path.resolve('public')});
const opts = {browserExecutable: process.env.CHROME || '/opt/pw-browsers/chromium', chromeMode: 'headless-shell', chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 600000};
const composition = await selectComposition({serveUrl, id, ...opts});
for (const f of frames.split(',').map(Number)) {
  const t = Date.now();
  await renderStill({composition, serveUrl, output: path.join(out, `f${String(f).padStart(4, '0')}.png`), frame: f, ...opts});
  console.log('frame', f, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
