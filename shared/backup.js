/* Band Arcade: BACKUP CODES. Everything the arcade remembers lives on ONE device (localStorage). A code carries it to
   another device, or keeps it safe. Two kinds, both typed with the same 32 characters (no 0/O or 1/I to mix up):
     23456789ABCDEFGHJKLMNPQRSTUVWXYZ
   Codes ignore spaces, dashes and lower case, and every code has a checksum, so a typo is caught ("That code doesn't
   look right. Check each letter.") instead of loading the wrong progress.

   1. THE ARCADE QUEST SAVE CODE (short: 85 characters, 17 groups of 5; older ones were 80, 65, 60, 45, 40 or 25). Shown at every Save
      Jukebox and in the backup panel; ENTER SAVE CODE on Arcade Quest's title screen restores it.
      FORMAT (version 1): 125 bits, most significant bit first, 5 bits per character:
        version 4 · level 6 (1–63) · xp 9 (0–511) · tokens 11 (0–2047) · items 3 each (0–7, QUEST_V1.items order)
        · roster 1 each (QUEST_V1.roster) · flags 1 each (QUEST_V1.flags) · manor ghosts helped 1 each
        (QUEST_V1.ghosts) · last jukebox 3 (0 = none, else QUEST_V1.jukeboxes) · stars turned into tokens 11
        · zero padding to 110 bits · checksum 15 (CRC-32 of 'BAQ' + the 110 bits as bytes, low 15 bits).
      The lists below are PART OF THE FORMAT: never reorder or remove an entry. A future episode that needs more
      adds a NEW version (4-bit version field) with its own lists, and keeps reading version 1.
      Not in the code (they come back fresh): HP (full), battle counts (rebuilt), which star source was turned in
      (the total is kept and spread over this device's star sources at the Token Booth), settings.
      VERSION 2 (40 characters, 8 groups of 5; version 1 codes still load): 200 bits =
        the version-1 fields in the same order (version = 2) · charms owned 1 each (QUEST_V2.charms, 8 places)
        · charms equipped 3 + 3 (0 = empty slot, else 1 + the index in QUEST_V2.charms) · avatar items unlocked 1 each
        (QUEST_V2.cosmetics: bought at the Token Booth or earned; they load as owned) · avatar items worn 1 each (same
        list) · zero padding to 185 bits · checksum 15 (as above). Same rule: only ever ADD to the end of a list,
        while it still fits in the padding (5 bits free: 2 more avatar items).
      VERSION 3 (45 characters, 9 groups of 5): the version-2 layout (version = 3) with a longer item list,
        QUEST_V3.cosmetics = QUEST_V2's list + the newer Token Booth items, zero padding to 210 bits, checksum 15.
        FROZEN: QUEST_V3 never changes again (old version-3 codes must keep reading exactly the same).
      VERSION 4 (60 characters, 12 groups of 5): the version-3 layout (version = 4) with QUEST_V4.cosmetics = QUEST_V3's
        list + the Tumblers, zero padding to 285 bits, checksum 15. FROZEN, like V1–V3.
      VERSION 5 (65 characters, 13 groups of 5; versions 1–4 still load, each with its own
        frozen list and field sizes, so an old code gives exactly the result it always did). THE SHARED WALLET (shared/
        tokens.js: the Prize Counter and the Token Booth spend the same tokens) can hold more than 2047, so tokens and
        stars turned in get 16 bits each (0–65535):
          version 4 · level 6 · xp 9 · TOKENS 16 · items 3 each · roster · flags · ghosts · last jukebox 3
          · stars turned into tokens 16 (= 116 bits) · charms owned 8 · equipped 3 + 3 (= 130 bits)
          · avatar items unlocked 1 each (QUEST_V5.cosmetics) · worn 1 each · zero padding to 310 bits · checksum 15.
        Room for 90 items (2 bits each after the 130 bits): QUEST_V5.cosmetics = QUEST_V4's list + the seasonal shop.
        FROZEN since version 6, like V1–V4.
      VERSION 6 (80 characters, 16 groups of 5; versions 1–5 still load, each exactly as before): Episode 2, THE
        SHOWTIME STAGE. The version-5 layout's first 130 bits (version = 6; the last jukebox
        indexes QUEST_V6.jukeboxes = QUEST_V1's + the Showtime Stage's), then THE EPISODE 2 BLOCK (90 bits, always at
        bit 130):
          episode last played 2 (1 | 2) · Episode 2 story flags 1 each (QUEST_V6.flags, 20 places)
          · Episode 2 machines 2 each (QUEST_V6.machines, 22 places: 0 = not helped, 1 = befriended, 2 = powered down)
          · Episode 2 friends 1 each (QUEST_V6.roster, 12 places) · Episode 2 charms owned 1 each (QUEST_V6.charms,
          6 places) · equipped 3 + 3 (0 = not an Episode 2 charm, else 1 + the index in QUEST_V6.charms; it wins over
          the version-2 slot field, which is 0 then)   (= 220 bits)
        then avatar items unlocked 1 each (QUEST_V6.cosmetics) · worn 1 each · zero padding to 385 bits · checksum 15.
        Room for 82 items: QUEST_V6.cosmetics = QUEST_V5's list (frozen); a new {shop} item goes at the END of
        QUEST_V6.cosmetics. Every QUEST_V6 list is reserved for the whole episode NOW (ids the later build steps use),
        so later steps add nothing to the layout: only ever append to a list while it has places left. FROZEN since
        version 7 (its cosmetics list included; the Episode 2 lists stay shared with version 7, append-only).
      VERSION 7 (what the game makes now: 85 characters, 17 groups of 5; versions 1–6 still load, each exactly as
        before): INSTRUMENT TIERS and UPGRADES (designed by a Raven Band student). The version-6 layout's first 220 bits
        (version = 7), then THE GEAR BLOCK (15 bits, always at bit 220):
          tiers owned 1 each (QUEST_V7.tiers: metal, diamond; Rusty is everyone's, the Perfect can't be owned)
          · NOTE SHARDS not yet spent 7 (0–127: a whole game earns 54) · POWER UP step 3 · CALM UP step 3   (= 235 bits)
        then avatar items unlocked 1 each (QUEST_V7.cosmetics) · worn 1 each · zero padding to 410 bits · checksum 15.
        WHY IT GROWS BY 5 CHARACTERS: the 15 new bits don't fit version 6's padding (it had 1 bit left after its 82
        items), and a code is whole groups of 5 characters (25 bits): one more group = 25 bits = the gear's 15 + room for
        5 more avatar items (87 in all). An older code has no gear: arcade-quest/engine/save.js derives it the way the
        save repair does (Metal at ep1Done, the Shards of the enemies it helped, no upgrades).
   2. THE ARCADE BACKUP CODE (long: EVERYTHING on the device: stars and progress for every game and instrument,
      skins unlocked and equipped, settings, the Arcade Quest save). Too long to type comfortably, so the panel
      has a COPY button (and shows the short Quest code too).
      FORMAT: 'BKP' + format letter ('A' = format 1) + 'Z' (deflate-raw, CompressionStream) or 'R' (plain) + the
      bytes of JSON {v: 1, at: <time>, data: <Arcade.store.exportAll()>} in base-32 + 7 characters of CRC-32.
      Shown in groups of 5. Restoring asks first ("This will replace this device's progress. Continue?"), then
      replaces everything (Arcade.store.importAll) and reloads the page.
   Arcade.Backup.open({make})      the BACKUP / RESTORE panel (arcade floor sound panel, Select Player's player card;
                                   make: true = the code is made at once, ready to copy: the lobby's SAVE NOW)
   SAVING (shared/backup-nudge.js): COPY that worked, SAVE TO FILE (band-arcade-backup-YYYY-MM-DD.txt: the code, the date,
   the instrument, the 3 restore steps; made in the browser, no network; iPad: the share sheet where it can share files)
   and a restored code each call Arcade.BackupNudge.saved(). "Last saved: Oct 3" / "Never saved on this device" on top.
   RESTORE also takes that file: "Open a backup file" finds the code in it and runs the same check as a typed code.
   THE PANEL'S TOP: THIS DEVICE (picture, player name, instrument · stars, last played), "Last saved", and "Restored from a
   backup code on Nov 30" after a restore. RESTORE shows THE RESTORE PREVIEW (this device vs the backup) before it asks,
   and UNDO LAST RESTORE puts back what was here before the last restore (see WHOSE PROGRESS IS THIS? below).
   Arcade.Backup.summary(data) / applyRestore(data) / undoRestore() / confirmRestore(res) / lastRestore()
   Arcade.Backup.button(el, cls)   adds a BACKUP / RESTORE button to el
   Arcade.Backup.questEncode(save) -> 85 characters in groups of 5 (version 7; {version: 4 | 5 | 6} = an old layout, for tests)
   Arcade.Backup.questDecode(code) -> {ok: true, fields} | {ok: false, error}   (arcade-quest/engine/save.js builds the save)
   Arcade.Backup.fullEncode() -> Promise<code>;  fullDecode(code) -> Promise<{ok, data} | {ok: false, error}> */
window.Arcade = window.Arcade || {};
(function (A) {
  "use strict";
  const ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const BAD = "That code doesn't look right. Check each letter.";

  /* ---------- bits and characters ---------- */
  function writer() {
    const bits = [];
    return {bits, put(v, n) { v = Math.max(0, Math.min(2 ** n - 1, Math.round(+v || 0))); for (let i = n - 1; i >= 0; i--) bits.push(Math.floor(v / 2 ** i) % 2); }};
  }
  function reader(bits) {
    let i = 0;
    return {get(n) { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + (bits[i++] || 0); return v; }, get pos() { return i; }};
  }
  const bitsToChars = bits => { let s = ''; for (let i = 0; i < bits.length; i += 5) { let v = 0; for (let k = 0; k < 5; k++) v = v * 2 + (bits[i + k] || 0); s += ALPHA[v]; } return s; };
  const charsToBits = str => { const out = []; for (const c of str) { const v = ALPHA.indexOf(c); for (let k = 4; k >= 0; k--) out.push((v >> k) & 1); } return out; };
  const bitsToBytes = bits => { const out = new Uint8Array(Math.ceil(bits.length / 8)); bits.forEach((b, i) => { if (b) out[i >> 3] |= 128 >> (i & 7); }); return out; };
  const bytesToBits = bytes => { const out = []; bytes.forEach(b => { for (let k = 7; k >= 0; k--) out.push((b >> k) & 1); }); return out; };
  /** a typed code -> just its characters (upper case, no spaces/dashes), or null if anything else is in it */
  function clean(code) {
    const s = String(code || '').toUpperCase().replace(/[\s\-_.·,]/g, '');
    return s && [...s].every(c => ALPHA.includes(c)) ? s : null;
  }
  const group = (s, n = 5, sep = '-') => s.match(new RegExp(`.{1,${n}}`, 'g')).join(sep);
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  const utf8 = s => new TextEncoder().encode(s), unutf8 = b => new TextDecoder().decode(b);

  /* ---------- 1. the Arcade Quest save code ---------- */
  const QUEST_V1 = {
    version: 1,
    items: ['valve-oil', 'cork-grease', 'metronome', 'snack', 'tuning-slide', 'baton'],
    roster: ['squawk', 'warble', 'clatterbox', 'quizzle', 'stickyvalve', 'wisp', 'squeaker', 'hush', 'wobble', 'chatterbox', 'fermata', 'conductor'],
    flags: ['songBb', 'reginaldAwake', 'atticOpen', 'ep1Done', 'met-mezzo', 'met-rusty', 'met-terry', 'met-reginald', 'met-twins', 'met-butler', 'met-conductor', 'seen-intro'],
    // [room:ghost key, its enemy type] for every manor ghost that stays helped
    ghosts: [['hall:w1', 'wisp'], ['hall:w2', 'wisp'], ['hall:w3', 'wisp'], ['hall:s1', 'squeaker'], ['library:h1', 'hush'], ['library:h2', 'hush'],
      ['library:h3', 'hush'], ['library:w1', 'wisp'], ['ballroom:b1', 'wobble'], ['ballroom:b2', 'wobble'], ['ballroom:b3', 'wobble'],
      ['ballroom:s1', 'squeaker'], ['kitchen:c1', 'chatterbox'], ['kitchen:c2', 'chatterbox'], ['kitchen:c3', 'chatterbox'], ['kitchen:w1', 'wisp'],
      ['stairs:boss', 'fermata'], ['stairs:b1', 'wobble'], ['stairs:c1', 'chatterbox'], ['attic:boss', 'conductor']],
    // where you stand after loading at each Save Jukebox (index 1, 2…; 0 = never saved)
    jukeboxes: [null, {map: 'foyer', x: 18, y: 3, dir: 'up'}, {map: 'attic', x: 2, y: 3, dir: 'up'}],
  };
  const QUEST_V2 = {
    version: 2,
    charms: ['golden-mouthpiece', 'lucky-reed', 'metronome-charm', 'silver-mute', 'tuning-fork', 'echo-chime', 'sharp-ear'],      // 8 places (append only)
    cosmetics: ['eyes:stars', 'eyes:hearts', 'eyes:wink', 'mouth:tongue', 'mouth:whistle', 'hairColor:gold', 'hairColor:neon',
      'hairColor:galaxy', 'hairColor:flametip', 'head:tophat', 'head:wizard', 'head:plumeshako', 'head:royalcrown', 'head:diamondband',
      'top:rockstar', 'top:tuxedo', 'top:champion', 'top:sequin', 'pet:ghost', 'pet:animatronic', 'pet:note', 'pet:star', 'pet:metronome',
      'back:pixelcape', 'back:jetpack', 'back:wings', 'bg:bubbles', 'bg:fireflies', 'bg:lavalamp', 'bg:confetti'],
  };
  const QUEST_V3 = {
    version: 3,
    // QUEST_V2's list, then the newer Token Booth items (only ever add to the END)
    cosmetics: QUEST_V2.cosmetics.concat(['head:pirate', 'head:glowphones', 'top:stagejacket', 'shoes:lightup', 'hand:glowstick', 'hand:wand',
      'pet:penguin', 'pet:narwhal', 'back:featherwings', 'effect:snow', 'effect:confetti', 'plate:neon', 'plate:flames']),
  };
  const QUEST_V4 = {
    version: 4,
    // QUEST_V3's list (frozen), then the Token Booth items added since (only ever add to the END: 35 places left)
    cosmetics: QUEST_V3.cosmetics.concat(['hand:tumbler-pink', 'hand:tumbler-blue', 'hand:tumbler-lime', 'hand:tumbler-galaxy']),
  };
  const QUEST_V5 = {
    version: 5,
    // QUEST_V4's list (frozen), then new {shop} items (only ever add to the END: 90 places in all)
    cosmetics: QUEST_V4.cosmetics.concat([
      // THE SEASONAL SHOP (avatar-parts.js SEASON_SHOP: bought with tokens during their event)
      'hand:treatbucket', 'back:webcape', 'pet:blackcat', 'hand:cocoa', 'top:knitsweater', 'pet:snowyowl', 'hand:heartballoon',
      'plate:candyheart', 'pet:teddy', 'head:marchshako', 'top:tailcoat', 'effect:notesparkles', 'shoes:rainboots', 'hand:umbrella',
      'pet:ladybug', 'hand:icepop', 'top:hawaiian', 'pet:hermitcrab']),
  };
  /* EPISODE 2 (version 6). Every list is reserved for the whole episode (docs/games/arcade-quest-ep2-plan.md): the rooms,
     machine keys and ids below are the ones the later build steps must use. Append only, never reorder. */
  const QUEST_V6 = {
    version: 6,
    // QUEST_V1's jukeboxes (frozen), then the Showtime Stage's: the Lobby's, the Fly Loft's (its spot is read from its map)
    jukeboxes: QUEST_V1.jukeboxes.concat([{map: 'lobby', x: 21, y: 5, dir: 'up'}, {map: 'loft'}]),
    flags: ['ep2Start', 'tuskAwake', 'songEb', 'salAwake', 'ricoDone', 'ricoDoor', 'ricoVent', 'ep2Done', 'met-moose', 'met-hoot',
      'met-tina', 'met-pete', 'met-tusk', 'met-sal', 'met-rico', 'hootAwake', 'met-bignumber',
      'termiteDone', 'glitchYou', 'glitchGraham'],   // 20 places (append only: Tom-Tom Termite helped (18th), the Glitch Dimension's two befriended (19th, 20th): FULL)
    // [room:machine key]: the 20 helpable machines (rooms 3–7 + the Lobby's balcony), then Rico Bandit and THE BIG NUMBER
    machines: ['pit:m1', 'pit:m2', 'pit:m3', 'workshop:m1', 'workshop:m2', 'workshop:m3', 'workshop:m4', 'backstage:m1', 'backstage:m2',
      'backstage:m3', 'backstage:m4', 'dressing:m1', 'dressing:m2', 'dressing:m3', 'loft:m1', 'loft:m2', 'loft:m3', 'loft:m4',
      'balcony:m1', 'balcony:m2', 'dressing:boss', 'stage:boss'],                                                   // 22 places
    roster: ['tapsy', 'spotlight', 'feedback', 'confetti', 'metrognome', 'stubs', 'ropeknot', 'miclet', 'rico', 'bignumber',
      'termite'],                                       // 12 places (append only: Tom-Tom Termite, a bonus friend, is the 11th)
    charms: ['metronome-ticker', 'rosin-pouch', 'ricos-pick', 'hamburger'],                                         // 6 places (append only: the Hamburger Charm is the 4th, its bit was always 0)
    // QUEST_V5's list (frozen), then new {shop} items (only ever add to the END: 82 places in all): build step 5's
    // STAGE COLLECTION (sold only at Ticket Booth Tina: avatar-parts.js STAGE_COLLECTION)
    cosmetics: QUEST_V5.cosmetics.concat(['top:bowtie', 'head:bulbband', 'head:usher']),
  };
  /* INSTRUMENT TIERS and UPGRADES (version 7). Append only: a new earnable tier takes a new place (there's none free:
     a third would need a version 8) */
  const QUEST_V7 = {
    version: 7,
    tiers: ['metal', 'diamond'],                                                                                   // 2 places
    // QUEST_V6's list (frozen), then new {shop} items (only ever add to the END: 87 places in all)
    cosmetics: QUEST_V6.cosmetics.concat([]),
  };
  const V6_PLACES = {flags: 20, machines: 22, roster: 12, charms: 6};
  const QUEST_DATA_BITS = 110, QUEST_CHECK_BITS = 15, QUEST_CHARS = 25;
  const QUEST_DATA_BITS_2 = 185, QUEST_CHARS_2 = 40, CHARM_SLOTS = 8;
  const QUEST_DATA_BITS_3 = 210, QUEST_CHARS_3 = 45;
  const QUEST_DATA_BITS_4 = 285, QUEST_CHARS_4 = 60;
  const QUEST_DATA_BITS_5 = 310, QUEST_CHARS_5 = 65;
  const QUEST_DATA_BITS_6 = 385, QUEST_CHARS_6 = 80, V6_EP2 = 130, V6_HEAD = 220;
  const QUEST_DATA_BITS_7 = 410, QUEST_CHARS_7 = 85, V7_HEAD = 235, V7_SHARDS = 7, V7_STEP = 3;
  const V6_ROOM = Math.floor((QUEST_DATA_BITS_6 - V6_HEAD) / 2);   // 82 items fit (owned + worn: 2 bits each)
  if (QUEST_V6.cosmetics.length > V6_ROOM && window.console) console.error(`backup.js: QUEST_V6.cosmetics has ${QUEST_V6.cosmetics.length} items, room for ${V6_ROOM}: add a version 7`);
  const V7_ROOM = Math.floor((QUEST_DATA_BITS_7 - V7_HEAD) / 2);   // 87 items fit
  if (QUEST_V7.cosmetics.length > V7_ROOM && window.console) console.error(`backup.js: QUEST_V7.cosmetics has ${QUEST_V7.cosmetics.length} items, room for ${V7_ROOM}: add a version 8`);
  Object.keys(V6_PLACES).forEach(k => { if (QUEST_V6[k].length > V6_PLACES[k] && window.console) console.error(`backup.js: QUEST_V6.${k} has more than ${V6_PLACES[k]} places`); });
  const LENGTHS = {[QUEST_CHARS]: [QUEST_DATA_BITS, 1], [QUEST_CHARS_2]: [QUEST_DATA_BITS_2, 2], [QUEST_CHARS_3]: [QUEST_DATA_BITS_3, 3],
    [QUEST_CHARS_4]: [QUEST_DATA_BITS_4, 4], [QUEST_CHARS_5]: [QUEST_DATA_BITS_5, 5], [QUEST_CHARS_6]: [QUEST_DATA_BITS_6, 6], [QUEST_CHARS_7]: [QUEST_DATA_BITS_7, 7]};
  const questCheck = bits => crc32(new Uint8Array([66, 65, 81, ...bitsToBytes(bits)])) & (2 ** QUEST_CHECK_BITS - 1);
  /** this device's avatar items for the code: {owned: {key}, worn: {key}} (unlocked = bought or earned) */
  function cosmeticsNow() {
    const owned = {}, worn = {}, AV = A.Avatar, av = A.store.avatar || {};
    QUEST_V7.cosmetics.forEach(k => {
      const [f, id] = k.split(':');
      if (AV && AV.isUnlocked ? AV.isUnlocked(f, id) : (A.store.ownedItems || {})[k]) owned[k] = true;
      if (av[f] === id) worn[k] = true;
    });
    return {owned, worn};
  }
  /** this save as a code: version 7 (the only one made now; `version: 4`, `5` or `6` makes an old layout, for tests) */
  function questEncode(s, {version = 7} = {}) {
    const L = QUEST_V1, w = writer(), v5 = version >= 5, v6 = version >= 6, v7 = version >= 7, NB = v5 ? 16 : 11;
    const conv = Object.values(s.converted || {}).reduce((n, v) => n + (+v || 0), 0) + (+s.convertedLeft || 0);
    const juke = s.world ? (v6 ? QUEST_V6 : L).jukeboxes.findIndex(j => j && j.map === s.world.map) : 0;
    w.put(v7 ? QUEST_V7.version : v6 ? QUEST_V6.version : v5 ? QUEST_V5.version : QUEST_V4.version, 4); w.put(s.level || 1, 6); w.put(s.xp, 9); w.put(s.tokens, NB);
    L.items.forEach(id => w.put((s.items || {})[id] || 0, 3));
    L.roster.forEach(id => w.put((s.roster || []).includes(id) ? 1 : 0, 1));
    L.flags.forEach(f => w.put((s.flags || {})[f] ? 1 : 0, 1));
    L.ghosts.forEach(([k]) => w.put((s.done || {})[k] ? 1 : 0, 1));
    w.put(Math.max(0, juke), 3); w.put(conv, NB);
    const head = v5 ? 116 : 106;
    while (w.bits.length < head) w.bits.push(0);                  // the version-1 fields end here
    const ch = s.charms || {}, cos = cosmeticsNow(), list = (v7 ? QUEST_V7 : v6 ? QUEST_V6 : v5 ? QUEST_V5 : QUEST_V4).cosmetics;
    const eq = [0, 1].map(i => (ch.equipped || [])[i] || null);
    for (let i = 0; i < CHARM_SLOTS; i++) w.put((ch.owned || {})[QUEST_V2.charms[i]] ? 1 : 0, 1);
    eq.forEach(id => w.put(id && QUEST_V2.charms.includes(id) ? QUEST_V2.charms.indexOf(id) + 1 : 0, 3));
    if (v6) {                                                     // THE EPISODE 2 BLOCK (bit 130)
      const V = QUEST_V6, done = s.done || {};
      w.put(s.ep === 2 ? 2 : 1, 2);
      for (let i = 0; i < V6_PLACES.flags; i++) w.put(V.flags[i] && (s.flags || {})[V.flags[i]] ? 1 : 0, 1);
      for (let i = 0; i < V6_PLACES.machines; i++) { const k = done[V.machines[i]]; w.put(!V.machines[i] || !k ? 0 : k === 'fade' ? 2 : 1, 2); }
      for (let i = 0; i < V6_PLACES.roster; i++) w.put(V.roster[i] && (s.roster || []).includes(V.roster[i]) ? 1 : 0, 1);
      for (let i = 0; i < V6_PLACES.charms; i++) w.put(V.charms[i] && (ch.owned || {})[V.charms[i]] ? 1 : 0, 1);
      eq.forEach(id => w.put(id && V.charms.includes(id) ? V.charms.indexOf(id) + 1 : 0, 3));
    }
    if (v7) {                                                     // THE GEAR BLOCK (bit 220): tiers, Shards (capped), upgrades
      const g = s.gear || {}, t = g.tiers || {}, up = g.up || {};
      QUEST_V7.tiers.forEach(id => w.put(t[id] ? 1 : 0, 1));
      w.put(Math.min(2 ** V7_SHARDS - 1, g.shards || 0), V7_SHARDS); w.put(up.power || 0, V7_STEP); w.put(up.calm || 0, V7_STEP);
    }
    list.forEach(k => w.put(cos.owned[k] ? 1 : 0, 1));
    list.forEach(k => w.put(cos.worn[k] ? 1 : 0, 1));
    while (w.bits.length < (v7 ? QUEST_DATA_BITS_7 : v6 ? QUEST_DATA_BITS_6 : v5 ? QUEST_DATA_BITS_5 : QUEST_DATA_BITS_4)) w.bits.push(0);
    w.put(questCheck(w.bits), QUEST_CHECK_BITS);
    return group(bitsToChars(w.bits));
  }
  function questDecode(code) {
    const c = clean(code);
    if (!c || !LENGTHS[c.length]) return {ok: false, error: BAD};
    const [n, want] = LENGTHS[c.length];
    const bits = charsToBits(c).slice(0, n + QUEST_CHECK_BITS), data = bits.slice(0, n);
    if (reader(bits.slice(n)).get(QUEST_CHECK_BITS) !== questCheck(data)) return {ok: false, error: BAD};
    const r = reader(data), version = r.get(4);
    if (version > 7 || version !== want) return {ok: false, error: 'That code is from a newer Arcade Quest. Try it on the website version of the arcade.'};
    const NB = version >= 5 ? 16 : 11;                            // tokens and stars turned in: 16 bits from version 5
    const L = QUEST_V1, f = {level: Math.max(1, r.get(6)), xp: r.get(9), tokens: r.get(NB), items: {}, roster: [], flags: {}, done: {}, world: null, convertedLeft: 0};
    L.items.forEach(id => { const n = r.get(3); if (n) f.items[id] = n; });
    L.roster.forEach(id => { if (r.get(1)) f.roster.push(id); });
    L.flags.forEach(fl => { if (r.get(1)) f.flags[fl] = true; });
    L.ghosts.forEach(([k, type]) => { if (r.get(1)) f.done[k] = f.roster.includes(type) ? 'befriend' : 'fade'; });
    const j = r.get(3), J = version >= 6 ? QUEST_V6.jukeboxes : L.jukeboxes; f.world = J[j] ? Object.assign({}, J[j]) : null;
    f.convertedLeft = r.get(NB);
    f.charms = {owned: {}, equipped: [null, null]}; f.cosmetics = {owned: [], worn: []};
    if (version >= 2) {
      const rr = reader(data.slice(version >= 5 ? 116 : 106)), list = {2: QUEST_V2, 3: QUEST_V3, 4: QUEST_V4, 5: QUEST_V5, 6: QUEST_V6, 7: QUEST_V7}[version].cosmetics;   // each version its own frozen list
      for (let i = 0; i < CHARM_SLOTS; i++) if (rr.get(1) && QUEST_V2.charms[i]) f.charms.owned[QUEST_V2.charms[i]] = true;
      [0, 1].forEach(i => { const k = rr.get(3); f.charms.equipped[i] = k ? QUEST_V2.charms[k - 1] || null : null; });
      if (version >= 6) {                                         // THE EPISODE 2 BLOCK: merged into the same fields
        const V = QUEST_V6;
        f.ep = rr.get(2) === 2 ? 2 : 1;
        for (let i = 0; i < V6_PLACES.flags; i++) if (rr.get(1) && V.flags[i]) f.flags[V.flags[i]] = true;
        for (let i = 0; i < V6_PLACES.machines; i++) { const k = rr.get(2); if (k && V.machines[i]) f.done[V.machines[i]] = k === 2 ? 'fade' : 'befriend'; }
        for (let i = 0; i < V6_PLACES.roster; i++) if (rr.get(1) && V.roster[i]) f.roster.push(V.roster[i]);
        for (let i = 0; i < V6_PLACES.charms; i++) if (rr.get(1) && V.charms[i]) f.charms.owned[V.charms[i]] = true;
        [0, 1].forEach(i => { const k = rr.get(3); if (k && V.charms[k - 1]) f.charms.equipped[i] = V.charms[k - 1]; });
      }
      if (version >= 7) {                                         // THE GEAR BLOCK (older codes have none: save.js derives it)
        const tiers = {};
        QUEST_V7.tiers.forEach(id => { if (rr.get(1)) tiers[id] = true; });
        f.gear = {tiers, shards: rr.get(V7_SHARDS), up: {power: rr.get(V7_STEP), calm: rr.get(V7_STEP)}};
      }
      list.forEach(k => { if (rr.get(1)) f.cosmetics.owned.push(k); });
      list.forEach(k => { if (rr.get(1)) f.cosmetics.worn.push(k); });
    }
    return {ok: true, fields: f};
  }

  /* ---------- 2. the whole-device backup code ---------- */
  const HEAD = 'BKP', FORMAT = 'A';
  async function streamBytes(bytes, Stream, fmt) {
    const s = new Blob([bytes]).stream().pipeThrough(new Stream(fmt));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function fullEncode() {
    let bytes = utf8(JSON.stringify({v: 1, at: Date.now(), data: A.store.exportAll()})), mode = 'R';
    if (window.CompressionStream) { try { bytes = await streamBytes(bytes, CompressionStream, 'deflate-raw'); mode = 'Z'; } catch (e) { /* plain */ } }
    const w = writer(); w.put(crc32(bytes), 35);
    return group(HEAD + FORMAT + mode + bitsToChars(bytesToBits(bytes)) + bitsToChars(w.bits), 5, ' ');
  }
  async function fullDecode(code) {
    const c = clean(code);
    if (!c) return {ok: false, error: BAD};
    if (LENGTHS[c.length] && questDecode(c).ok) return {ok: false, quest: true, error: "That's an Arcade Quest save code. Enter it on Arcade Quest's title screen (ENTER SAVE CODE)."};
    if (c.slice(0, 3) !== HEAD || c.length < 14) return {ok: false, error: BAD};
    if (c[3] !== FORMAT) return {ok: false, error: 'That backup code is from a newer version of the arcade.'};
    const mode = c[4], body = c.slice(5, -7), bytes = bitsToBytes(charsToBits(body)).slice(0, Math.floor(body.length * 5 / 8));
    if (reader(charsToBits(c.slice(-7))).get(35) !== crc32(bytes)) return {ok: false, error: BAD};
    try {
      let raw = bytes;
      if (mode === 'Z') {
        if (!window.DecompressionStream) return {ok: false, error: "This browser is too old to read that code. Try Chrome, or update this iPad's software."};
        raw = await streamBytes(bytes, DecompressionStream, 'deflate-raw');
      } else if (mode !== 'R') return {ok: false, error: BAD};
      const obj = JSON.parse(unutf8(raw));
      if (!obj || !obj.data || typeof obj.data !== 'object') return {ok: false, error: BAD};
      return {ok: true, data: obj.data, at: obj.at};
    } catch (e) { return {ok: false, error: BAD}; }
  }

  /* ---------- the BACKUP / RESTORE panel ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const sfx = n => { if (A.Sfx) A.Sfx.event(n); };
  /** the student saved the code somewhere (shared/backup-nudge.js keeps the date) */
  const markSaved = o => { if (A.BackupNudge) A.BackupNudge.saved(o); };
  /** 'YYYY-MM-DD' -> 'Nov 30' ('Nov 30, 2025' when it isn't this year); '' for anything else */
  function dayLabel(at) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(at || '')) return '';
    const [y, m, d] = at.split('-').map(Number), dt = new Date(y, m - 1, d, 12);
    const opts = {month: 'short', day: 'numeric'};
    if (y !== A.store.today().getFullYear()) opts.year = 'numeric';
    return dt.toLocaleDateString('en-US', opts);
  }
  function lastSaved() {
    const at = ((A.store.gameData('backup-nudge') || {}).savedAt) || '';
    return dayLabel(at) ? 'Last saved: ' + dayLabel(at) : 'Never saved on this device';
  }

  /* ---------- WHOSE PROGRESS IS THIS? (the This device card, the restore preview, UNDO LAST RESTORE) ----------
     A student once found someone else's avatar and stars on her own iPad. Restoring a code replaces everything, so:
     - summary(data): who a store's data belongs to, read straight from the data (Arcade.store.exportAll() or a decoded
       backup), never from the live store: {instrument, member, name, avatar, stars (= allStars('*')), lastPlayed, empty
       (no instrument and no stars: a new device's random avatar alone doesn't count)}.
     - THE RESTORE PREVIEW: before a restore replaces anything, "On this device now" and "In this backup" side by side
       (picture, player name, instrument, stars, last played), with a warning when the player names differ.
     - THE LAST RESTORE RECORD (localStorage 'bandarcade.lastRestore', THIS device only: never in a backup, never sent):
       {at: 'YYYY-MM-DD', time, beforeSum, afterSum, before?: the whole device as it was (exportAll), undoneAt?}.
       Written by applyRestore() (every restore: the panel's and the app's BRING YOUR PROGRESS). `before` is kept only
       when the device had something on it; if storage is too full for it, the record is kept without it (no undo).
     - UNDO LAST RESTORE (in the panel while `before` exists): puts `before` back (importAll) and keeps the record
       without `before`, with `undoneAt`. Anything played since the restore is lost (the question says so). */
  const RESTORE_KEY = 'bandarcade.lastRestore';
  function summary(d) {
    d = d && typeof d === 'object' ? d : {};
    const m = d.player && A.memberById ? A.memberById(d.player) : null;
    let stars = 0;
    Object.values(d.games || {}).forEach(byInst => Object.values(byInst || {}).forEach(lv => {
      if (lv && typeof lv === 'object') Object.values(lv).forEach(p => { stars += (p && +p.stars) || 0; });
    }));
    const days = Object.keys(d.activity || {}).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    const av = d.avatar && typeof d.avatar === 'object' ? d.avatar : null;
    let name = null;
    try { if (av && A.Avatar) name = A.Avatar.nameOf(A.Avatar.normalize(av)) || null; } catch (e) { name = null; }
    // empty = nothing worth keeping: no instrument and no stars (every page load gives a new device a random avatar)
    return {instrument: m ? m.name : null, member: m ? m.id : null, name, avatar: av, stars, lastPlayed: days[days.length - 1] || null,
      empty: !m && !stars};
  }
  function readRecord() {
    try { const r = JSON.parse(localStorage.getItem(RESTORE_KEY) || 'null'); return r && typeof r === 'object' && r.at ? r : null; } catch (e) { return null; }
  }
  function writeRecord(r) {
    try { localStorage.setItem(RESTORE_KEY, JSON.stringify(r)); return true; } catch (e) { /* storage full or blocked */ }
    if (r.before) { const slim = Object.assign({}, r, {noUndo: true}); delete slim.before; try { localStorage.setItem(RESTORE_KEY, JSON.stringify(slim)); } catch (e) { /* nothing */ } }
    return false;
  }
  /** THE ONE WAY a backup replaces this device (the panel's RESTORE, the app's BRING YOUR PROGRESS): keeps the undo
      record, replaces everything, counts as just saved. The caller asks first and reloads afterwards. */
  function applyRestore(data) {
    const beforeData = A.store.exportAll(), beforeSum = summary(beforeData);
    if (!A.store.importAll(data)) return false;
    const rec = {at: A.store.dayKey(), time: Date.now(), beforeSum, afterSum: summary(data)};
    if (!beforeSum.empty) rec.before = beforeData;
    writeRecord(rec);
    markSaved({restored: true});                              // this device now matches a backup
    return true;
  }
  /** UNDO LAST RESTORE: the device as it was before the last restore (false = nothing to undo) */
  function undoRestore() {
    const r = readRecord();
    if (!r || !r.before || !A.store.importAll(r.before)) return false;
    const kept = Object.assign({}, r, {undoneAt: A.store.dayKey()});
    delete kept.before;
    writeRecord(kept);
    return true;
  }
  /** a player card: picture, name, instrument · stars, last played */
  function whoCard(s, label, cls = '') {
    const pic = s.avatar && A.avatarHTML ? A.avatarHTML({size: 'tile', avatar: s.avatar, member: s.member, skin: false, label: '', bg: true}) : '<span class="bk-nopic" aria-hidden="true">?</span>';
    const bits = [s.instrument || 'No instrument chosen', `${s.stars} ★`].join(' · ');
    return `<div class="bk-who ${cls}"><span class="bk-who-pic">${pic}</span><span class="bk-who-txt"><span class="bk-who-lbl">${esc(label)}</span>` +
      `<b class="bk-who-name">${esc(s.name || 'No player made yet')}</b><span class="bk-who-inst">${esc(bits)}</span>` +
      `${s.lastPlayed ? `<span class="bk-who-day">Last played ${esc(dayLabel(s.lastPlayed))}</span>` : ''}</span></div>`;
  }
  /** "Restored from a backup on Nov 30" / "A restore on Nov 30 was undone on Dec 1" / '' */
  function restoreLine(r = readRecord()) {
    if (!r) return '';
    return r.undoneAt ? `A restore on ${dayLabel(r.at)} was undone on ${dayLabel(r.undoneAt)}.` : `Restored from a backup code on ${dayLabel(r.at)}.`;
  }
  /** THE RESTORE PREVIEW: the yes/no question with both players side by side. true = go ahead */
  function confirmRestore(res, {title = 'Replace this device’s progress?', yes = 'Yes, replace it'} = {}) {
    const now = summary(A.store.exportAll()), inc = summary(res.data);
    const made = res.at ? ` (made ${new Date(res.at).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})})` : '';
    const differ = !now.empty && !!now.name && !!inc.name && now.name !== inc.name;
    const extra = `<div class="bk-compare${now.empty ? ' bk-compare-one' : ''}">${now.empty ? '' : whoCard(now, 'On this device now', 'bk-who-now')}${whoCard(inc, 'In this backup' + made, 'bk-who-in')}</div>` +
      (differ ? `<p class="bk-warn" role="note"><b>Different player!</b> This backup belongs to ${esc(inc.name)}, not ${esc(now.name)}.</p>` : '') +
      `<p class="bk-fine">Only restore a code that is <b>yours</b>.${now.empty ? '' : ' If it was a mistake, Backup / Restore can undo it.'}</p>`;
    return A.UI.confirm({title, text: now.empty ? 'Is this you?' : 'Everything on this device will be replaced with this backup.', extra, yes, no: 'No', danger: !now.empty, theme: 'bk-confirm-ov'});
  }
  /* SAVE TO FILE: a plain .txt the student keeps (Google Drive, an email). Made here with a Blob: nothing is sent. */
  function fileText(code) {
    const m = A.store.player && A.memberById ? A.memberById(A.store.player) : null;
    const lines = code.split(' ').reduce((out, g, i) => { if (i % 10 === 0) out.push([]); out[out.length - 1].push(g); return out; }, []).map(l => l.join(' '));
    return ['Band Arcade backup code',
      'Made: ' + A.store.today().toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', year: 'numeric'}),
      'Instrument: ' + (m ? m.name : 'not chosen yet'),
      '', ...lines, '',
      'How to bring your progress back:',
      '1. Open Band Arcade on any device.',
      '2. Tap the speaker button, then Backup / Restore.',
      '3. Tap "Open a backup file" and pick this file (or paste the code), then tap Restore.',
      '', 'Keep this file somewhere safe, like your school Google Drive or an email to yourself.', ''].join('\r\n');
  }
  /** -> 'shared' | 'download' | null (the student closed the share sheet) */
  async function saveFile(code) {
    const name = `band-arcade-backup-${A.store.dayKey()}.txt`, text = fileText(code);
    const ios = A.App ? A.App.ios : /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (ios && window.File && navigator.share && navigator.canShare) {          // iPad: the share sheet (Save to Files, Drive…)
      try {
        const file = new File([text], name, {type: 'text/plain'});
        if (navigator.canShare({files: [file]})) { await navigator.share({files: [file]}); return 'shared'; }
      } catch (e) { if (e && e.name === 'AbortError') return null; /* else: a download */ }
    }
    const url = URL.createObjectURL(new Blob([text], {type: 'text/plain'})), a = document.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return 'download';
  }
  /** the Arcade Backup Code inside a saved file's text: from 'BKP' to the next empty line (or the whole text) */
  function codeInFile(text) {
    const t = String(text || ''), i = t.toUpperCase().indexOf(HEAD);
    return (i < 0 ? t : t.slice(i).split(/\r?\n[ \t]*\r?\n/)[0]).trim();
  }
  async function copyText(text, ta) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* older browsers, file:// */ }
    try { ta.focus(); ta.select(); return document.execCommand('copy'); } catch (e) { return false; }
  }
  /* The panel opens ON TOP of whatever opened it (Settings, the leaderboard, Choose Your Instrument, Arcade Quest's
     panels, the app's first launch): Arcade.UI.layer (shared/ui-kit.js) lifts it above them (at least z 80, the
     BACKUP layer), below the yes/no question it asks (the kit's confirm, lifted above it) and the toasts. Focus goes
     in (MAKE MY BACKUP CODE), Tab stays inside, Esc closes (not while its question is open), the focus goes back to
     the button that opened it. iPad: the overlay scrolls, and a focused code box is kept above the on-screen
     keyboard (visualViewport). */
  function open({make = false} = {}) {
    const ov = document.createElement('div');
    ov.className = 'overlay bk-overlay';
    const quest = ((A.store.gameData('arcade-quest') || {}).save) || null;
    const rec = readRecord(), canUndo = !!(rec && rec.before && !rec.undoneAt);
    ov.innerHTML = `<div class="panel bk-panel" role="dialog" aria-modal="true" aria-labelledby="bkT">
      <h2 id="bkT">Backup / Restore</h2>
      <div class="bk-device">${whoCard(summary(A.store.exportAll()), 'This device')}
        <p class="bk-last">${esc(lastSaved())}</p>${rec ? `<p class="bk-restored">${esc(restoreLine(rec))}</p>` : ''}</div>
      <p class="bk-lead">Your stars, skins, settings and Arcade Quest save live on this device only. A backup code carries them to another device, or keeps them safe.</p>
      <section class="bk-sec"><h3>Back up this device</h3>
        <button type="button" class="btn btn-primary bk-make">Make my backup code</button>
        <div class="bk-out" hidden>
          <label class="bk-lbl" for="bkCode">Your backup code (everything on this device)</label>
          <textarea id="bkCode" class="bk-code" rows="5" readonly spellcheck="false"></textarea>
          <div class="bk-row"><button type="button" class="btn btn-small bk-copy">Copy</button><button type="button" class="btn btn-secondary btn-small bk-file">Save to file</button><span class="bk-len" aria-live="polite"></span></div>
          <p class="bk-tip"><b>Where to keep it:</b> Paste it into a Google Doc or an email to yourself on your school account. Any change to it and it won't load.</p>
        </div>
        ${quest && quest.v ? `<p class="bk-quest">Arcade Quest only (short enough to write down):<br><b class="bk-qcode">${esc(questEncode(quest))}</b></p>` : ''}
      </section>
      <section class="bk-sec"><h3>Restore from a code</h3>
        <label class="bk-lbl" for="bkIn">Paste your backup code</label>
        <textarea id="bkIn" class="bk-in" rows="3" spellcheck="false" autocapitalize="characters" autocomplete="off"></textarea>
        <div class="bk-row"><button type="button" class="btn bk-restore">Restore</button><button type="button" class="btn btn-secondary bk-open">Open a backup file</button>
          <input type="file" class="bk-pick" accept=".txt,text/plain" hidden aria-hidden="true" tabindex="-1"></div>
        <p class="bk-msg" role="alert"></p>
      </section>
      ${canUndo ? `<section class="bk-sec bk-undo"><h3>Undo last restore</h3>
        <p class="bk-undo-lead">On ${esc(dayLabel(rec.at))} a backup code replaced this device's progress. Before that, this device had:</p>
        ${whoCard(rec.beforeSum || {}, 'Before the restore')}
        <div class="bk-row"><button type="button" class="btn btn-danger bk-undo-btn">Undo restore</button></div>
        <p class="bk-undo-msg" role="alert"></p></section>` : ''}
      <div class="acts"><button type="button" class="btn btn-secondary bk-close">Done</button></div></div>`;
    document.body.appendChild(ov);
    const $ = s => ov.querySelector(s);
    const msg = (t, cls = '') => { const m = $('.bk-msg'); m.textContent = t; m.className = 'bk-msg ' + cls; };
    const made = async () => {
      const code = await fullEncode();
      $('.bk-out').hidden = false; $('.bk-code').value = code;
      $('.bk-len').textContent = `${code.replace(/\s/g, '').length} characters`;
      return code;
    };
    const savedNow = () => { markSaved(); $('.bk-last').textContent = lastSaved(); };
    $('.bk-make').addEventListener('click', async () => { sfx('ui-toggle'); await made(); });
    $('.bk-copy').addEventListener('click', async () => {
      const ok = await copyText($('.bk-code').value, $('.bk-code'));
      $('.bk-len').textContent = ok ? 'Copied! Paste it somewhere safe.' : 'Select the code and copy it.';
      if (ok) savedNow();                                      // only a copy that worked counts as saved
    });
    $('.bk-file').addEventListener('click', async () => {
      sfx('ui-toggle');
      const how = await saveFile($('.bk-code').value || await made());
      if (!how) return;
      $('.bk-len').textContent = how === 'shared' ? 'Saved! Keep that file somewhere safe.' : 'Downloaded! Keep that file somewhere safe.';
      savedNow();
    });
    // RESTORE from a SAVE TO FILE file: find the code in it, then exactly the same check as a typed code
    $('.bk-open').addEventListener('click', () => $('.bk-pick').click());
    $('.bk-pick').addEventListener('change', async () => {
      const f = $('.bk-pick').files && $('.bk-pick').files[0];
      $('.bk-pick').value = '';
      if (!f) return;
      let text = '';
      try { text = await f.text(); } catch (e) { msg("That file couldn't be opened. Try pasting the code instead.", 'bad'); return; }
      $('.bk-in').value = codeInFile(text);
      restore();
    });
    const restore = async () => {
      const res = await fullDecode($('.bk-in').value);
      if (!res.ok) { msg(res.error, 'bad'); sfx('note-wrong'); return; }
      msg(res.at ? `A backup from ${new Date(res.at).toLocaleDateString()}.` : '');
      // THE RESTORE PREVIEW: the shared yes/no question (shared/ui-kit.js) with both players side by side
      const yes = await confirmRestore(res);
      if (!yes) { msg('Nothing changed.'); return; }
      if (!applyRestore(res.data)) { msg(BAD, 'bad'); return; }
      msg('Restored! Reloading…', 'good');
      setTimeout(() => location.reload(), 700);
    };
    $('.bk-restore').addEventListener('click', restore);
    // UNDO LAST RESTORE
    if (canUndo) $('.bk-undo-btn').addEventListener('click', async () => {
      const b = rec.beforeSum || {}, who = [b.name, b.instrument, `${b.stars || 0} ★`].filter(Boolean).join(' · ');
      const yes = await A.UI.confirm({title: 'Undo the restore?',
        text: `This puts back what was on this device before ${esc(dayLabel(rec.at))}: <b>${esc(who)}</b>. Anything played on this device since then will be lost.`,
        yes: 'Yes, undo it', no: 'No', danger: true});
      const um = t => { const m = $('.bk-undo-msg'); m.textContent = t; m.className = 'bk-undo-msg bk-msg good'; };
      if (!yes) { um('Nothing changed.'); return; }
      if (!undoRestore()) { um('That couldn’t be undone.'); return; }
      sfx('ui-toggle'); um('Undone! Reloading…');
      setTimeout(() => location.reload(), 700);
    });
    // iPad's on-screen keyboard: room under the panel for it, and the focused code box scrolled into the visible part
    const vv = window.visualViewport;
    const keepVisible = () => {
      const f = document.activeElement;
      if (!f || !ov.contains(f) || !/^(TEXTAREA|INPUT)$/.test(f.tagName)) { ov.style.paddingBottom = ''; return; }
      const kb = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;
      ov.style.paddingBottom = kb ? `${kb + 16}px` : '';
      // the overlay scrolls itself (theme.css .overlay): center the box in the part the keyboard leaves visible
      const r = f.getBoundingClientRect(), top = vv ? vv.offsetTop : 0, bottom = vv ? vv.offsetTop + vv.height : innerHeight;
      if (r.bottom > bottom - 8 || r.top < top) ov.scrollTop += (r.top + r.height / 2) - (top + bottom) / 2;
    };
    const later = () => setTimeout(keepVisible, 320);                 // after the keyboard has slid up
    ov.addEventListener('focusin', later);
    if (vv) vv.addEventListener('resize', keepVisible);
    const close = () => {
      if (!ov.isConnected) return;
      if (vv) vv.removeEventListener('resize', keepVisible);
      ov.remove();
      if (A.UI && A.UI.layer) A.UI.layer.close(ov);
    };
    $('.bk-close').addEventListener('click', close);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    ['keydown', 'keyup'].forEach(t => ov.addEventListener(t, e => e.stopPropagation()));   // keys typed here never reach the page underneath
    if (A.UI && A.UI.layer) A.UI.layer.open(ov, {min: 80, trap: true, onEsc: close, focus: '.bk-make'});
    else { ov.style.zIndex = '80'; $('.bk-make').focus(); }
    // SAVE NOW (the lobby's nudge): the code is made at once, the focus on COPY
    if (make) made().then(() => { if (ov.isConnected) $('.bk-copy').focus({preventScroll: true}); });
    ov.close = close;
    return ov;
  }
  function button(el, cls = 'btn btn-secondary btn-small') {
    if (!el) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = cls + ' bk-btn'; b.textContent = 'Backup / Restore';
    b.addEventListener('click', e => { e.stopPropagation(); open(); });
    el.appendChild(b);
    return b;
  }

  A.Backup = {ALPHA, QUEST_V1, QUEST_V2, QUEST_V3, QUEST_V4, QUEST_V5, QUEST_V6, QUEST_V7, QUEST_CHARS: QUEST_CHARS_7, BAD, clean, crc32, questEncode, questDecode, fullEncode, fullDecode, open, button, codeInFile, fileText,
    summary, applyRestore, undoRestore, confirmRestore, lastRestore: readRecord, RESTORE_KEY};
})(window.Arcade);
