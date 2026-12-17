import { expect, test, type Page } from '@playwright/test';

type Ev = { midi: number; start: number; dur: number };
type Pb = { events: Ev[] };

const SEMITONES: Record<string, number> = { m2: 1, M2: 2, m3: 3, M3: 4, P4: 5, TT: 6, P5: 7, m6: 8, M6: 9, m7: 10, M7: 11, P8: 12 };

/** Start already onboarded, with optional settings. */
async function seed(page: Page, settings: Record<string, unknown> = {}) {
  await page.addInitScript((s) => {
    localStorage.setItem('auris:state:v1', JSON.stringify({ version: 1, onboarded: true, settings: s }));
  }, settings);
}

const answer = (page: Page) => page.evaluate(() => (globalThis as unknown as { __aurisAnswer: string[] }).__aurisAnswer);
const plays = (page: Page) => page.evaluate(() => (globalThis as unknown as { __aurisPlays?: Pb[] }).__aurisPlays ?? []);

test('onboarding leads to Today', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 3; i++) await page.getByTestId('onboarding-next').click();
  await expect(page.getByText('Ready to train your ear?')).toBeVisible();
  await expect(page.getByTestId('tab-piano')).toBeVisible();
});

test('appearance setting switches between light and dark', async ({ page }) => {
  await seed(page, { theme: 'dark' });
  await page.goto('/settings');
  // first opaque background behind a point in the page body
  const bg = () =>
    page.evaluate(() => {
      let el: Element | null = document.elementFromPoint(8, 500);
      while (el) {
        const c = getComputedStyle(el).backgroundColor;
        if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c;
        el = el.parentElement;
      }
      return '';
    });
  await expect.poll(bg).not.toBe('');
  const dark = await bg();
  await expect(async () => {
    await page.getByTestId('theme-light').click();
    expect(await bg()).not.toBe(dark);
  }).toPass();
  // state is persisted on a short debounce
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('auris:state:v1') ?? '{}').settings?.theme)).toBe('light');
});

test('piano names the interval between the last two notes', async ({ page }) => {
  await seed(page);
  await page.goto('/piano');
  // press near the front of the key, where a finger lands
  const press = async (midi: number) => {
    const key = page.getByTestId(`piano-key-${midi}`);
    const box = (await key.boundingBox())!;
    // a finger-like press: down, a short hold, up (an instant click can be dropped)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 16);
    await page.mouse.down();
    await page.waitForTimeout(80);
    await page.mouse.up();
  };
  const readout = page.getByTestId('piano-readout');
  // the static page paints before React attaches handlers: retry the first press until it registers
  await expect(async () => {
    await press(60);
    await expect(readout).toContainText('C4', { timeout: 1000 });
  }).toPass();
  await press(64);
  await expect(readout).toContainText('up a Major 3rd from C4');
  await press(59);
  await expect(readout).toContainText('down a Perfect 4th from E4');
});

test('interval sounds match their answers across a full session', async ({ page }) => {
  await seed(page, { sessionLength: 10, maskPitch: false });
  await page.goto('/session/intervals-up?level=2');
  for (let i = 0; i < 10; i++) {
    await expect.poll(async () => (await answer(page))?.length ?? 0).toBeGreaterThan(0);
    // wait for the question's own playback, then check its two notes against the answer
    await expect.poll(async () => (await plays(page)).length).toBeGreaterThan(i);
    const [id] = await answer(page);
    const pb = (await plays(page)).at(-1)!;
    const notes = pb.events.slice(-2).map((e) => e.midi);
    expect(notes[1] - notes[0], `question ${i + 1}: ${id}`).toBe(SEMITONES[id]);

    await page.getByTestId(`option-${id}`).click();
    await expect(page.getByTestId('feedback-correct')).toBeVisible();
    await expect(page.getByTestId('heard-keyboard')).toBeVisible();
    await page.getByTestId('next-button').click();
  }
  await expect(page.getByText(/10\s*\/\s*10|100%/).first()).toBeVisible();
});

test('"Watch it" replays the answer with a lead-in', async ({ page }) => {
  await seed(page);
  await page.goto('/session/triads?level=0');
  await expect.poll(async () => (await answer(page))?.length ?? 0).toBeGreaterThan(0);
  const [id] = await answer(page);
  await page.getByTestId(`option-${id}`).click();
  const before = (await plays(page)).length;
  await page.getByTestId('watch-it').click();
  await expect.poll(async () => (await plays(page)).length).toBeGreaterThan(before);
  const replay = (await plays(page)).at(-1)!;
  // the replay is delayed so the falling notes can land in time
  expect(Math.min(...replay.events.map((e) => e.start))).toBeGreaterThanOrEqual(1.4);
});
