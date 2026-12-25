'use client';

import { useEffect, useRef, useState } from 'react';
import { WhatsAppLogo } from '../t/[code]/link-button';
import { Builder, type Design } from './builder';
import { whatsappUrl } from './helpers';
import { Logo } from './icons';
import { LangContext, TEXTS, type Lang } from './lang';
import { Opening } from './opening';
import { Prices } from './prices';
import { Race } from './race';
import { CAFE } from './shops';
import { Street } from './street';
import { TwoPhones } from './two-phones';

// Two shops in the street have a colour the builder doesn't offer.
const NEAREST: Record<string, string> = { butter: 'peach', periwinkle: 'sky' };

export function Home({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [lang, setLang] = useState<Lang>('de');
  const [design, setDesign] = useState<Design>({
    name: CAFE.name,
    theme: CAFE.theme,
    instagram: true,
    website: false,
    own: false,
  });
  const [chatHidden, setChatHidden] = useState(true);
  const { t } = TEXTS[lang];

  // The round WhatsApp button stays away from the opening, and while the order
  // button is on the screen.
  useEffect(() => {
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio >= 0.05) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setChatHidden(visible.size > 0);
      },
      { threshold: 0.05 },
    );
    for (const element of root.current!.querySelectorAll('.opening, .order')) {
      observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <LangContext value={TEXTS[lang]}>
      <div ref={root} className={`home ${fonts}`} lang={lang}>
        <main>
          <Opening>
            <header>
              <Logo />
              <nav aria-label={t('Seite', 'Page')}>
                <a href="#seite">{t('Ihre Seite', 'Your page')}</a>
                <a href="#preise">{t('Preise', 'Prices')}</a>
              </nav>
              <div
                className="languages"
                role="group"
                aria-label="Sprache / Language"
              >
                {(['de', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={code === lang}
                    onClick={() => setLang(code)}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            </header>
          </Opening>
          <TwoPhones />
          <Race />
          <Street
            onPick={({ name, theme }) =>
              // A starting point for the builder, until they change it there.
              setDesign((d) =>
                d.own ? d : { ...d, name, theme: NEAREST[theme] ?? theme },
              )
            }
          />
          <Builder
            design={design}
            onChange={(change) =>
              setDesign((d) => ({ ...d, ...change, own: true }))
            }
          />
          <Prices design={design} />
        </main>
        <footer>
          <div className="wrap">
            <Logo />
            <p>
              {t(
                'Karten für Google-Bewertungen, aus Berlin.',
                'Cards for Google reviews, from Berlin.',
              )}
            </p>
            <p className="note">
              {t(
                'Google ist eine Marke von Google LLC. Tapcheers gehört nicht zu Google.',
                'Google is a trademark of Google LLC. Tapcheers is not part of Google.',
              )}
            </p>
          </div>
        </footer>
        <a
          className={`chat ${chatHidden ? 'away' : ''}`}
          href={whatsappUrl(
            t(
              'Hallo Tapcheers, ich möchte die Karte für meinen Laden. Wie geht es weiter?',
              'Hello Tapcheers, I’d like the card for my shop. What happens next?',
            ),
          )}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('Per WhatsApp schreiben', 'Message us on WhatsApp')}
        >
          <WhatsAppLogo />
          <span>WhatsApp</span>
        </a>
      </div>
    </LangContext>
  );
}
