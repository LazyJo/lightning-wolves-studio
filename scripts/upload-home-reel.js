#!/usr/bin/env node
/*
 * HD video for the new homepage (client/src/home). Run on Jo's PC, from the repo folder.
 *
 * From Jo's original music videos it makes:
 *   home/lazy-jo-reel-wide.mp4   1920×1080, the 7 cuts of 2.4 s behind the giant LAZY JO (screens)
 *   home/lazy-jo-reel-tall.mp4   1080×1920, the same cuts for phones
 *   home/videos/<id>-1080.mp4    a 30 s 1080p clip with sound, for the videos that aren't on YouTube
 *                                (Rollercoaster, the live show); the others play in full from YouTube in HD
 *   home/videos/<id>-poster.jpg  a 1280×720 still per video (the Videos card before you press play)
 *
 * Step 1 (look first):   node scripts/upload-home-reel.js "L:\Lazy Jo\Lightning Wolves\Lazy Jo\MUSIC\6 - Music Videos"
 *   → writes everything to media-uploads/home/ (never deployed). Open the files and check them.
 * Step 2 (when happy):   node scripts/upload-home-reel.js --upload
 *   → uploads media-uploads/home/ to the public Supabase bucket `media` (same paths).
 *
 * Options:  --start "LA Vibe=1:57"   the moment a cut starts (default: the song's clip moment from the Universe)
 *           --live "<file>"          Jo's live show in HD (default: the 848×478 performance clip already online)
 *           --dry-run                only show which file goes with which video
 *           --out <dir>              write somewhere else than media-uploads/home/ (testing)
 *
 * Needs ffmpeg (installed, or once: npm.cmd install --no-save ffmpeg-static).
 * The upload uses SUPABASE_SERVICE_ROLE_KEY from .env (saved there by upload-masters.js). Never paste it in a chat.
 */
try { require('dotenv').config(); } catch { /* .env is only needed for --upload */ }
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const catalog = require('../client/src/lazyjo/singles.json');
const BUCKET = 'media';
const OUT = (() => { const i = process.argv.indexOf('--out'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'media-uploads', 'home'); })();
const MEDIA = 'https://wjvvkffroujkhbisxnab.supabase.co/storage/v1/object/public/media/';
const VIDEO_EXT = /\.(mp4|mov|m4v|mkv|webm|avi)$/i;
// the reel, in this order (keep in step with REEL in client/src/home/Home.tsx)
const REEL = ['live', 'stay-up', 'la-vibe', 'feel-like-that', 'peace-inside', 'fall-in-love-again', 'rollercoaster'];
const CUT = 2.4;
// videos without a YouTube upload get a 1080p clip (keep in step with VIDEOS in Home.tsx)
const NO_YOUTUBE = ['rollercoaster', 'live'];
// the moments Jo picked for the Universe's clips (CLAUDE.md), used unless --start says otherwise
const PICKED = { rollercoaster: 41, 'la-vibe': 117, 'fall-in-love-again': 30, live: 4 };

const norm = (s) => String(s).toLowerCase().replace(VIDEO_EXT, '')
  .replace(/[([](official|music|video|clip|lyric|visuali[sz]er|4k|hd|1080p?|720p?|final|master)[^)\]]*[)\]]/g, '')
  .replace(/\b(official\s+)?(music\s+)?video(\s*clip)?\b|\bclip\s+officiel\b|\bvideoclip\b|\b(4k|hd|1080p?|720p?)\b/g, '')
  .replace(/\b(feat|ft)\b.*$/, '').replace(/\b(v|version)\s*\d+\b/g, '').replace(/lazy\s*jo/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
const arg = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const args = (name) => process.argv.flatMap((a, i) => (a === name && process.argv[i + 1] ? [process.argv[i + 1]] : []));
const toSec = (t) => t.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);

function findFfmpeg() {
  try { const p = require('ffmpeg-static'); if (p && fs.existsSync(p)) return p; } catch { /* not installed */ }
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}
function run(ffmpeg, a) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...a], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error((r.stderr || 'ffmpeg failed').trim().split('\n').slice(-2).join(' '));
}
function duration(ffmpeg, file) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' });
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(r.stderr || '');
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}
/** the picture without black bars (letterboxing in the original), as w:h:x:y. Checked frame by frame and kept to the part
 *  every frame shares, so a shot with bars inside a cut is cleaned too; near-black frames (fades) are ignored. */
function bars(ffmpeg, file, start, secs) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-ss', String(start), '-i', file, '-t', String(secs), '-vf', 'cropdetect=24:2:1', '-an', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const size = /Stream.*Video.*?(\d{2,5})x(\d{2,5})/.exec(r.stderr || '');
  const W = size ? Number(size[1]) : 0, H = size ? Number(size[2]) : 0;
  let x0 = 0, y0 = 0, x1 = W, y1 = H, n = 0;
  for (const m of (r.stderr || '').matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)) {
    const [w, h, x, y] = m.slice(1, 5).map(Number);
    if (!W || w < W * 0.5 || h < H * 0.4) continue; // a fade or a dark frame
    x0 = Math.max(x0, x); y0 = Math.max(y0, y); x1 = Math.min(x1, x + w); y1 = Math.min(y1, y + h); n++;
  }
  if (!n || (x0 === 0 && y0 === 0 && x1 === W && y1 === H)) return null;
  const w = (x1 - x0) & ~1, h = (y1 - y0) & ~1;
  return `${w}:${h}:${x0}:${y0}`;
}
/** fill w×h from the middle of the picture (after the bars are cut off) */
const cover = (crop, w, h) => `${crop ? `crop=${crop},` : ''}scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h},setsar=1,fps=30`;

async function upload() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) { console.error('No SUPABASE_SERVICE_ROLE_KEY in .env yet: run the WAV upload (scripts/upload-masters.js) once first, it saves the key.'); process.exit(1); }
  if (!fs.existsSync(OUT)) { console.error('Nothing to upload: run step 1 first (it writes media-uploads/home/).'); process.exit(1); }
  const { createClient } = require('@supabase/supabase-js');
  const sb = createClient(process.env.SUPABASE_URL || 'https://wjvvkffroujkhbisxnab.supabase.co', key);
  const files = [];
  const walk = (d) => fs.readdirSync(d).forEach((f) => { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); });
  walk(OUT);
  for (const f of files) {
    const rel = 'home/' + path.relative(OUT, f).split(path.sep).join('/');
    process.stdout.write(`Uploading ${rel} (${(fs.statSync(f).size / 1048576).toFixed(1)} MB)… `);
    const { error } = await sb.storage.from(BUCKET).upload(rel, fs.readFileSync(f), {
      contentType: f.endsWith('.jpg') ? 'image/jpeg' : 'video/mp4', upsert: true, cacheControl: '31536000',
    });
    console.log(error ? `failed: ${error.message}` : 'done');
  }
  console.log('\nUploaded. The new homepage picks them up (it is not on the live site until you promote it).');
}

(async () => {
  if (process.argv.includes('--upload')) return upload();
  const dir = process.argv[2];
  if (!dir || dir.startsWith('--') || !fs.existsSync(dir)) {
    console.error('Usage: node scripts/upload-home-reel.js "<folder with the music videos>" [--start "Title=m:ss"] [--live "<file>"] [--dry-run]\n   then: node scripts/upload-home-reel.js --upload');
    process.exit(1);
  }
  const files = fs.readdirSync(dir).filter((f) => VIDEO_EXT.test(f));
  const songs = catalog.singles.map((s) => ({ s, key: norm(s.title) }));
  const stripNum = (f) => norm(f.replace(/^\s*\d{1,2}\s*[-_.)]?\s*/, ''));
  const src = {};
  for (const id of REEL.filter((x) => x !== 'live')) {
    const song = songs.find((x) => x.s.id === id); if (!song) continue;
    // exact title first, then a file that starts/ends with it (and isn't a longer title, e.g. Stay Up vs Stay Up 2)
    const hit = files.find((f) => stripNum(f) === song.key) || files.find((f) => {
      const n = stripNum(f);
      return (n.startsWith(song.key) || n.endsWith(song.key)) && !songs.some((o) => o.key.length > song.key.length && (n.startsWith(o.key) || n.endsWith(o.key)));
    });
    if (hit) src[id] = path.join(dir, hit);
  }
  const ffmpeg = findFfmpeg();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lw-home-'));
  const live = arg('--live');
  if (live && fs.existsSync(live)) src.live = live;
  else if (!process.argv.includes('--dry-run')) {
    process.stdout.write('No --live file: using the performance clip already online (848×478)… ');
    const r = await fetch(MEDIA + 'wolves/lazy-jo-performance.mp4');
    if (r.ok) { const f = path.join(tmp, 'live.mp4'); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); src.live = f; console.log('ok'); } else console.log(`failed (${r.status})`);
  }
  const starts = { ...PICKED };
  for (const s of catalog.singles) if (s.youtube && Number.isFinite(s.youtube.start) && !(s.id in starts)) starts[s.id] = s.youtube.start;
  for (const a of args('--start')) {
    const [t, v] = a.split('=');
    const song = songs.find((x) => x.key === norm(t) || x.s.id === t.trim());
    const id = /^live$/i.test(t.trim()) ? 'live' : song?.s.id;
    if (!id || !/^\d+(:\d+){0,2}(\.\d+)?$/.test((v || '').trim())) { console.error(`--start "${a}": unknown video or time (use "Title=m:ss")`); process.exit(1); }
    starts[id] = toSec(v.trim());
  }
  console.log('');
  for (const id of REEL) console.log(`${id.padEnd(20)} ← ${src[id] ? path.basename(src[id]) : 'NOT FOUND'}${src[id] ? `  (from ${Math.floor((starts[id] ?? 30) / 60)}:${String((starts[id] ?? 30) % 60).padStart(2, '0')})` : ''}`);
  const missing = REEL.filter((id) => !src[id]);
  if (process.argv.includes('--dry-run')) { console.log('\nDry run only. Run again without --dry-run to cut the files.'); return; }
  if (missing.length) { console.error(`\nMissing: ${missing.join(', ')}. The file names need the song title in them.`); process.exit(1); }
  if (!ffmpeg) { console.error('\nffmpeg not found. Run this once in this folder, then try again:\n  npm.cmd install --no-save ffmpeg-static'); process.exit(1); }

  fs.mkdirSync(path.join(OUT, 'videos'), { recursive: true });
  const crops = {};
  for (const id of REEL) {
    const d = duration(ffmpeg, src[id]);
    // the reel cut starts a few seconds into the picked moment
    let s = (starts[id] ?? 30) + (id === 'live' ? 0 : 4);
    if (d && s + 30 > d) s = Math.max(0, Math.floor(d - 30));
    starts[id] = s;
    // only this cut's own 2.4 s: a longer look can run into a shot without bars and miss them
    crops[id] = bars(ffmpeg, src[id], s, CUT);
  }
  for (const [name, w, h] of [['lazy-jo-reel-wide.mp4', 1920, 1080], ['lazy-jo-reel-tall.mp4', 1080, 1920]]) {
    process.stdout.write(`\nCutting ${name} (${w}×${h})… `);
    const inputs = REEL.flatMap((id) => ['-ss', String(starts[id]), '-t', String(CUT), '-i', src[id]]);
    const chains = REEL.map((id, i) => `[${i}:v]${cover(crops[id], w, h)},trim=duration=${CUT},setpts=PTS-STARTPTS[v${i}]`).join(';');
    run(ffmpeg, [...inputs, '-filter_complex', `${chains};${REEL.map((_, i) => `[v${i}]`).join('')}concat=n=${REEL.length}:v=1:a=0,format=yuv420p[out]`,
      '-map', '[out]', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '9M', '-bufsize', '18M', '-profile:v', 'high', '-movflags', '+faststart', path.join(OUT, name)]);
    console.log(`${(fs.statSync(path.join(OUT, name)).size / 1048576).toFixed(1)} MB`);
  }
  for (const id of NO_YOUTUBE) {
    process.stdout.write(`Cutting videos/${id}-1080.mp4 (30 s with sound)… `);
    run(ffmpeg, ['-ss', String(starts[id]), '-i', src[id], '-t', '30', '-vf', `${cover(null, 1920, 1080)},format=yuv420p`,
      '-af', 'afade=t=in:d=0.4,afade=t=out:st=29:d=1', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-maxrate', '6M', '-bufsize', '12M',
      '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', path.join(OUT, 'videos', `${id}-1080.mp4`)]);
    console.log(`${(fs.statSync(path.join(OUT, 'videos', `${id}-1080.mp4`)).size / 1048576).toFixed(1)} MB`);
  }
  for (const id of REEL) {
    run(ffmpeg, ['-ss', String(starts[id] + 1), '-i', src[id], '-frames:v', '1', '-vf', cover(bars(ffmpeg, src[id], starts[id] + 1, 0.5), 1280, 720), '-q:v', '3', path.join(OUT, 'videos', `${id}-poster.jpg`)]);
  }
  console.log(`Stills: videos/<id>-poster.jpg (${REEL.length})`);
  console.log(`\nAll in ${OUT}\nLook at them first. If a cut starts at the wrong moment, run again with --start "Title=m:ss".\nWhen they look right: node scripts/upload-home-reel.js --upload`);
})();
