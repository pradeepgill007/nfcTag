import { useEffect, useRef } from 'react';
import { useTexts } from './lang';
import { Phone, ShopPage } from './phone';

export type Design = {
  name: string;
  theme: string;
  instagram: boolean;
  website: boolean;
  // True once the visitor changed something here.
  own: boolean;
};

export const COLOURS = [
  { theme: 'peach', de: 'Pfirsich', en: 'Peach' },
  { theme: 'rose', de: 'Rosé', en: 'Rose' },
  { theme: 'lavender', de: 'Lavendel', en: 'Lavender' },
  { theme: 'sky', de: 'Himmel', en: 'Sky' },
  { theme: 'aqua', de: 'Aqua', en: 'Aqua' },
  { theme: 'mint', de: 'Minze', en: 'Mint' },
];

// First letters of the first two words, skipping words like "&".
function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter((word) => /[\p{L}\p{N}]/u.test(word))
      .slice(0, 2)
      .map((word) => [...word][0])
      .join('')
      .toUpperCase() || '?'
  );
}

// The visitor sets up their own page.
export function Builder({
  design,
  onChange,
}: {
  design: Design;
  onChange: (change: Partial<Design>) => void;
}) {
  const { lang, t } = useTexts();
  const field = useRef<HTMLInputElement>(null);
  const name = design.name.trim() || t('Ihr Laden', 'Your shop');

  // Long names shrink until they fit the line.
  useEffect(() => {
    const input = field.current!;
    const fit = () => {
      input.style.fontSize = '';
      const share = input.clientWidth / input.scrollWidth;
      if (share < 1) {
        const size = parseFloat(getComputedStyle(input).fontSize);
        input.style.fontSize = `${size * share * 0.97}px`;
      }
    };
    fit();
    document.fonts.ready.then(fit);
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, [design.name]);

  return (
    <section id="seite" className="builder" data-theme-preview={design.theme}>
      <div className="wrap">
        <div className="text">
          <h2>
            {t(
              'Wie heißt Ihr Laden? Tippen Sie den Namen ein.',
              'What’s the name of your shop? Type it in.',
            )}
          </h2>
          <input
            ref={field}
            className="name"
            maxLength={28}
            autoComplete="off"
            spellCheck={false}
            aria-label={t('Name Ihres Ladens', 'Name of your shop')}
            value={design.name}
            onChange={(e) => onChange({ name: e.target.value })}
            onFocus={(e) => e.target.select()}
          />
          <p className="lead">
            {t(
              'Diese Seite öffnet sich, wenn Kunden ihr Handy an Ihre Karte halten. Wo jetzt die Buchstaben stehen, ist später Ihr Logo.',
              'This page opens when customers hold their phone to your card. Your logo goes where the letters are now.',
            )}
          </p>
          <div className="choices">
            <div>
              <h3>{t('Ihre Farbe', 'Your colour')}</h3>
              <div className="colours">
                {COLOURS.map((colour) => (
                  <button
                    key={colour.theme}
                    type="button"
                    data-theme-preview={colour.theme}
                    aria-label={colour[lang]}
                    aria-pressed={colour.theme === design.theme}
                    onClick={() => onChange({ theme: colour.theme })}
                  />
                ))}
              </div>
            </div>
            <div>
              <h3>{t('Ihre Knöpfe', 'Your buttons')}</h3>
              <div className="toggles">
                <button
                  type="button"
                  aria-pressed={design.instagram}
                  onClick={() => onChange({ instagram: !design.instagram })}
                >
                  Instagram
                </button>
                <button
                  type="button"
                  aria-pressed={design.website}
                  onClick={() => onChange({ website: !design.website })}
                >
                  Website
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="preview" inert>
          <Phone>
            <ShopPage
              name={name}
              theme={design.theme}
              mark={<span>{initials(name)}</span>}
              instagram={design.instagram}
              website={design.website}
            />
          </Phone>
        </div>
      </div>
    </section>
  );
}
