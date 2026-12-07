// Besucherzaehlung: ungefaehrer Standort (2026-12-07)
//
// /assets/zaehler.js schickt jeden Seitenaufruf per POST an /z. Diese Edge Function laeuft direkt auf brandilla.de,
// liest den ungefaehren Standort, den Netlify aus der IP-Adresse ableitet (Land, Bundesland, Stadt), haengt ihn an
// und reicht den Aufruf an die Function seitenaufruf im Dashboard weiter.
// Die IP-Adresse selbst wird NICHT weitergegeben und nirgends gespeichert.
//
// Warum hier und nicht im Dashboard: Beim reinen Rewrite (netlify.toml, /z) saehe die Function im Dashboard nur
// den Netlify-Server als Absender, die Stadt waere falsch.
// Faellt diese Edge Function aus, greift dank onError "bypass" der Rewrite /z in netlify.toml: gezaehlt wird
// weiter, nur ohne Standort.

const ZIEL = 'https://app.brandilla.de/.netlify/functions/seitenaufruf';

export default async (request, context) => {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });

  let d = {};
  try { d = JSON.parse(await request.text()) || {}; } catch (e) { return new Response(null, { status: 400 }); }

  const geo = context.geo || {};
  d.g = {
    l: (geo.country && geo.country.code) || '',
    r: (geo.subdivision && geo.subdivision.code) || '',
    s: geo.city || ''
  };

  // Nur die Header weitergeben, die seitenaufruf braucht (Herkunftspruefung, Geraeteklasse, Bot-Filter)
  const h = new Headers({ 'Content-Type': 'text/plain' });
  for (const n of ['origin', 'referer', 'user-agent', 'purpose', 'sec-purpose', 'x-purpose', 'x-moz']) {
    const v = request.headers.get(n);
    if (v) h.set(n, v);
  }

  try {
    const res = await fetch(ZIEL, { method: 'POST', headers: h, body: JSON.stringify(d) });
    return new Response(null, { status: res.status === 204 ? 204 : res.status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('[zaehler-geo] Weitergabe nicht moeglich:', e && e.message);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
};

export const config = { path: '/z', method: 'POST', onError: 'bypass' };
