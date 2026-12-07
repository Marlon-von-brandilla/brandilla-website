/*
 * brandilla – Besucherzählung ohne Cookies (2026-12-07)
 *
 * Zählt jeden Seitenaufruf, auch wenn der Cookie-Banner abgelehnt wurde. Braucht keine Einwilligung,
 * weil nichts auf dem Gerät gespeichert oder ausgelesen wird (kein Cookie, kein localStorage, keine Kennung).
 * Gesendet wird nur: Pfad der Seite, Domain der Herkunftsseite (nicht die ganze Adresse), utm_source falls vorhanden.
 *
 * Ziel: brandilla.de/z → (Rewrite in netlify.toml) → Function seitenaufruf im Dashboard (app.brandilla.de),
 * die eine Zeile in website_aufrufe schreibt. Auswertung: Dashboard → Website & SEO → „Alle Besuche (ohne Cookies)“.
 * Schlägt die Zählung fehl, merkt der Besucher nichts.
 */
(function () {
  'use strict';
  try {
    if (navigator.webdriver) return;                       // automatisierte Browser nicht zählen
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { ref = ''; }
    var utm = '';
    try { utm = new URLSearchParams(location.search).get('utm_source') || ''; } catch (e) { utm = ''; }
    var daten = JSON.stringify({ p: location.pathname, r: ref, u: utm.slice(0, 30) });
    var ok = false;
    if (navigator.sendBeacon) {
      ok = navigator.sendBeacon('/z', new Blob([daten], { type: 'text/plain' }));
    }
    if (!ok && window.fetch) {
      fetch('/z', { method: 'POST', body: daten, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
    }
  } catch (e) { /* Zählung darf die Seite nie stören */ }
})();
