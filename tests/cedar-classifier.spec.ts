import { test, expect, type Page, type Locator } from '@playwright/test';
import { INTENTS, CHIP_IDS, FALLBACK_ANSWER } from '../src/data/cedarIntents';
import { scrollUntilCedarVisible } from './cedar-visibility';

/**
 * Cedar classifier routing tests.
 *
 * Drives the real Cedar FAB (the same bootChat() runtime that ships) and
 * asserts representative questions land on the right intent, that
 * out-of-scope questions get the out-of-scope reply, that a genuinely
 * ambiguous message triggers the clarify prompt rather than a guess, and
 * that a single-typo word still routes. This guards the keyword
 * classifier (classify / localAnswer / topMatches / fuzzyMatch) end to
 * end — through the DOM, not just the pure functions — so a trigger edit
 * that silently breaks routing is caught.
 *
 * Reduced motion is emulated so replies stream instantly and the
 * thinking pause collapses, keeping the suite fast and deterministic.
 *
 * Both browsers exercise the real DOM runtime over the HTTPS smoke preview.
 */

async function openCedar(page: Page): Promise<Locator> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const panel = page.locator('#cedarFabPanel');
  await (await scrollUntilCedarVisible(page)).click();
  // The full Cedar runtime is intentionally loaded only after someone
  // opens the launcher, keeping the marketing page's initial JS light.
  await expect(panel).toHaveAttribute('data-cedar-booted', '1', { timeout: 5000 });
  await expect(panel.locator('[data-cedar-input]')).toBeVisible();
  return panel;
}

/** Send a free-text question and resolve once a fresh bot reply lands. */
async function ask(panel: Locator, text: string): Promise<Locator> {
  const before = await panel.locator('.cedar-msg--bot').count();
  const input = panel.locator('[data-cedar-input]');
  await input.fill(text);
  await input.press('Enter');
  // A new bot bubble (the reply) is appended for every send.
  await expect(panel.locator('.cedar-msg--bot')).toHaveCount(before + 1, { timeout: 6000 });
  return panel.locator('.cedar-msg--bot .cedar-msg__bubble').last();
}

test('cedar routes representative questions to the right intent', async ({ page }) => {
  const panel = await openCedar(page);

  const cases: Array<{ q: string; expect: string }> = [
    { q: 'what does lumecon do', expect: 'structured economic impact analysis' },
    { q: 'how much does it cost', expect: 'Seed is the free private-beta plan' },
    { q: 'does this work for tribal nations', expect: 'Whole Nation' },
    { q: 'EPA grant', expect: 'Grant preparation is a strong use case' },
    { q: 'how long does it take', expect: 'Turnaround depends' },
    // Anchored on the question the demo intent closes with, which is
    // unique to it. This case used to assert 'Happy to set one up' --
    // a stock opener, not something that identifies the intent, and the
    // only case in this list that pinned a pleasantry rather than
    // substance. Removing that opener from the answer (it was one of
    // four 'Happy to's in the file) failed a routing test without
    // routing having changed.
    { q: 'can I see a demo', expect: 'What kind of impact are you hoping to measure?' },
    { q: 'what is cedar', expect: 'help process documents' },
    { q: 'how is this different from implan', expect: 'established input-output methods' },
    { q: 'what is indian country', expect: '18 U.S.C.' },
    { q: 'what does federally recognized mean', expect: '575 tribal entities' },
    { q: 'tell me about the dawes act', expect: 'patchwork of ownership' },
    { q: 'how do alaska native corporations work', expect: 'Alaska Native Claims Settlement Act' },
    { q: 'what is a CEDS', expect: 'Comprehensive Economic Development Strategy' },
    // Visitor phrasings that used to misroute: the product name to Cedar's
    // self-introduction, "who built this" to grants, a multi-county region
    // to the contact reply, and the AI-training and data-years questions to
    // the fallback.
    // company_overview was already answered above, so the repeat serves its
    // deeper answer.
    { q: 'What is Cedar Impact?', expect: 'guided data and review workflow' },
    { q: 'Who built this?', expect: 'Oxford-trained researchers' },
    { q: 'Do you support multi-county regions?', expect: 'overlapping regions' },
    { q: 'Is my data used to train AI?', expect: 'We do not sell personal information' },
    { q: 'What years of data are available?', expect: 'source vintage or base year' },
    // ...without the year triggers taking historical-range questions from
    // the intent that answers them.
    { q: 'What years does historical analysis cover?', expect: 'Historical analysis runs from' },
  ];

  for (const c of cases) {
    const bubble = await ask(panel, c.q);
    await expect(bubble, `"${c.q}" should route to its intent`).toContainText(c.expect, {
      timeout: 6000,
    });
  }
});

test('"support" as a verb is not a request to contact the team', async ({ page }) => {
  // The contact intent used to trigger on the bare word "support", so any
  // "Do you support X?" question that matched nothing longer got the contact
  // reply. Only support-as-a-service phrasings reach contact now.
  const panel = await openCedar(page);
  const contactReply = 'the team reads everything';
  const verbQuestions: Array<{ q: string; expect?: string }> = [
    { q: 'Do you support multi-county regions?', expect: 'overlapping regions' },
    // Tied 1-1 with geographies on "reservations" and lost on declaration order.
    { q: 'Do you support reservations and trust lands?', expect: 'reservations and trust lands' },
    // Matches no topic; it must not fall to contact by default.
    { q: 'Do you support Excel uploads?' },
  ];
  for (const c of verbQuestions) {
    const bubble = await ask(panel, c.q);
    await expect(bubble).toHaveText(/\S/, { timeout: 6000 });
    if (c.expect) {
      await expect(bubble, `"${c.q}" should reach its topic`).toContainText(c.expect);
    }
    expect(await bubble.innerText(), `"${c.q}" must not get the contact reply`).not.toContain(
      contactReply,
    );
  }
  // Each support request lands on contact; the second can only match through
  // the support-as-a-service phrasings, not through "contact".
  for (const q of ['How do I contact support?', 'Where can I get tech support?']) {
    const bubble = await ask(panel, q);
    await expect(bubble, `"${q}" still reaches contact`).toContainText(contactReply, {
      timeout: 6000,
    });
  }
});

test('the bare phrase a customer searches for reaches an answer, not the fallback', async ({
  page,
}) => {
  // "economic impact analysis" had no trigger anywhere and scored zero, so the
  // single most likely thing anyone types fell through to the generic
  // fallback. This gets its own test rather than a row in the sequential loop
  // above: that loop shares one conversation, every row there is a different
  // intent on purpose, and asking a second question that routes to
  // company_overview makes Cedar answer with its "let me go a level deeper"
  // variant -- the behaviour the repeat-question test further down protects.
  const panel = await openCedar(page);
  const bubble = await ask(panel, 'economic impact analysis');
  await expect(bubble, 'the searched phrase should reach company_overview').toContainText(
    'structured economic impact analysis',
    { timeout: 6000 },
  );
});

test('a page Cedar names in an answer is a link, not inert text', async ({ page }) => {
  const panel = await openCedar(page);
  /* Seven answers point somewhere as `lumecon.ai/<path>`, and every one of
     them rendered as plain text: renderRich's URL rule needs a scheme and
     its internal-path rule needs whitespace before the slash, which
     "lumecon.ai/" does not have. A destination a visitor cannot click is a
     destination the answer did not give them. */
  const bubble = await ask(panel, 'what is cedar commons');
  await expect(bubble).toContainText('shared project workspace');
  const link = bubble.locator('a[href="/cedar-commons"]');
  await expect(link, 'the named page is clickable').toHaveCount(1);
  await expect(link).toHaveText(/lumecon\.ai\/cedar-commons/);

  // And the same treatment reaches the answers that were already written
  // this way before the fix.
  const grove = await ask(panel, 'what is cedar grove');
  await expect(grove.locator('a[href="/cedar-grove"]')).toHaveCount(1);
});

test('a link Cedar writes is one anchor, however the URL was written', async ({ page }) => {
  const panel = await openCedar(page);
  /* renderRich used to linkify in four sequential passes, each re-scanning
     what the last had written. A fully-qualified same-site URL —
     "https://lumecon.ai/cedar", which is how the API writes them — came
     out as an anchor nested inside its own href attribute. One pass now,
     so nothing it emits is looked at again. */
  const shapes: Array<{ q: string; href: string }> = [
    { q: 'what is cedar commons', href: '/cedar-commons' },
    { q: 'what is cedar grove', href: '/cedar-grove' },
  ];
  for (const { q, href } of shapes) {
    const bubble = await ask(panel, q);
    await expect(bubble.locator(`a[href="${href}"]`)).toHaveCount(1);
    const html = await bubble.innerHTML();
    expect(html, `${q}: no anchor inside an href`).not.toMatch(/href="[^"]*<a /);
    expect(html, `${q}: no anchor inside an anchor`).not.toMatch(/<a [^>]*>(?:(?!<\/a>)[\s\S])*<a /);
  }
});

test('cedar answers about the team size and about joining are not the same answer', async ({
  page,
}) => {
  const panel = await openCedar(page);
  // "I want to work at Lumecon" is an application; "how many employees" is
  // a question about size. One trigger used to take both to the founder's
  // biography.
  const joining = await ask(panel, 'i want to work at lumecon');
  await expect(joining).toContainText('interest is always welcome');
  const size = await ask(panel, 'how many employees');
  await expect(size).toContainText('does not publish a headcount');

  /* And the two do not contradict each other. They did: one said nine and
     the other said no headcount is published, from the same surface. */
  const both = `${await joining.innerText()} ${await size.innerText()}`;
  expect(both, 'no headcount is asserted in either answer').not.toMatch(
    /team of (nine|eight|ten|\d+)/i,
  );
});

test('cedar sends an off-topic question to the out-of-scope reply', async ({ page }) => {
  const panel = await openCedar(page);
  const bubble = await ask(panel, 'who is the president of mexico');
  await expect(bubble).toContainText(
    "I'm Cedar AI, Lumecon's AI economic analyst; on this site I'm best",
  );
});

test('cedar asks to clarify when a message is genuinely ambiguous', async ({ page }) => {
  const panel = await openCedar(page);
  // Cedar only clarifies on genuine ambiguity now: a weak two-way tie on a
  // single bare word just answers the declaration-order winner. "tribal
  // pricing demo" names three distinct chip-bearing topics tied at the top
  // score, so Cedar should ask which one rather than guess.
  const bubble = await ask(panel, 'tribal pricing demo');
  await expect(bubble).toContainText('Did you mean');
});

test('cedar tolerates a single-letter typo', async ({ page }) => {
  const panel = await openCedar(page);
  // "pricng" is one edit from the "pricing" trigger.
  const bubble = await ask(panel, 'pricng');
  await expect(bubble).toContainText('Seed is the free private-beta plan');
});

test('every starter chip routes to its own intent, never the fallback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A chip is an explicit intent choice. Some labels (e.g. "How long
  // does an analysis take?") don't contain their own trigger phrases, so
  // re-classifying the label used to drop them to the generic fallback.
  // Fire each chip's click handler and confirm it answers with its own
  // intent. We dispatch the click directly (rather than driving the
  // cramped floating panel) because the bug lived in the chip handler's
  // routing, which the delegated listener runs regardless of layout.
  // Reload per chip because the first click collapses the chip rail.
  for (const id of CHIP_IDS) {
    const intent = INTENTS.find((i) => i.id === id)!;
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const panel = page.locator('#cedarFabPanel');
    await (await scrollUntilCedarVisible(page)).click();
    await expect(panel).toHaveAttribute('data-cedar-booted', '1', { timeout: 5000 });
    await page.evaluate((cid) => {
      const el = document.querySelector(`#cedarFabPanel .cedar-chip[data-intent="${cid}"]`);
      el?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }, id);
    const reply = panel.locator('.cedar-msg--bot .cedar-msg__bubble').last();
    await expect(reply, `chip "${id}" should answer with its own intent`).toContainText(
      intent.answer.slice(0, 30),
      { timeout: 6000 },
    );
    await expect(reply, `chip "${id}" must not fall back`).not.toContainText(
      FALLBACK_ANSWER.slice(0, 30),
    );
  }
});

test('cedar handles rapid back-to-back submits without breaking', async ({ page }) => {
  // Intentionally NOT reduced motion: this exercises the word-by-word
  // streaming + the transcript aria-busy toggle under concurrency.
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const panel = page.locator('#cedarFabPanel');
  await (await scrollUntilCedarVisible(page)).click();
  await expect(panel).toHaveAttribute('data-cedar-booted', '1', { timeout: 5000 });
  const input = panel.locator('[data-cedar-input]');

  // Fire two messages back-to-back, the second while the first is still
  // composing.
  await input.fill('what is lumecon');
  await input.press('Enter');
  await input.fill('how much does it cost');
  await input.press('Enter');

  // Both user turns and both replies (plus the welcome bubble) render.
  await expect(panel.locator('.cedar-msg--user')).toHaveCount(2, { timeout: 8000 });
  await expect(panel.locator('.cedar-msg--bot')).toHaveCount(3, { timeout: 12000 });
  // The aria-busy flag is released once streaming settles (never stuck).
  await expect(panel.locator('[data-cedar-transcript]')).toHaveAttribute('aria-busy', 'false', {
    timeout: 12000,
  });
  expect(errs).toEqual([]);
});

test('asking the same question twice goes deeper instead of repeating verbatim', async ({
  page,
}) => {
  const panel = await openCedar(page);
  const first = await ask(panel, 'how much does it cost');
  await expect(first).toContainText('Seed is the free private-beta plan');
  // The repeat should acknowledge the earlier answer and bridge into the
  // deeper (expanded) version rather than replaying the same paragraph.
  const second = await ask(panel, 'how much does it cost');
  await expect(second).toContainText('We touched on this earlier');
});

test('conversational filler rotates phrasing instead of replying identically', async ({ page }) => {
  const panel = await openCedar(page);
  const g1 = await ask(panel, 'hello');
  // Wait out the typing indicator: the bubble exists before its text lands.
  await expect(g1).toContainText(/\S/);
  const g1Text = (await g1.textContent()) ?? '';
  const g2 = await ask(panel, 'hello');
  await expect(g2).toContainText(/\S/);
  const g2Text = (await g2.textContent()) ?? '';
  expect(g2Text.length).toBeGreaterThan(0);
  expect(g2Text).not.toBe(g1Text);
});

test('a compound question answers the primary topic and chips the second', async ({ page }) => {
  const panel = await openCedar(page);
  const bubble = await ask(panel, 'how much does it cost and also is my data safe');
  // Primary: pricing.
  await expect(bubble).toContainText('Seed is the free private-beta plan');
  // The second half of the question surfaces as the first follow-up chip.
  const firstChip = panel.locator('.cedar-followups').last().locator('button').first();
  await expect(firstChip).toHaveText('Is my data safe?');
});

test('a returning visitor gets a welcome-back line tied to their last topic', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  // Simulate a previous visit (topic marker) + a fresh session (new tab).
  await page.evaluate(() => {
    localStorage.setItem(
      'lumecon:cedar:lastTopic',
      JSON.stringify({ id: 'pricing', ts: Date.now() }),
    );
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const panel = page.locator('#cedarFabPanel');
  await (await scrollUntilCedarVisible(page)).click();
  await expect(panel).toHaveAttribute('data-cedar-booted', '1', { timeout: 5000 });
  await expect(panel.locator('.cedar-msg--bot').last()).toContainText('Welcome back', {
    timeout: 5000,
  });
});

test('the idle nudge fires on the open FAB panel (position: fixed)', async ({ page }) => {
  // Fake timers so the 50s idle window can be fast-forwarded.
  await page.clock.install();
  const panel = await openCedar(page);
  const input = panel.locator('[data-cedar-input]');
  await input.fill('how much does it cost');
  await input.press('Enter');
  // Flush the thinking pause + streaming (short under reduced motion).
  await page.clock.runFor(3000);
  await expect(panel.locator('.cedar-msg--bot .cedar-msg__bubble').last()).toContainText(
    'Seed is the free private-beta plan',
  );
  // Leave the open panel idle past the nudge delay. The panel is
  // position: fixed, so this guards against visibility checks (like
  // offsetParent) that misreport fixed elements as hidden.
  await page.clock.runFor(55_000);
  await expect(panel.locator('.cedar-msg--bot .cedar-msg__bubble').last()).toContainText(
    'Still here if you need me',
  );
});
