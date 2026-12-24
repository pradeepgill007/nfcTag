import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { beep, useDrag } from './helpers';
import { Line } from './icons';
import { useTexts } from './lang';
import { CardPrint, Phone, ReviewDemo, type Screen } from './phone';
import { SALON } from './shops';

// Slide the phone to the card terminal (paid) or to our card (review).
export function Opening({ children }: { children: ReactNode }) {
  const { t, eur } = useTexts();
  const rail = useRef<HTMLDivElement>(null);
  // -1 is at the terminal, 0 in the middle, 1 at the card.
  const [place, setPlace] = useState(0);
  const [screen, setScreen] = useState<Screen>('lock');

  function go(to: number) {
    setPlace(to);
    setScreen(to > 0 ? 'page' : 'lock');
    if (to < 0) {
      beep(1050, 0.1);
      beep(1050, 0.1, 'sine', 0.05, 0.16);
    }
    if (to > 0) beep(1320, 0.1);
  }

  const [offset, dragHandlers] = useDrag(({ x }, tapped) => {
    if (tapped) return go(place ? 0 : 1);
    // Both ends are about a quarter of the rail away from the middle.
    const end = place + x / (rail.current!.clientWidth * 0.26);
    go(end < -0.45 ? -1 : end > 0.45 ? 1 : 0);
  });

  return (
    <section className="opening">
      <div className="stage">
        {children}
        <h1>
          <span>{t('Bezahlen kennt jeder.', 'You know tap to\u00a0pay.')}</span>{' '}
          <span>
            {t('Bewerten geht genauso.', 'This is tap to\u00a0review.')}
          </span>
        </h1>
        <div ref={rail} className={`rail ${place ? 'moved' : ''}`}>
          <button
            type="button"
            className="terminal"
            aria-label={t(
              'Handy ans Kartengerät halten',
              'Hold the phone to the card terminal',
            )}
            onClick={() => go(-1)}
          >
            <span className="display">
              <b>{place < 0 ? '✓' : eur(12.4)}</b>
              {place < 0
                ? t('Zahlung erfolgt', 'Payment complete')
                : t('Karte oder Handy', 'Card or phone')}
            </span>
            <span className="keys">
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} />
              ))}
            </span>
          </button>
          <div
            className={`slider ${offset ? 'held' : ''}`}
            style={
              {
                '--place': place,
                '--offset': `${offset?.x ?? 0}px`,
              } as CSSProperties
            }
            {...dragHandlers}
          >
            <button
              type="button"
              className="arrow left"
              aria-label={t('Nach links', 'Left')}
              onClick={() => go(-1)}
            >
              <Line d="M15 4l-8 8 8 8" />
            </button>
            <button
              type="button"
              className="arrow right"
              aria-label={t('Nach rechts', 'Right')}
              onClick={() => go(1)}
            >
              <Line d="M9 4l8 8-8 8" />
            </button>
            <Phone>
              {place < 0 ? (
                <div className="view paid">
                  <Line d="M4 12.5l5.5 5.5L20 7" />
                  <b>
                    {eur(12.4)}
                    <br />
                    {t('bezahlt', 'paid')}
                  </b>
                </div>
              ) : (
                <ReviewDemo
                  shop={SALON}
                  screen={screen}
                  onScreen={(next) =>
                    next === 'lock' ? go(0) : setScreen(next)
                  }
                  hint={t(
                    'Schieben Sie mich nach links oder rechts',
                    'Slide me left or right',
                  )}
                  instagram={false}
                />
              )}
            </Phone>
          </div>
          <button
            type="button"
            className="card"
            aria-label={t(
              'Handy an die Karte halten',
              'Hold the phone to the card',
            )}
            onClick={() => go(1)}
          >
            <CardPrint />
          </button>
        </div>
        <div className="below">
          <p>
            {t(
              'Handy ans Gerät halten. Piep. Bezahlt.',
              'Phone to the terminal. Beep. Paid.',
            )}
          </p>
          <p>
            {t(
              'Handy an unsere Karte auf Ihrer Theke halten. Piep. Bei Google bewerten. Ohne App.',
              'Phone to our card on your counter. Beep. Review on Google. No app.',
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
