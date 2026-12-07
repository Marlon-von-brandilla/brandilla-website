/*
 * brandilla – Cookie-Einwilligung (DSGVO / § 25 TDDDG)
 *
 * - Der Banner fragt nur noch eine Sache: Statistik mit Google Analytics 4.
 *   GA wird erst NACH Zustimmung geladen (vorher keine Anfrage an Google), ohne Google-Signale und
 *   ohne Werbefunktionen ("Keine Werbe-Cookies" im Banner-Text muss so bleiben).
 * - YouTube-Videos fragen selbst: Platzhalter mit "Video laden", erst dann youtube-nocookie.com.
 *   Die Entscheidung gilt nur für den aktuellen Seitenaufruf und wird nicht gespeichert.
 * - Widerruf jederzeit über jeden Link mit data-cc="show-preferencesModal" (Footer: "Cookie-Einstellungen").
 * - Die Besucherzählung ohne Cookies (/assets/zaehler.js) läuft unabhängig davon und braucht keine Einwilligung.
 *
 * Gestaltung (rechtlich wichtig, bitte nicht "optimieren"):
 *   "Nein danke" und "Klar, zählt mit" sind gleich groß, gleich gestaltet, auf derselben Ebene.
 *   Kein vorausgewähltes Häkchen, kein "Weitersurfen = Zustimmung", Schließen ohne Wahl gibt es nicht.
 *
 * Bibliothek: vanilla-cookieconsent v3 (MIT, lokal gehostet unter /assets/consent/).
 * Bei inhaltlichen Änderungen (neue Dienste) REVISION erhöhen → alle Besucher werden neu gefragt.
 *   Revision 2 (2026-12-07): Gorilla-Text, nur noch Statistik, Balken unten, YouTube aus dem Banner genommen.
 */
(function () {
  'use strict';

  var GA_ID = 'G-02C7GTHDB3';
  var REVISION = 2;
  var gaLoaded = false;

  /* ---------- Google Analytics (nur nach Einwilligung) ---------- */
  function loadGA() {
    if (gaLoaded) return;
    gaLoaded = true;
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function disableGA() {
    window['ga-disable-' + GA_ID] = true;
    if (window.gtag) {
      window.gtag('consent', 'update', { analytics_storage: 'denied' });
    }
    // GA-Cookies auf allen möglichen Domains entfernen
    var host = location.hostname;
    var domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (/^_ga/.test(name) || name === '_gid' || name === '_gat') {
        domains.forEach(function (d) {
          document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  /* ---------- YouTube: fragt am Video selbst, nicht im Banner ---------- */
  var mediaPlaceholderText =
    'Hier ist ein YouTube-Video eingebettet. Beim Abspielen werden Daten (u. a. Ihre IP-Adresse) ' +
    'an Google/YouTube übertragen. Mehr in der <a href="/datenschutz">Datenschutzerklärung</a>.';
  var mediaFreigegeben = false;   // nur für diesen Seitenaufruf

  function activateMedia() {
    document.querySelectorAll('iframe[data-cc-src]').forEach(function (f) {
      if (!f.getAttribute('src')) f.setAttribute('src', f.getAttribute('data-cc-src'));
      var ph = f.parentNode && f.parentNode.querySelector('.cc-media-ph');
      if (ph) ph.remove();
    });
  }

  function addPlaceholders() {
    document.querySelectorAll('iframe[data-cc-src]').forEach(function (f) {
      if (f.getAttribute('src')) return;
      var parent = f.parentNode;
      if (!parent || parent.querySelector('.cc-media-ph')) return;
      if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
      var ph = document.createElement('div');
      ph.className = 'cc-media-ph';
      ph.innerHTML =
        '<div class="cc-media-ph__inner">' +
        '<p>' + mediaPlaceholderText + '</p>' +
        '<button type="button" class="cc-media-ph__btn">Video laden</button>' +
        '</div>';
      ph.querySelector('.cc-media-ph__btn').addEventListener('click', function () {
        mediaFreigegeben = true;
        activateMedia();
      });
      parent.appendChild(ph);
    });
  }

  function mediaPruefen() { if (mediaFreigegeben) activateMedia(); else addPlaceholders(); }

  /* ---------- Zustand anwenden ---------- */
  function applyConsent() {
    if (window.CookieConsent && CookieConsent.acceptedCategory('analytics')) loadGA(); else disableGA();
  }

  function onChange(ctx) {
    // Statistik widerrufen → Seite neu laden, damit bereits geladenes GA sicher entfernt ist
    var changed = (ctx && ctx.changedCategories) || [];
    if (changed.indexOf('analytics') !== -1 && !CookieConsent.acceptedCategory('analytics') && gaLoaded) {
      disableGA();
      location.reload();
      return;
    }
    applyConsent();
  }

  function init() {
    // Video-Platzhalter auch dann, wenn die Banner-Bibliothek nicht geladen werden konnte
    mediaPruefen();
    new MutationObserver(mediaPruefen).observe(document.body, { childList: true, subtree: true });

    if (!window.CookieConsent) return;

    // "Einstellungen" in der Fußzeile des Banners öffnet die Einstellungen (die Bibliothek bindet data-cc nur
    // an Elemente außerhalb des Banners).
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest && e.target.closest('#cc-main [data-cc="show-preferencesModal"]');
      if (!a) return;
      e.preventDefault();
      CookieConsent.showPreferences();
    });

    CookieConsent.run({
      revision: REVISION,
      cookie: { name: 'cc_brandilla', expiresAfterDays: 182 },
      guiOptions: {
        consentModal: { layout: 'bar inline', position: 'bottom', equalWeightButtons: true, flipButtons: true },
        preferencesModal: { layout: 'box', equalWeightButtons: true, flipButtons: true }
      },
      onFirstConsent: applyConsent,
      onConsent: applyConsent,
      onChange: onChange,
      categories: {
        necessary: { enabled: true, readOnly: true },
        analytics: {}
      },
      language: {
        default: 'de',
        translations: {
          de: {
            consentModal: {
              title: 'Kurze Frage vom Gorilla 🦍',
              description:
                'Wir zählen gern, welche Seiten gelesen werden, damit wir mehr von dem machen, was euch interessiert. ' +
                'Keine Werbe-Cookies, kein Weiterverkauf, versprochen.',
              acceptAllBtn: 'Klar, zählt mit',
              acceptNecessaryBtn: 'Nein danke',
              footer:
                '<span>Statistik mit Google Analytics</span>' +
                '<a href="#" data-cc="show-preferencesModal">Einstellungen</a>' +
                '<a href="/datenschutz">Datenschutz</a>' +
                '<a href="/impressum">Impressum</a>'
            },
            preferencesModal: {
              title: 'Cookie-Einstellungen',
              acceptAllBtn: 'Klar, zählt mit',
              acceptNecessaryBtn: 'Nein danke',
              savePreferencesBtn: 'Auswahl speichern',
              closeIconLabel: 'Schließen',
              sections: [
                {
                  description:
                    'Hier entscheidet ihr, ob wir mitzählen dürfen. Eure Einwilligung ist freiwillig und lässt sich ' +
                    'jederzeit über „Cookie-Einstellungen“ im Footer widerrufen. Mehr in unserer ' +
                    '<a href="/datenschutz">Datenschutzerklärung</a>.'
                },
                {
                  title: 'Notwendig',
                  description:
                    'Speichert eure Auswahl (Cookie „cc_brandilla“, 6 Monate), damit wir nicht bei jedem Besuch neu fragen.',
                  linkedCategory: 'necessary'
                },
                {
                  title: 'Statistik – Google Analytics',
                  description:
                    'Google Analytics 4 (Google Ireland Ltd.) zeigt uns, welche Seiten gelesen werden und woher Besucher kommen. ' +
                    'Ohne Google-Signale und ohne Werbefunktionen. Cookies: _ga, _ga_* (bis 14 Monate). Eine Übermittlung ' +
                    'in die USA ist möglich; Google ist nach dem EU-US Data Privacy Framework zertifiziert.',
                  linkedCategory: 'analytics'
                },
                {
                  title: 'Ohne Einwilligung: Besucherzählung',
                  description:
                    'Unabhängig davon zählen wir Seitenaufrufe anonym und ohne Cookies (Seite, Herkunfts-Website, Gerätetyp, ' +
                    'ungefähre Region; keine IP-Adresse, keine Wiedererkennung). Details in der Datenschutzerklärung.'
                }
              ]
            }
          }
        }
      }
    }).then(applyConsent);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
