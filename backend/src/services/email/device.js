/**
 * Turns a browser's User-Agent string into a short description for the sign-in alert email,
 * e.g. "Chrome 142 on Windows (computer)" or "Safari on iPhone (phone)".
 * Deliberately small: it only needs to be recognisable to the account owner.
 */

function browserOf(ua) {
  const rules = [
    [/Edg(?:e|A|iOS)?\/(\d+)/, 'Microsoft Edge'],
    [/OPR\/(\d+)|Opera\/(\d+)/, 'Opera'],
    [/SamsungBrowser\/(\d+)/, 'Samsung Internet'],
    [/Firefox\/(\d+)|FxiOS\/(\d+)/, 'Firefox'],
    [/CriOS\/(\d+)/, 'Chrome'],
    [/Chrome\/(\d+)/, 'Chrome'],
    [/Version\/(\d+)[^ ]* (?:Mobile\/\S+ )?Safari\//, 'Safari'],
  ];
  for (const [re, name] of rules) {
    const m = re.exec(ua);
    if (m) {
      const version = m.slice(1).find(Boolean);
      return version ? `${name} ${version}` : name;
    }
  }
  if (/Safari\//.test(ua)) return 'Safari';
  return null;
}

function systemOf(ua) {
  if (/iPhone/.test(ua)) return ['iPhone', 'phone'];
  if (/iPad/.test(ua)) return ['iPad', 'tablet'];
  if (/Android/.test(ua)) return ['Android', /Mobile/.test(ua) ? 'phone' : 'tablet'];
  if (/Windows/.test(ua)) return ['Windows', 'computer'];
  if (/CrOS/.test(ua)) return ['ChromeOS', 'computer'];
  if (/Mac OS X|Macintosh/.test(ua)) return ['macOS', 'computer'];
  if (/Linux/.test(ua)) return ['Linux', 'computer'];
  return [null, null];
}

/** @param {string | undefined} userAgent */
export function describeDevice(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return 'Unknown browser and device';
  const browser = browserOf(ua);
  const [system, kind] = systemOf(ua);
  if (!browser && !system) return 'Unknown browser and device';
  const main = [browser || 'Unknown browser', system].filter(Boolean).join(' on ');
  return kind ? `${main} (${kind})` : main;
}
