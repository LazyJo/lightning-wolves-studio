#!/usr/bin/env node
/*
 * A song for a JAVEDA level: makes an mp3 from a WAV and uploads it to the public Supabase
 * Storage bucket `media` as javeda/lvl<N>.mp3 (the address every level plays its song from).
 * Run it on Jo's PC, where `.env` holds SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY — never paste the key.
 *
 *   node scripts/upload-level-song.js "L:\...\3 - WAV\LIFE BE MOVING QUICK.wav" 29
 *   node scripts/upload-level-song.js song.wav 20c          # a level part with its own song (lvl20c.mp3)
 *
 * Needs ffmpeg: the one from `npm.cmd install --no-save ffmpeg-static` (already used by upload-masters.js),
 * or ffmpeg on the PATH. A short cache time, so a re-upload shows up within the hour.
 */
require('dotenv').config();
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { createClient } = require('@supabase/supabase-js');

function findFfmpeg() {
  try { const p = require('ffmpeg-static'); if (p && fs.existsSync(p)) return p; } catch { /* not installed */ }
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/)[0].trim() : null;
}

(async () => {
  const [wav, level] = process.argv.slice(2);
  if (!wav || !level || !/^\d{1,2}[a-z]?$/.test(level)) {
    console.error('Usage: node scripts/upload-level-song.js "<song.wav>" <level number, e.g. 29 or 20c>');
    process.exit(1);
  }
  if (!fs.existsSync(wav)) { console.error(`Not found: ${wav}`); process.exit(1); }
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env (run this on the PC that has them).'); process.exit(1); }
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) { console.error('ffmpeg not found. Run this once in this folder, then the same command again:\n  npm.cmd install --no-save ffmpeg-static'); process.exit(1); }

  const name = `lvl${level}.mp3`, out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'javeda-song-')), name);
  process.stdout.write(`Making ${name} from ${path.basename(wav)}… `);
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-vn', '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', out], { encoding: 'utf8' });
  if (r.status !== 0) { console.log('failed'); console.error((r.stderr || '').trim()); process.exit(1); }
  console.log(`done (${(fs.statSync(out).size / 1048576).toFixed(1)} MB)`);

  const supabase = createClient(url, key);
  process.stdout.write(`Uploading javeda/${name}… `);
  const { error } = await supabase.storage.from('media').upload(`javeda/${name}`, fs.readFileSync(out), { contentType: 'audio/mpeg', upsert: true, cacheControl: '3600' });
  if (error) { console.log('failed'); console.error(error.message); process.exit(1); }
  console.log('done');
  console.log(`${url}/storage/v1/object/public/media/javeda/${name}`);
})();
