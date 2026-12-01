#!/usr/bin/env node
/*
 * Turn the rendered Lightning Wolves City frames (Blender, on Jo's PC) into the web video for Lazy Jo's merch intro,
 * then upload it to the public Supabase bucket `media` (merch/lazy-jo-city.mp4 + a poster).
 * The render package's RENDER-INTRO.bat runs this when Blender is done; you can also run it yourself:
 *
 *   node scripts/encode-merch-intro.js "C:\path\to\blender-city\frames"
 *
 * Needs ffmpeg (installed, or once:  npm.cmd install --no-save ffmpeg-static) and SUPABASE_SERVICE_ROLE_KEY in .env
 * (upload-masters.js saves it there). Never paste that key in a chat.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const frames = process.argv[2];
if (!frames || !fs.existsSync(frames)) { console.error('Tell it where the frames are:  node scripts/encode-merch-intro.js "...\\blender-city\\frames"'); process.exit(1); }
const pngs = fs.readdirSync(frames).filter((f) => /^f_\d{4}\.png$/.test(f) && fs.statSync(path.join(frames, f)).size > 0).sort();
if (pngs.length < 880) console.log(`Only ${pngs.length} of 888 frames are done - run RENDER-INTRO.bat again to finish the rest (it continues where it stopped).`);
if (!pngs.length) process.exit(1);

function findFfmpeg() {
  try { const p = require('ffmpeg-static'); if (p && fs.existsSync(p)) return p; } catch { /* not installed */ }
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}
const ffmpeg = findFfmpeg();
if (!ffmpeg) { console.error('ffmpeg not found. Run once in the lightning-wolves-studio folder:  npm.cmd install --no-save ffmpeg-static'); process.exit(1); }

const outDir = path.join(__dirname, '..', 'media-uploads', 'merch');
fs.mkdirSync(outDir, { recursive: true });
// versioned names: upload-media.js caches files for a year, so a re-render goes up as v2, v3, … (--v 2) and Claude points the site at it
const vi = process.argv.indexOf('--v'), ver = vi > 0 ? process.argv[vi + 1] : '1';
const mp4 = path.join(outDir, `lazy-jo-city-v${ver}.mp4`), poster = path.join(outDir, `lazy-jo-city-v${ver}-poster.jpg`);
console.log(`Making the web video from ${pngs.length} frames…`);
// 1280x720 H.264, small enough for phones (~6-10 MB for 37 s), starts playing before it's fully loaded (faststart); no sound (the site plays the hook)
let r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '24', '-start_number', pngs[0].slice(2, 6).replace(/^0+(?=\d)/, ''),
  '-i', path.join(frames, 'f_%04d.png'), '-vf', 'scale=1280:720:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24',
  '-movflags', '+faststart', '-an', mp4], { stdio: 'inherit' });
if (r.status !== 0) { console.error('ffmpeg could not make the video.'); process.exit(1); }
r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(frames, pngs[Math.min(pngs.length - 1, 180)]), '-vf', 'scale=1280:720', '-q:v', '3', poster], { stdio: 'inherit' });
console.log(`Video: ${mp4} (${(fs.statSync(mp4).size / 1048576).toFixed(1)} MB)`);

console.log('Uploading it to the site…');
r = spawnSync(process.execPath, [path.join(__dirname, 'upload-media.js'), mp4, poster], { stdio: 'inherit', cwd: path.join(__dirname, '..') });
if (r.status !== 0) { console.error(`Upload failed - run:  node scripts/upload-media.js ${mp4} ${poster}`); process.exit(1); }
console.log('Done! Tell Claude "the city video is up" and it goes in as Lazy Jo\'s intro.');
