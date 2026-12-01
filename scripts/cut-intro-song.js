#!/usr/bin/env node
/*
 * Cut a song's hook for a merch-world intro (Lazy Jo's world: the Insane hook) and put it in the PUBLIC bucket `media`.
 * Run on Jo's PC. It reads SUPABASE_SERVICE_ROLE_KEY from .env (upload-masters.js saves it there). Never paste that key in a chat.
 *
 *   node scripts/cut-intro-song.js --start 0:48 --end 1:13
 *   node scripts/cut-intro-song.js --start 0:48 --end 1:13 --song insane --out merch/insane-hook.mp3
 *   node scripts/cut-intro-song.js --start 0:48 --end 1:13 --file "L:\...\3 - WAV\32 Insane.wav"
 *
 * The full song comes from the private My Room copy (lazyjo-masters/stream/<song>.mp3, made by upload-masters.js),
 * or from --file. The cut gets a short fade in and out. Only the part between --start and --end becomes public.
 * Needs ffmpeg: installed, or once   npm.cmd install --no-save ffmpeg-static
 */
require('dotenv').config();
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { createClient } = require('@supabase/supabase-js');

const arg = (name, def) => { const i = process.argv.indexOf(name); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const toSec = (t) => String(t).trim().split(':').reduce((a, p) => a * 60 + Number(p), 0);
const song = arg('--song', 'insane'), out = arg('--out', `merch/${song}-hook.mp3`), file = arg('--file', '');
const start = arg('--start'), end = arg('--end');
if (!start || !end || !/^\d+(:\d+){0,2}(\.\d+)?$/.test(start) || !/^\d+(:\d+){0,2}(\.\d+)?$/.test(end) || toSec(end) <= toSec(start)) {
  console.error('Tell it where the hook starts and ends, e.g.:  node scripts/cut-intro-song.js --start 0:48 --end 1:13');
  process.exit(1);
}
const t0 = toSec(start), len = toSec(end) - t0;
if (len > 90) { console.error(`That's ${Math.round(len)} s - an intro hook should be under 90 s.`); process.exit(1); }

function findFfmpeg() {
  try { const p = require('ffmpeg-static'); if (p && fs.existsSync(p)) return p; } catch { /* not installed */ }
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}

(async () => {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) { console.error('ffmpeg not found. Run this once in this folder, then the same command again:\n  npm.cmd install --no-save ffmpeg-static'); process.exit(1); }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) { console.error('No SUPABASE_SERVICE_ROLE_KEY in .env yet. Run upload-masters.js once (it asks for it and saves it), then this again.'); process.exit(1); }
  const sb = createClient(process.env.SUPABASE_URL || 'https://wjvvkffroujkhbisxnab.supabase.co', key);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lw-hook-'));

  let src = file;
  if (!src) {
    process.stdout.write(`Getting the full ${song} from the private bucket… `);
    const { data, error } = await sb.storage.from(process.env.LAZYJO_MASTERS_BUCKET || 'lazyjo-masters').download(`stream/${song}.mp3`);
    if (error || !data) { console.log('not there.'); console.error(`Point it at the WAV instead: --file "path\\to\\${song}.wav"`); process.exit(1); }
    src = path.join(tmp, 'full.mp3'); fs.writeFileSync(src, Buffer.from(await data.arrayBuffer())); console.log('ok');
  } else if (!fs.existsSync(src)) { console.error(`No file at ${src}`); process.exit(1); }

  const cut = path.join(tmp, 'hook.mp3');
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(t0), '-i', src, '-t', String(len),
    '-af', `afade=t=in:d=0.25,afade=t=out:st=${Math.max(0, len - 1.5)}:d=1.5`, '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', cut], { encoding: 'utf8' });
  if (r.status !== 0) { console.error('ffmpeg failed:', (r.stderr || '').trim().split('\n').slice(-2).join(' ')); process.exit(1); }

  const { error } = await sb.storage.from('media').upload(out, fs.readFileSync(cut), { contentType: 'audio/mpeg', upsert: true, cacheControl: '300' });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (error) { console.error('Upload failed:', error.message); process.exit(1); }
  console.log(`Done: ${start}–${end} (${Math.round(len)} s) is now media/${out}. Tell Claude it's up - the intro gets timed to it.`);
})();
