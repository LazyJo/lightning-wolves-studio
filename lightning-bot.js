// ─── Lightning Bot ────────────────────────────────────────────────────────────
// The Discord bot of "Lightning Wolves Games X TML", run by this server - no bot server of its own: Discord sends
// slash commands and button taps here (an "interactions endpoint"), and pg_cron in Supabase calls the feed every
// 5 minutes. Setup, step by step: LIGHTNING-BOT.md.
//
//   /javeda   the JAVEDA card: what it is, Play, Spotify, Merch, EVEN
//   /top      the top 10 of a JAVEDA board (points, online 1v1, today's challenge)
//   /daily    today's challenge and its top 5
//   /help     what the bot does
//   /setup    (admins) welcome | rules | roles | feed | log | levels | intro - posts the welcome card, the rules,
//             the role picker, or makes this channel the JAVEDA feed / the log / the level-ups / the welcomes
//   + the community part (lightning-community.js): XP and levels (/rank, /leaderboard), 🐾 Pup → 🐺 Wolf, time
//     badges, a welcome for new members, and moderation (/warn /warnings /timeout /kick /ban /purge)
// Buttons under the role picker give and take roles (made when they don't exist yet).
// The feed: today's challenge at noon (Brussels), the song of the week on Monday from 10:00, and a new #1 on a board.
//
// Vercel environment: DISCORD_PUBLIC_KEY, DISCORD_BOT_TOKEN, DISCORD_APP_ID, LIGHTNING_BOT_KEY (one you make up,
// for /api/discord/register and the feed), optional DISCORD_GUILD_ID (default: the Lightning Wolves server).
const crypto = require('crypto');
const express = require('express');

const API = process.env.DISCORD_API_BASE || 'https://discord.com/api/v10';
const GUILD = () => process.env.DISCORD_GUILD_ID || '490308164739399681';
const SITE = 'https://lightningwolves.studio';
const JAVEDA = SITE + '/javeda/';
// the merch switch (client/src/data/merch-live.json): while it's off the cards have no Merch button
const MERCH_LIVE = require('./client/src/data/merch-live.json');
const LINKS = { spotify: 'https://open.spotify.com/playlist/57mcBqSkldvZZwS7MccYj7', merch: MERCH_LIVE.url + '?src=discord', even: 'https://www.even.biz/l/lazyjomusic' };
// each song's Spotify track and cover (i.scdn.co/image/ab67616d0000b273 + the cover), for the song of the week: the
// same as FAN_SONGS in client/public/javeda/index.html
const SONGS = {
  lvl1: ['2ZBwbS5ItzQkZseIeRwsfv', '436cbbd71602aa526ef206ef'], lvl2: ['31PRsSjiV670FTfVGGGQW7', '6a686f745db99404bfdc5ae3'], lvl3: ['4iRoG0m5A58yN2jdbykrgl', 'd4a9a4f0dfd9eb178672051a'], lvl4: ['3jcDJJ5KvAWWRumGHMkdYH', 'e8c65c4f1478f6f658ffd058'],
  lvl5: ['0rQVhkZBgDaFK5DKBwu5hs', '0fbd8093d9297c1304e1a78d'], lvl6: ['1HZ2nnG9dhNaPQBL6DCFzH', 'af22604ab3de311ed6f3afe3'], lvl7: ['4tub8La8wOUC0NLlNR2vjZ', 'd2dceac7f472348c491da3a4'], lvl8: ['55fCtR1laxHOpWKY6XVDou', '812976272e10e98423b9af93'],
  lvl9: ['5Dspumx2zeZcKudSr0YNlg', '589138caf2e58882d1c6f4f3'], lvl10: ['0eECAM3KXFZEu9S1eJcB7W', 'a22019178f7fd74188af61d1'], lvl11: ['7Fs7NSbXrdJxb4yNBso5QH', '0950a4b2806760f1f0c9ef66'], lvl12: ['5Yx0KUNYpZwgMu2yxyLsqc', '5b5d47877bb8a9ba53634d95'],
  lvl13: ['7yaqdPiQc5eI6Rw3pp6XI8', 'db7fe67944deadc6febe25f5'], lvl14: ['3JudoYCf83pUA9y0adXfoo', '4627aea216e6d4b0e4e1ba56'], lvl15: ['3Z8nes2rHTZCmQwX0vO33c', 'af52f8eed087b8f7dbb10d48'], lvl16: ['4KbGGo171rdTZaRP9lK5z0', '613971f035d43c0a85707a91'],
  lvl17: ['4wfvxrVpoGzUpOIOfQKCdN', 'd50da29606d0ac393dcb9384'], lvl18: ['5pyClDTu7iYNb7gZPf47GN', 'dc41465e4344bdf4c81add59'], lvl19: ['5iuRcBy5F511eaYkmLbyax', '4c1715b055dbb161873cc6a4'], lvl20: ['4fUNN8imB7xmuhAQuef0U5', 'be7e12889f0d63d6b9651438'],
  lvl21: ['1xc1Vhv5xOl3gSjgesjrUE', '42c07d732fd4cdbce853b39a'], lvl22: ['7K4wK4KC55o4jQGko6qYNO', 'd949e2c0074d91cd18e3b36d'], lvl23: ['2GBXBTqneBGkURddmBo0LC', '5b666a1771b149946267e72a'], lvl24: ['4Yh6oebvSv6qh5KHiva4JJ', 'cf90e2f04d4c37cc9db9fe73'],
  lvl25: ['1AdfOk03XehfThZCwliLV2', 'c9d37a11d6c10b6827388f00'], lvl26: ['0nsKZBZzAcopDKISoPqO2v', '65aa0fd42f4f1da39054f7fd'], lvl27: ['64z0RGigEH5yITKiMM1bXX', '50535ea7f848e41fd1d37b94'], lvl28: ['3ovKRWIBkciu2dtVGPOcPM', '3f7aa969f26e2895dbde7766']
};
const GOLD = 0xffd60a, BLUE = 0x2f8fe0, PINK = 0xe040fb, GREEN = 0x69f0ae;
const EPHEMERAL = 64;

// the roles people pick themselves: [key, emoji, name, what finds an existing role of that kind]
const PICKER = [
  { title: '🌍 Where are you from?', color: BLUE, roles: [
    ['na', '🌎', 'North America', /north america/i], ['sa', '🌎', 'South America', /south america/i], ['eu', '🌍', 'Europe', /europe/i],
    ['as', '🌏', 'Asia', /\basia\b/i], ['af', '🌍', 'Africa', /africa/i], ['oc', '🌏', 'Australia & Oceania', /oceania|australia/i]] },
  { title: '🎨 What do you do?', color: PINK, roles: [
    ['twitch', '👾', 'Twitch Streamer', /twitch/i], ['yt', '🔴', 'YouTuber', /youtube/i], ['artist', '🎤', 'Artist', /\bartist\b/i],
    ['producer', '🎛️', 'Producer', /producer/i], ['designer', '🎨', 'Designer', /designer/i], ['hustle', '💵', 'Hustle', /hustle/i],
    ['girl', '🎀', 'Girl', /\bgirl\b/i], ['gamer', '⚔️', 'Gamer', /\bgamers?\b/i], ['fan', '💛', 'Fan', /\bfans?\b/i]] },
  { title: '🔔 What do you want to hear about?', color: GOLD, roles: [
    ['player', '🎮', 'Player', /\bplayer\b/i], ['news', '🔔', 'JAVEDA News', /javeda news/i], ['music', '🎧', 'New Music', /new music/i]] },
  { title: '🕹️ What do you play on?', color: GREEN, roles: [
    ['ps', '🕹️', 'PlayStation', /playstation/i], ['pc', '💻', 'PC', /^\W*pc\W*$|pc gam/i], ['xbox', '🟩', 'Xbox', /xbox/i]] },
];
const ROLE = Object.fromEntries(PICKER.flatMap(g => g.roles.map(([k, e, n, re]) => [k, { emoji: e, name: n, re }])));

// ── Discord ──
async function discord(path, method = 'GET', body, again = true) {
  const r = await fetch(API + path, { method, headers: { Authorization: 'Bot ' + process.env.DISCORD_BOT_TOKEN, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (r.status === 429 && again){ await new Promise(ok => setTimeout(ok, Math.min(5000, 1000 * ((data && data.retry_after) || 1)))); return discord(path, method, body, false); }
  if (!r.ok) { const err = new Error('discord ' + method + ' ' + path + ': ' + r.status + ' ' + (data && data.message || text)); err.status = r.status; err.code = data && data.code; throw err; }
  return data;
}
// Discord signs every request with its key: no valid signature, no answer (and it tests that)
function verified(req) {
  const sig = req.get('X-Signature-Ed25519'), ts = req.get('X-Signature-Timestamp'), key = process.env.DISCORD_PUBLIC_KEY;
  if (!sig || !ts || !key || !Buffer.isBuffer(req.body)) return false;
  try {
    const spki = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(key, 'hex')]);
    return crypto.verify(null, Buffer.concat([Buffer.from(ts), req.body]), { key: spki, format: 'der', type: 'spki' }, Buffer.from(sig, 'hex'));
  } catch (e) { return false; }
}
const fmt = n => Number(n || 0).toLocaleString('en-US');
const medal = i => ['🥇', '🥈', '🥉'][i] || '`' + String(i + 1).padStart(2, ' ') + '`';
const link = (label, url, emoji) => ({ type: 2, style: 5, label, url, ...(emoji ? { emoji: { name: emoji } } : {}) });
const row = (...components) => ({ type: 1, components });
const musicRow = () => row(link('Play JAVEDA', JAVEDA, '🎮'), link('Spotify', LINKS.spotify, '🎧'), ...(MERCH_LIVE.on ? [link('Merch', LINKS.merch, '👕')] : []), link('EVEN', LINKS.even, '💜'));

// ── what the bot says ──
function javedaCard() {
  return { embeds: [{ color: GOLD, title: '🎮 JAVEDA - the playable album by Lazy Jo', url: JAVEDA,
    description: '**28 songs, 28 levels: every song is a level.** Finish one to open the next, then come back and beat your score.\n\n' +
      '🏆 A scoreboard, a daily challenge and endless mode\n🤝 Online 1v1 with your friends: Hoops, Pass It On, Love Cards, Snap, Hockey, Golf for up to 4\n' +
      '📲 Get the app: free, and it plays offline\n💯 Points are earned by playing, never by streaming',
    image: { url: JAVEDA + 'og.jpg?v=2' }, footer: { text: 'lightningwolves.studio/javeda' } }], components: [musicRow()] };
}
function welcomeCard() {
  return { embeds: [{ color: GOLD, title: '🐺 Welcome to Lightning Wolves Games X TML',
    description: 'The home of **Lazy Jo** and the Lightning Wolves: artists, producers, designers, gamers and hustlers building together.\n\n' +
      '**🎮 NEW: JAVEDA, the playable album.** 28 songs, 28 levels: every song is a level. Free in your browser, or as an app on your phone. Online 1v1, a daily challenge and a scoreboard.',
    fields: [
      { name: '1 · Read the rules', value: 'The rules channel', inline: true }, { name: '2 · Pick your roles', value: 'The roles channel', inline: true },
      { name: '3 · Say hi', value: 'Introductions', inline: true }, { name: '4 · Play & post your score', value: 'The scores channel', inline: true }],
    image: { url: JAVEDA + 'og.jpg?v=2' }, footer: { text: 'Lightning Wolves · lightningwolves.studio' } }], components: [musicRow()] };
}
function rulesCard() {
  return { embeds: [{ color: BLUE, title: '📜 The rules',
    description: [
      '**1 · Be respectful.** Treat everyone with respect. Harassment, discrimination and hate speech are not tolerated.',
      '**2 · No spamming.** No spam with messages, emojis or GIFs. Keep channels clean and on topic.',
      '**3 · Appropriate content.** No NSFW. Keep it fine for everyone.',
      '**4 · Use the right channel.** Every channel says what it\'s for at the top.',
      '**5 · Promo in its place.** Your own music and links go in up-and-coming-artists, not everywhere.',
      '', '**The pack**', '🐾 **Pup**: new here. Chat a bit and you\'re a 🐺 **Wolf** at level 5 (or in 3 days).',
      '🌙 **Pack**: close friends · 👑 **Alpha**: our supporters · ⚡ **LIGHTNING WOLVES** and ⭐ **TML**: staff, ask them when you need help.',
      'Been here a while? 🌗 **Moon Wolf** after a month, 🌕 **Full Moon** after six, ⚡ **OG Wolf** after a year.'].join('\n') }] };
}
function pickerMessages() {
  return PICKER.map(g => ({ embeds: [{ color: g.color, title: g.title, description: 'Tap to get the role. Tap again to take it off.' }],
    components: chunk(g.roles, 5).map(rs => row(...rs.map(([k, e, n]) => ({ type: 2, style: 2, custom_id: 'role:' + k, label: n, emoji: { name: e } })))) }));
}
const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), []);
const help = () => ({ embeds: [{ color: BLUE, title: '⚡ Lightning Bot', description:
  '`/javeda` JAVEDA, the playable album\n`/top` the top 10 of a board\n`/daily` today\'s challenge\n`/rank` your level · `/leaderboard` the most active wolves\n`/regions` where the members come from\n`/link` your JAVEDA player, for the 🏆 Top 10, 💿 28/28, 🎟️ Pass and 🏆 Weekly Champion roles · `/unlink`\n\n' +
  'Mods: `/warn` `/warnings` `/timeout` `/kick` `/ban` `/purge`\nAdmins: `/setup welcome | rules | roles | feed | log | levels | intro`' }], flags: EPHEMERAL });

// ── JAVEDA, from the database ──
async function levelName(sb, id) {
  const { data } = await sb.from('javeda_levels').select('num, title').eq('id', id).maybeSingle();
  if (!data) return id;
  const part = (id.match(/^lvl\d+([b-z])$/) || [])[1];
  return 'Level ' + data.num + (part ? ' · Part ' + (part.charCodeAt(0) - 96) : '') + ' · ' + data.title;
}
async function today(sb) { const { data } = await sb.rpc('javeda_daily'); return data || null; }
async function board(sb, kind) {
  if (kind === 'online') {
    const { data } = await sb.from('javeda_1v1_board').select('username, wins, losses').gt('wins', 0).order('wins', { ascending: false }).limit(10);
    return { title: '🤝 Online 1v1 - most wins', rows: (data || []).map(r => [r.username, fmt(r.wins) + ' W · ' + fmt(r.losses) + ' L']) };
  }
  if (kind === 'daily') {
    const d = await today(sb); if (!d) return { title: '📅 Today\'s challenge', rows: [] };
    const { data } = await sb.from('javeda_daily_board').select('username, best_score').eq('day', d.day).order('best_score', { ascending: false }).limit(10);
    return { title: '📅 Today\'s challenge - ' + await levelName(sb, d.level), rows: (data || []).map(r => [r.username, fmt(r.best_score)]) };
  }
  const { data } = await sb.from('javeda_board').select('username, points').gt('points', 0).order('points', { ascending: false }).limit(10);
  return { title: '🏆 JAVEDA - points', rows: (data || []).map(r => [r.username, fmt(r.points) + ' pts']) };
}
function boardCard(b) {
  return { embeds: [{ color: GOLD, title: b.title, url: JAVEDA,
    description: b.rows.length ? b.rows.map((r, i) => medal(i) + ' **' + r[0] + '** - ' + r[1]).join('\n') : 'Nobody on this board yet. Be the first!',
    footer: { text: 'Make a free account in JAVEDA to get on the board' } }], components: [row(link('Play JAVEDA', JAVEDA, '🎮'))] };
}

// ── state the bot keeps (which channel is the feed, what it already said): table lightning_bot_state ──
async function getState(sb, key) { const { data } = await sb.from('lightning_bot_state').select('value').eq('key', key).maybeSingle(); return data ? data.value : null; }
async function setState(sb, key, value) { await sb.from('lightning_bot_state').upsert({ key, value, updated_at: new Date().toISOString() }); }

// ── roles: find it by name (any emoji around it), or make it ──
let rolesCache = null, rolesAt = 0;
async function guildRoles(force) {
  if (force || !rolesCache || Date.now() - rolesAt > 60000) { rolesCache = await discord('/guilds/' + GUILD() + '/roles'); rolesAt = Date.now(); }
  return rolesCache;
}
async function roleFor(key) {
  const def = ROLE[key]; if (!def) return null;
  let r = (await guildRoles()).find(x => def.re.test(x.name) && !x.managed);
  if (!r) { r = await discord('/guilds/' + GUILD() + '/roles', 'POST', { name: def.emoji + ' ' + def.name, mentionable: key === 'news' || key === 'music' }); rolesCache = null; }
  return r;
}
async function toggleRole(i, key) {
  const def = ROLE[key]; if (!def || !i.member) return 'That button is from an old message.';
  const role = await roleFor(key), has = (i.member.roles || []).includes(role.id), path = '/guilds/' + GUILD() + '/members/' + i.member.user.id + '/roles/' + role.id;
  try { await discord(path, has ? 'DELETE' : 'PUT'); }
  catch (e) { if (e.code === 50013) return '⚠️ I can\'t give **' + role.name + '** yet: staff, drag the Lightning Bot role above it in Server Settings → Roles.'; throw e; }
  return has ? 'Took off **' + role.name + '**.' : '✅ You got **' + role.name + '**.';
}

// ── the community part: levels, ranks, badges, welcomes, moderation ──
const C = require('./lightning-community')({ discord, GUILD, getState, setState, guildRoles, EPHEMERAL, GOLD, BLUE });
const L = require('./lightning-link')({ discord, GUILD, guildRoles, EPHEMERAL });

// ── the slash commands (registered by /api/discord/register) ──
const COMMANDS = [
  { name: 'javeda', description: 'JAVEDA - the playable album by Lazy Jo' },
  { name: 'top', description: 'The top 10 of a JAVEDA board', options: [{ type: 3, name: 'board', description: 'Which board', required: false,
    choices: [{ name: 'Points', value: 'points' }, { name: 'Online 1v1', value: 'online' }, { name: 'Today\'s challenge', value: 'daily' }] }] },
  { name: 'daily', description: 'Today\'s JAVEDA challenge' },
  { name: 'help', description: 'What Lightning Bot does' },
  { name: 'regions', description: 'Where the members of this server come from' },
  { name: 'setup', description: 'Admins: post the welcome, rules or role picker here, or make this channel the JAVEDA feed',
    default_member_permissions: '8', dm_permission: false,
    options: ['welcome', 'rules', 'roles', 'feed', ...Object.keys(C.SETUP)].map(n => ({ type: 1, name: n, description: { welcome: 'Post the welcome card in this channel', rules: 'Post the rules in this channel',
      roles: 'Post the role picker in this channel', feed: 'Make this channel the JAVEDA feed (daily challenge, new #1s)', ...C.SETUP }[n] })) },
  ...C.COMMANDS,
  ...L.COMMANDS,
];

async function command(i, sb) {
  const name = i.data.name;
  if (name === 'javeda') return javedaCard();
  if (name === 'help') return help();
  if (name === 'regions') { if (!sb) return offline(); return regionsCard(await getState(sb, 'role_counts')); }
  if (name === 'top') { if (!sb) return offline(); const opt = (i.data.options || []).find(o => o.name === 'board'); return boardCard(await board(sb, opt ? opt.value : 'points')); }
  if (name === 'daily') {
    if (!sb) return offline();
    const d = await today(sb); if (!d) return { content: 'No challenge today.', flags: EPHEMERAL };
    const b = await board(sb, 'daily');
    return { embeds: [{ color: GOLD, title: '📅 Today\'s JAVEDA challenge', url: JAVEDA, description: '**' + await levelName(sb, d.level) + '**\nThe same level for everyone today, with its own board - empty again tomorrow.\n\n' +
      (b.rows.length ? b.rows.slice(0, 5).map((r, n) => medal(n) + ' **' + r[0] + '** - ' + r[1]).join('\n') : 'Nobody has played it yet today. Be the first!') }], components: [row(link('Play today\'s challenge', JAVEDA, '🎮'))] };
  }
  if (name === 'setup') {
    const sub = i.data.options && i.data.options[0] && i.data.options[0].name, ch = i.channel_id || (i.channel && i.channel.id);
    if (sub === 'welcome') { await discord('/channels/' + ch + '/messages', 'POST', welcomeCard()); return done('Posted the welcome card.'); }
    if (sub === 'rules') { await discord('/channels/' + ch + '/messages', 'POST', rulesCard()); return done('Posted the rules.'); }
    if (sub === 'roles') { for (const m of pickerMessages()) await discord('/channels/' + ch + '/messages', 'POST', m); return done('Posted the role picker. The roles are made when someone first taps them.'); }
    if (sub === 'feed') { if (!sb) return offline(); await setState(sb, 'feed_channel', ch); return done('This channel is the JAVEDA feed now: today\'s challenge at noon, the song of the week on Monday, and every new #1.'); }
    if (C.SETUP[sub]) { if (!sb) return offline(); return done(await C.setup(sub, ch, sb)); }
  }
  const r = await C.command(i, sb); if (r) return r;
  const l = await L.command(i, sb); if (l) return l;
  return { content: 'I don\'t know that one.', flags: EPHEMERAL };
}
const done = text => ({ content: '✅ ' + text, flags: EPHEMERAL });
// /regions: the region roles from the picker, with how many members have each (counted every 5 minutes)
async function regionsCard(rc) {
  if (!rc || !rc.counts) return { content: 'Still counting. Try again in 5 minutes.', flags: EPHEMERAL };
  const roles = await guildRoles(), rows = PICKER[0].roles.map(([, e, n, re]) => {
    const r = roles.find(x => re.test(x.name) && !x.managed); return { e, n, c: r ? rc.counts[r.id] || 0 : 0 }; }).sort((a, b) => b.c - a.c);
  const max = Math.max(1, ...rows.map(r => r.c)), picked = rows.reduce((t, r) => t + r.c, 0);
  return { embeds: [{ color: BLUE, title: '🌍 Where the wolves come from', description: rows.map(r => r.e + ' **' + r.n + '** · ' + r.c.toLocaleString('en-US') + '\n' +
      '▰'.repeat(Math.round(10 * r.c / max)) + '▱'.repeat(10 - Math.round(10 * r.c / max))).join('\n') +
    '\n\n' + picked.toLocaleString('en-US') + ' of ' + Number(rc.humans || 0).toLocaleString('en-US') + ' members picked a region. Pick yours in the role picker.',
    timestamp: rc.at }] };
}
const offline = () => ({ content: 'JAVEDA\'s database can\'t be reached right now. Try again in a bit.', flags: EPHEMERAL });

// ── the feed: today's challenge (from noon, Brussels) and a new #1 ──
async function feed(sb) {
  const ch = process.env.DISCORD_FEED_CHANNEL || await getState(sb, 'feed_channel');
  if (!ch) return { posted: [], note: 'no feed channel yet: /setup feed in the channel' };
  const posted = [], post = async (m, what) => { await discord('/channels/' + ch + '/messages', 'POST', m); posted.push(what); };
  const d = await today(sb);
  const hour = process.env.LIGHTNING_BOT_TEST_HOUR ? +process.env.LIGHTNING_BOT_TEST_HOUR : +new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hour: '2-digit', hour12: false }).format(new Date());
  if (d && hour >= 12 && (await getState(sb, 'daily_posted')) !== d.day) {
    const news = (await guildRoles().catch(() => [])).find(r => ROLE.news.re.test(r.name));
    await post({ content: news ? '<@&' + news.id + '>' : undefined, allowed_mentions: { roles: news ? [news.id] : [] },
      embeds: [{ color: GOLD, title: '📅 Today\'s JAVEDA challenge is up', url: JAVEDA, description: '**' + await levelName(sb, d.level) + '**\nThe same level for everyone today. Get on today\'s board before midnight!' }],
      components: [row(link('Play today\'s challenge', JAVEDA, '🎮'))] }, 'daily');
    await setState(sb, 'daily_posted', d.day);
  }
  // the weekly tournament: from Monday 10:00 the week's song; once Sunday 20:00 has passed, the winner (javeda_weekly_close
  // gives them their Pass). A week nobody played closes quietly.
  // (locked until JAVEDA has 100 downloads: wk.on is false, and nothing is closed or announced)
  let wk = null; try { const r = await sb.rpc('javeda_weekly'); wk = r && r.data; } catch (e) {}
  if (wk && wk.on !== false) {
    const prev = new Date(Date.parse(wk.week + 'T12:00:00Z') - 7 * 864e5).toISOString().slice(0, 10), toClose = wk.open ? prev : wk.week;
    if ((await getState(sb, 'weekly_closed')) !== toClose) {
      const { data: w, error } = (await sb.rpc('javeda_weekly_close', { p_week: toClose }).catch(e => ({ error: e }))) || {};
      if (!error && w) {
        if (w.players > 0 && w.username) {
          const medal = ['🥇', '🥈', '🥉'], who = await discordNames(sb, (w.top || []).map(t => t.user_id));
          await post({ embeds: [{ color: GOLD, title: '🏆 This week\'s JAVEDA champion: ' + w.username, url: JAVEDA,
            description: (who[w.user_id] ? '<@' + who[w.user_id] + '> ' : '') + '**' + w.username + '** won the weekly tournament on **' + await levelName(sb, w.level) + '** with **' +
              fmt(w.best_score) + '**' + (w.prize === 'pass' ? ' and wins a ⚡ **JAVEDA Pass**!' : '!') + '\n\n' +
              (w.top || []).map((t, n) => medal[n] + ' ' + (who[t.user_id] ? '<@' + who[t.user_id] + '> ' : '') + '**' + t.username + '** · ' + fmt(t.best_score)).join('\n') +
              '\n\n' + w.players + ' player' + (w.players === 1 ? '' : 's') + ' this week. A new song starts on Monday.' }],
            allowed_mentions: { users: Object.values(who) } }, 'weekly-winner');
        }
        await setState(sb, 'weekly_closed', toClose);
      }
    }
    if (wk.open && hour >= 10 && (await getState(sb, 'weekly_posted')) !== wk.week) {
      const news = (await guildRoles().catch(() => [])).find(r => ROLE.news.re.test(r.name));
      await post({ content: news ? '<@&' + news.id + '>' : undefined, allowed_mentions: { roles: news ? [news.id] : [] },
        embeds: [{ color: GOLD, title: '🏆 This week\'s JAVEDA tournament', url: JAVEDA, description: '**' + await levelName(sb, wk.level) + '**\nOne song all week, as many tries as you like. ' +
          'The best score on **Sunday at 20:00** wins a ⚡ **JAVEDA Pass**.' + (wk.last && wk.last.username ? '\nLast week\'s champion: **' + wk.last.username + '**.' : '') }],
        components: [row(link('Play the tournament', JAVEDA, '🏆'))] }, 'weekly');
      await setState(sb, 'weekly_posted', wk.week);
    }
  }
  // the song of the week (javeda_song_week; Jo 2026-11-15 "Lightning bot can do that"): from Monday 10:00 (Brussels) the
  // week's song, once, with its own Spotify button. A late start (the feed down on Monday, or the bot new mid-week)
  // still posts it until Wednesday, never later in the week.
  try {
    const { data: sw } = (await sb.rpc('javeda_song_week').catch(() => ({}))) || {};
    const wkDay = sw && sw.level ? String(sw.week || '').slice(0, 10) : '';
    const day = process.env.LIGHTNING_BOT_TEST_DAY || new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels' }).format(new Date());
    const into = /^\d{4}-\d{2}-\d{2}$/.test(wkDay) ? Math.round((Date.parse(day) - Date.parse(wkDay)) / 864e5) : -1;   // 0 = its Monday
    if (into >= 0 && into <= 2 && (into > 0 || hour >= 10) && (await getState(sb, 'songweek_posted')) !== wkDay) {
      const news = (await guildRoles().catch(() => [])).find(r => ROLE.news.re.test(r.name));
      const { data: lv } = await sb.from('javeda_levels').select('num').eq('id', sw.level).maybeSingle();
      const sp = lv && SONGS['lvl' + lv.num], end = Math.floor(Date.parse(sw.ends_at) / 1000);
      await post({ content: news ? '<@&' + news.id + '>' : undefined, allowed_mentions: { roles: news ? [news.id] : [] },
        embeds: [{ color: GOLD, title: '🎵 This week\'s JAVEDA song', url: JAVEDA, description: '**' + await levelName(sb, sw.level) + '**\n' +
          '**Double points** all week on everything you play from this song. Until Sunday at midnight (Brussels)' + (end > 0 ? ', <t:' + end + ':R>.' : '.'),
          ...(sp ? { thumbnail: { url: 'https://i.scdn.co/image/ab67616d0000b273' + sp[1] } } : {}) }],
        components: [row(link('Play it', JAVEDA, '🎮'), ...(sp ? [link('Listen on Spotify', 'https://open.spotify.com/track/' + sp[0], '🎧')] : []))] }, 'songweek');
      await setState(sb, 'songweek_posted', wkDay);
    }
  } catch (e) {}
  // season events (javeda_event_now / javeda_event_close_due): the start, the double points weekend, and when one ends its top 3
  const EVN = { winter: ['❄️', 'Winter event'], valentine: ['💘', 'Valentine event'], spring: ['🌸', 'Spring event'], summer: ['☀️', 'Summer event'], halloween: ['🎃', 'Halloween event'], autumn: ['🍂', 'Autumn event'] };
  const EVX = { winter: 'Snow, an advent calendar with a gift every day until the 24th, and the Snow Saucer picture for playing on 5 days.',
    valentine: 'Hearts everywhere, and inviting a friend gives you **two keys each** instead of one.', spring: 'Blossoms, and the Blossom Saucer picture for playing on 5 days.',
    summer: 'Sunset skies, fireflies, and the Sunset Saucer picture for playing on 5 days.', halloween: 'Bats, pumpkins, and the Pumpkin Saucer picture for playing on 5 days.',
    autumn: 'Falling leaves, warm colours, and the Maple Saucer picture for playing on 5 days.' };
  let ev = null; try { const r = await sb.rpc('javeda_event_now'); ev = r && r.data; } catch (e) {}
  // (not while the events wait for JAVEDA's goals, ev.on = false: the start post comes the day they open)
  if (ev && ev.on !== false && EVN[ev.kind] && hour >= 10) try {
    const [em, nm] = EVN[ev.kind], news = () => guildRoles().catch(() => []).then(rs => rs.find(r => ROLE.news.re.test(r.name)));
    if ((await getState(sb, 'event_posted')) !== ev.event) {
      const n = await news();
      await post({ content: n ? '<@&' + n.id + '>' : undefined, allowed_mentions: { roles: n ? [n.id] : [] },
        embeds: [{ color: GOLD, title: em + ' The JAVEDA ' + nm + ' has started', url: JAVEDA, description: EVX[ev.kind] + '\n\nEvery run counts for the event board: ' +
          (ev.merch ? 'the winner gets **Lazy Jo merch**' : 'the winner gets a **discount code** for the merch shop') + ', and the top 3 each get a 🔑 key to open a song.' +
          '\nDouble points weekend: **' + new Date(ev.double_from).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Brussels' }) + '**.' }],
        components: [row(link('Play the event', JAVEDA, em))] }, 'event');
      await setState(sb, 'event_posted', ev.event);
    }
    if (ev.double && (await getState(sb, 'double_posted')) !== ev.event) {
      const n = await news();
      await post({ content: n ? '<@&' + n.id + '>' : undefined, allowed_mentions: { roles: n ? [n.id] : [] },
        embeds: [{ color: GOLD, title: '⚡ Double points weekend', url: JAVEDA, description: 'Every run in JAVEDA pays **double points** this weekend - and they count double on the ' + em + ' event board too.' }],
        components: [row(link('Play now', JAVEDA, '⚡'))] }, 'event-double');
      await setState(sb, 'double_posted', ev.event);
    }
  } catch (e) {}
  try {
    const { data: closed } = (await sb.rpc('javeda_event_close_due').catch(e => ({ error: e }))) || {};
    for (const c of (Array.isArray(closed) ? closed : [])) {
      if (!c.players || !EVN[c.kind] || !(c.top || []).length) continue;
      const [em, nm] = EVN[c.kind], medal = ['🥇', '🥈', '🥉'], who = await discordNames(sb, c.top.map(t => t.user_id));
      await post({ embeds: [{ color: GOLD, title: em + ' The ' + nm + ' is over', url: JAVEDA,
          description: c.top.map(t => medal[t.place - 1] + ' ' + (who[t.user_id] ? '<@' + who[t.user_id] + '> ' : '') + '**' + t.username + '** · ' + fmt(t.points) + ' points' +
            (t.prize === 'merch' ? ' · wins **Lazy Jo merch** and a 🔑 key' : t.prize === 'discount' ? ' · wins a discount code and a 🔑 key' : ' · wins a 🔑 key')).join('\n') +
            '\n\n' + c.players + ' player' + (c.players === 1 ? '' : 's') + ' took part. The keys are already in their accounts; the winner finds the code on the JAVEDA page.' }],
        allowed_mentions: { users: Object.values(who) } }, 'event-winners');
    }
  } catch (e) {}
  // who is #1 now; the first run only remembers (no flood of "new #1" when the bot starts)
  const tops = (await getState(sb, 'tops')) || {}, now = {};
  for (const kind of ['points', 'online', 'daily']) {
    const b = await board(sb, kind); const first = b.rows[0]; if (!first) continue;
    now[kind] = (kind === 'daily' && d ? d.day + ':' : '') + first[0];
    if (tops[kind] !== undefined && tops[kind] !== now[kind]) {
      // who they passed (on the daily board only someone from today counts)
      const prev = String(tops[kind] || ''), sameDay = kind !== 'daily' || (d && prev.startsWith(d.day + ':'));
      const was = sameDay ? prev.replace(/^\d{4}-\d{2}-\d{2}:/, '') : '';
      await post({ embeds: [{ color: GOLD, title: '🏆 New #1: ' + first[0], url: JAVEDA,
        description: '**' + first[0] + '** is the new #1 on **' + b.title.replace(/^\S+\s/, '') + '** with ' + first[1] + (was && was !== first[0] ? ', passing **' + was + '**' : '') + '.' }],
        components: [row(link('Beat it', JAVEDA, '🎮'))] }, 'top:' + kind);
    }
  }
  await setState(sb, 'tops', { ...tops, ...now });
  return { posted };
}

// Discord ids of JAVEDA players who linked their account (javeda_discord_links), for mentions: { user_id: discord id }
async function discordNames(sb, ids) {
  const want = (ids || []).filter(Boolean); if (!want.length) return {};
  let data = null; try { const r = await sb.from('javeda_discord_links').select('user_id, discord_id').in('user_id', want); data = r && r.data; } catch (e) {}
  return Object.fromEntries((data || []).map(r => [r.user_id, r.discord_id]));
}

// ── the routes ──
function mount(app, getSb) {
  // Discord: commands and button taps (the raw body, for the signature)
  app.post('/api/discord/interactions', express.raw({ type: '*/*', limit: '1mb' }), async (req, res) => {
    if (!verified(req)) return res.status(401).send('bad signature');
    let i; try { i = JSON.parse(req.body.toString('utf8')); } catch (e) { return res.status(400).send('bad json'); }
    if (i.type === 1) return res.json({ type: 1 });                                  // Discord checking the address
    try {
      if (i.type === 2) return res.json({ type: 4, data: await command(i, getSb()) });
      if (i.type === 3 && /^role:/.test(i.data.custom_id)) return res.json({ type: 4, data: { content: await toggleRole(i, i.data.custom_id.slice(5)), flags: EPHEMERAL } });
      return res.json({ type: 4, data: { content: 'Nothing to do here.', flags: EPHEMERAL } });
    } catch (e) {
      console.error('lightning bot:', e);
      return res.json({ type: 4, data: { content: '⚠️ Something went wrong: ' + String(e.message || e).slice(0, 300), flags: EPHEMERAL } });
    }
  });
  // the database alarm (lightning-health.js), called every 5 minutes from outside
  app.get('/api/health', require('./lightning-health')({ discord, GUILD }));
  const keyOk = req => !!process.env.LIGHTNING_BOT_KEY && (req.get('x-lightning-key') || req.query.key) === process.env.LIGHTNING_BOT_KEY;
  // once (and after a change to the commands): put the slash commands in the server
  app.get('/api/discord/register', async (req, res) => {
    if (!keyOk(req)) return res.status(401).json({ error: 'key' });
    try { const app = '/applications/' + process.env.DISCORD_APP_ID;
      const r = await discord(app + '/guilds/' + GUILD() + '/commands', 'PUT', COMMANDS);
      // the old Lightning Bot's global commands would show up next to these twice: take them out
      const old = (await discord(app + '/commands')) || [];
      if (old.length) await discord(app + '/commands', 'PUT', []);
      res.json({ ok: true, commands: r.map(c => '/' + c.name), removed_old: old.map(c => '/' + c.name) }); }
    catch (e) { res.status(500).json({ error: e.message }); }
  });
  // every 5 minutes, from pg_cron: the feed
  app.post('/api/discord/feed', express.json(), async (req, res) => {
    if (!keyOk(req)) return res.status(401).json({ error: 'key' });
    const sb = getSb(); if (!sb) return res.status(503).json({ error: 'no database' });
    try { const f = await feed(sb); f.community = await C.tick(sb); try { f.links = await L.sync(sb); } catch (e) { f.links = ['failed: ' + e.message]; } res.json(f); } catch (e) { console.error('lightning bot feed:', e); res.status(500).json({ error: e.message }); }
  });
}

module.exports = { mount, COMMANDS, PICKER, _test: { feed, command, toggleRole, verified, C } };
