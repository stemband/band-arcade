/* WHOSE PROGRESS IS THIS? (shared/backup.js): the Backup panel's THIS DEVICE card, THE RESTORE PREVIEW (this device vs
   the backup, "Different player!") and UNDO LAST RESTORE (the device as it was before the last restore; the record
   lives in localStorage 'bandarcade.lastRestore', never in a backup). GALLERY=1 saves screenshots in test-results. */
const {test, expect} = require('@playwright/test');
const {prepare, device, saved, starsIn} = require('./helpers');

/** a device with a named avatar and some stars, made through the real store */
async function setUp(page, member, nameIdx, stars) {
  return page.evaluate(([member, nameIdx, stars]) => {
    const A = Arcade, s = A.store;
    s.setPlayer(member);
    for (let l = 1; l <= stars; l++) s.setLevel('note-storm', s.instId, l, {stars: 1, best: 100});
    const w = k => A.Avatar.words(k)[nameIdx];
    const av = A.Avatar.get(); av.name = {title: w('title'), adj: w('adj'), noun: w('noun')}; A.Avatar.set(av);
    s.noteFinished('note-storm');
    return A.Avatar.nameOf(A.Avatar.get());
  }, [member, nameIdx, stars]);
}
const shot = async (page, name) => { if (process.env.GALLERY) await page.screenshot({path: `test-results/restore-${name}.png`}); };

test('restore preview, this device card, undo last restore', async ({browser}) => {
  // the classmate's device: a clarinet, 3 stars → their backup code
  const src = await browser.newPage();
  await prepare(src, {store: device('clarinet')});
  await src.goto('index.html?nostart');
  const theirName = await setUp(src, 'clarinet', 2, 3);
  const code = await src.evaluate(() => Arcade.Backup.fullEncode());
  await src.close();

  const page = await browser.newPage();
  const watch = await prepare(page, {store: device('flute')});
  await page.goto('index.html?nostart');
  const myName = await setUp(page, 'flute', 5, 5);
  expect(myName).not.toBe(theirName);

  // THIS DEVICE: picture, name, instrument · stars, last played; no restore line yet
  await page.evaluate(() => Arcade.Backup.open());
  const dev = page.locator('.bk-device');
  await expect(dev).toContainText(myName);
  await expect(dev).toContainText('Flute · 5 ★');
  await expect(dev).toContainText('Last played');
  await expect(dev.locator('.pt-img')).toHaveCount(1);
  await expect(page.locator('.bk-restored')).toHaveCount(0);
  await expect(page.locator('.bk-undo')).toHaveCount(0);
  await shot(page, 'panel');

  // THE RESTORE PREVIEW: both players, the warning; No changes nothing
  await page.locator('.bk-in').fill(code);
  await page.locator('.bk-restore').click();
  const conf = page.locator('#uiConfirm');
  await expect(conf.locator('.bk-who-now')).toContainText(myName);
  await expect(conf.locator('.bk-who-now')).toContainText('Flute · 5 ★');
  await expect(conf.locator('.bk-who-in')).toContainText(theirName);
  await expect(conf.locator('.bk-who-in')).toContainText('Clarinet · 3 ★');
  await expect(conf.locator('.bk-warn')).toContainText('Different player');
  await shot(page, 'preview');
  await conf.locator('[data-act=no]').click();
  await expect(page.locator('.bk-msg')).toContainText('Nothing changed');
  expect((await saved(page)).player).toBe('flute');

  // Yes: replaced, the record kept with the whole device as it was
  await page.locator('.bk-restore').click();
  let reloaded = page.waitForEvent('load');
  await conf.locator('[data-act=yes]').click();
  await reloaded;
  await expect.poll(() => page.evaluate(() => window.Arcade && Arcade.store && Arcade.store.player)).toBe('clarinet');
  const rec = await page.evaluate(() => Arcade.Backup.lastRestore());
  expect(rec.at).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(rec.before.player).toBe('flute');
  expect(rec.beforeSum).toMatchObject({name: myName, stars: 5, member: 'flute'});
  expect(rec.afterSum).toMatchObject({name: theirName, stars: 3});
  // never travels in a backup code
  const again = await page.evaluate(async () => (await Arcade.Backup.fullDecode(await Arcade.Backup.fullEncode())).data);
  expect(JSON.stringify(again)).not.toContain('"before"');

  // the panel now says so, and offers the undo
  await page.evaluate(() => Arcade.Backup.open());
  await expect(page.locator('.bk-device')).toContainText(theirName);
  await expect(page.locator('.bk-restored')).toContainText('Restored from a backup code on');
  await expect(page.locator('.bk-undo')).toContainText(myName);
  await expect(page.locator('.bk-undo')).toContainText('Flute · 5 ★');
  await shot(page, 'panel-after');

  // UNDO: No keeps it; Yes puts the flute back
  await page.locator('.bk-undo-btn').click();
  await expect(conf).toContainText('Anything played on this device since then will be lost');
  await conf.locator('[data-act=no]').click();
  await expect(page.locator('.bk-undo-msg')).toContainText('Nothing changed');
  await page.locator('.bk-undo-btn').click();
  reloaded = page.waitForEvent('load');
  await conf.locator('[data-act=yes]').click();
  await reloaded;
  await expect.poll(() => page.evaluate(() => window.Arcade && Arcade.store && Arcade.store.player)).toBe('flute');
  expect(await page.evaluate(() => Arcade.store.allStars('*'))).toBe(5);
  expect(starsIn(await saved(page), 'note-storm', 5)).toBe(1);
  expect(await page.evaluate(() => Arcade.Avatar.nameOf(Arcade.Avatar.get()))).toBe(myName);
  const after = await page.evaluate(() => Arcade.Backup.lastRestore());
  expect(after.before).toBeUndefined();
  expect(after.undoneAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await page.evaluate(() => Arcade.Backup.open());
  await expect(page.locator('.bk-restored')).toContainText('was undone on');
  await expect(page.locator('.bk-undo')).toHaveCount(0);
  watch.check();
});

test('a restore onto an empty device: "Is this you?", no undo', async ({page}) => {
  const watch = await prepare(page, {store: null});
  await page.goto('index.html?nostart');
  const code = await page.evaluate(async () => {
    const s = Arcade.store, keep = s.exportAll();
    s.setPlayer('trumpet'); s.setLevel('note-storm', s.instId, 1, {stars: 2, best: 10});
    const c = await Arcade.Backup.fullEncode();
    s.importAll(keep);
    return c;
  });
  await page.evaluate(() => Arcade.Backup.open());
  await expect(page.locator('.bk-device')).toContainText('No instrument chosen · 0 ★');
  await page.locator('.bk-in').fill(code);
  await page.locator('.bk-restore').click();
  const conf = page.locator('#uiConfirm');
  await expect(conf).toContainText('Is this you?');
  await expect(conf.locator('.bk-who-now')).toHaveCount(0);
  await expect(conf.locator('.bk-who-in')).toContainText('Trumpet · 2 ★');
  await expect(conf.locator('.bk-warn')).toHaveCount(0);
  const reloaded = page.waitForEvent('load');
  await conf.locator('[data-act=yes]').click();
  await reloaded;
  await expect.poll(() => page.evaluate(() => window.Arcade && Arcade.store && Arcade.store.player)).toBe('trumpet');
  const rec = await page.evaluate(() => Arcade.Backup.lastRestore());
  expect(rec.before).toBeUndefined();
  await page.evaluate(() => Arcade.Backup.open());
  await expect(page.locator('.bk-restored')).toContainText('Restored from a backup code');
  await expect(page.locator('.bk-undo')).toHaveCount(0);
  watch.check();
});

test('the preview and the panel fit a phone', async ({browser}) => {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
  const src = await ctx.newPage();
  await prepare(src, {store: device('clarinet')});
  await src.goto('index.html?nostart');
  await setUp(src, 'clarinet', 2, 3);
  const code = await src.evaluate(() => Arcade.Backup.fullEncode());
  await src.close();
  const ctx2 = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
  const page = await ctx2.newPage();
  await prepare(page, {store: device('flute')});
  await page.goto('index.html?nostart');
  await setUp(page, 'flute', 5, 5);
  await page.evaluate(() => Arcade.Backup.open());
  await shot(page, 'phone-panel');
  const wide = () => page.evaluate(() => [...document.querySelectorAll('.bk-who, .bk-compare, .bk-device')].filter(e => e.offsetParent)
    .some(e => e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1));
  expect(await wide()).toBe(false);
  await page.locator('.bk-in').fill(code);
  await page.locator('.bk-restore').click();
  await expect(page.locator('#uiConfirm .bk-who-in')).toBeVisible();
  await shot(page, 'phone-preview');
  expect(await wide()).toBe(false);
  const yes = await page.locator('#uiConfirm [data-act=yes]').boundingBox();
  expect(yes.y + yes.height).toBeLessThanOrEqual(844 + 400);   // reachable (the overlay scrolls)
  await ctx.close(); await ctx2.close();
});
