import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(rel, 'utf8');

test('GTM is not loaded eagerly and Consent Mode defaults are set in the head', () => {
  const layout = read('src/layouts/BaseLayout.astro');
  assert.ok(
    !/<script[^>]*\ssrc="https:\/\/www\.googletagmanager\.com\/gtm\.js/.test(layout),
    'GTM must not be a static script tag',
  );
  assert.ok(layout.includes("gtag('consent', 'default'"));
  for (const key of ['ad_storage', 'ad_user_data', 'ad_personalization', 'analytics_storage']) {
    assert.ok(layout.includes(key), `missing Consent Mode field ${key}`);
  }
  assert.match(layout, /analytics_storage:\s*analytics \? 'granted' : 'denied'/);
  assert.ok(layout.includes('GTM-5RS6V49H'));
  assert.ok(layout.includes('nfcdex-consent'));
  assert.ok(layout.includes('id="consent-banner"'));
  assert.ok(layout.includes('id="consent-accept"'));
  assert.ok(layout.includes('id="consent-reject"'));
  assert.ok(layout.includes('/cookies/'));
});

test('consent script stores the choice, loads GTM on accept and clears GA cookies on withdrawal', () => {
  const script = read('src/scripts/consent.ts');
  assert.ok(script.includes("const STORAGE_KEY = 'nfcdex-consent'"));
  assert.ok(script.includes('const CONSENT_VERSION = 1'));
  assert.ok(script.includes("gtag('consent', 'update'"));
  assert.match(script, /\^_ga\(\$\|_\)/);
  assert.ok(script.includes('location.reload()'));
  assert.ok(script.includes("script[data-nfcdex-gtm]"));
  assert.ok(script.includes('[data-cookie-settings]'));
  assert.ok(script.includes('clearGaCookies'));
});

test('footer and cookies page expose cookie settings and explain analytics', () => {
  const footer = read('src/components/Footer.astro');
  assert.ok(footer.includes('data-cookie-settings'));
  assert.ok(footer.includes('href="/cookies/"'));

  const page = read('src/pages/cookies.astro');
  assert.ok(page.includes('data-cookie-settings'));
  assert.match(page, /page views/i);
  assert.match(page, /scroll/i);
  assert.match(page, /Google Analytics/);
  assert.match(page, /local storage/i);
  assert.ok(page.includes('nfcdex-consent'));
  assert.ok(!page.includes('\u2014'), 'cookies page contains an em dash');
});
