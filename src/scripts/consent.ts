// Consent banner logic. Google Tag Manager only loads after the visitor
// explicitly accepts analytics. The choice stays on the device, never sent to us.

interface ConsentChoice {
  analytics: boolean;
  version: number;
  updatedAt: string;
}

const STORAGE_KEY = 'nfcdex-consent';
const CONSENT_VERSION = 1;
const GTM_ID = 'GTM-5RS6V49H';

const banner = document.getElementById('consent-banner');
const title = document.getElementById('consent-title');
const status = document.getElementById('consent-status');
const acceptButton = document.getElementById('consent-accept');
const rejectButton = document.getElementById('consent-reject');
const settingsButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cookie-settings]'));

let lastTrigger: HTMLElement | null = null;

function readChoice(): ConsentChoice | null {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') as Partial<ConsentChoice> | null;
    if (raw && raw.version === CONSENT_VERSION && typeof raw.analytics === 'boolean') {
      return { analytics: raw.analytics, version: CONSENT_VERSION, updatedAt: raw.updatedAt || '' };
    }
  } catch {
    // Corrupt or unavailable storage is treated as no choice yet.
  }
  return null;
}

function writeChoice(analytics: boolean): void {
  const choice: ConsentChoice = { analytics, version: CONSENT_VERSION, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // Private modes may block storage; the choice still applies to this page view.
  }
}

function gtmLoaded(): boolean {
  return Boolean(document.querySelector('script[data-nfcdex-gtm]'));
}

function loadGtm(): void {
  if (gtmLoaded()) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  script.setAttribute('data-nfcdex-gtm', 'true');
  document.head.appendChild(script);
}

function updateConsent(granted: boolean): void {
  const w = window as unknown as { gtag?: (...args: unknown[]) => void };
  if (typeof w.gtag === 'function') {
    w.gtag('consent', 'update', { analytics_storage: granted ? 'granted' : 'denied' });
  }
}

function clearGaCookies(): void {
  const host = location.hostname;
  const domains = ['', host, `.${host}`];
  if (host.split('.').length > 2) domains.push(`.${host.split('.').slice(-2).join('.')}`);
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0]?.trim();
    if (!name || !/^_ga($|_)/.test(name)) continue;
    for (const domain of domains) {
      const domainPart = domain ? `; domain=${domain}` : '';
      document.cookie = `${name}=; Max-Age=0; path=/${domainPart}`;
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainPart}`;
    }
  }
}

function syncFooterSpace(): void {
  const root = document.documentElement;
  if (!banner || banner.hidden) {
    root.style.removeProperty('--consent-h');
    return;
  }
  root.style.setProperty('--consent-h', `${banner.offsetHeight + 8}px`);
}

function showBanner(reopened: boolean): void {
  if (!banner) return;
  banner.hidden = false;
  document.body.classList.add('consent-open');
  if (reopened && status) {
    const choice = readChoice();
    status.hidden = false;
    status.textContent =
      choice === null
        ? 'You have not made a choice yet.'
        : choice.analytics
          ? 'Your current choice: counting visits with Google Analytics.'
          : 'Your current choice: no analytics.';
  }
  syncFooterSpace();
  if (reopened && title) title.focus({ preventScroll: true });
}

function hideBanner(): void {
  if (!banner) return;
  banner.hidden = true;
  document.body.classList.remove('consent-open');
  syncFooterSpace();
  if (lastTrigger) {
    lastTrigger.focus({ preventScroll: true });
    lastTrigger = null;
  }
}

acceptButton?.addEventListener('click', () => {
  writeChoice(true);
  updateConsent(true);
  loadGtm();
  if (status) status.hidden = true;
  hideBanner();
});

rejectButton?.addEventListener('click', () => {
  const wasAccepted = readChoice()?.analytics === true || gtmLoaded();
  writeChoice(false);
  updateConsent(false);
  clearGaCookies();
  if (wasAccepted) {
    // Reload so an already-loaded GTM container stops running in this page.
    location.reload();
    return;
  }
  if (status) status.hidden = true;
  hideBanner();
});

for (const button of settingsButtons) {
  button.addEventListener('click', () => {
    lastTrigger = button;
    showBanner(true);
  });
}

window.addEventListener('resize', () => {
  if (banner && !banner.hidden) syncFooterSpace();
});

if (!readChoice()) {
  showBanner(false);
}
