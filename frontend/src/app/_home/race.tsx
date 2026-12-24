import {
  useEffect,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { beep, reducedMotion } from './helpers';
import { Face, Line, Star } from './icons';
import { useTexts } from './lang';
import { Phone, ShopPage } from './phone';
import { SALON } from './shops';

// The visitor plays both ways to a review and the clocks compare them.
export function Race() {
  const { t, num } = useTexts();
  const [without, setWithout] = useState<number | null>(null);
  const [withCard, setWithCard] = useState<number | null>(null);

  let result = '';
  if (without !== null && withCard !== null) {
    const faster = num(without - withCard);
    result =
      without > withCard
        ? t(
            `Mit Karte waren Sie ${faster} Sekunden schneller.`,
            `With the card you were ${faster} seconds faster.`,
          )
        : t(
            'Diesmal war der lange Weg schneller. Noch mal?',
            'The long way was faster this time. Again?',
          );
  } else if (without !== null) {
    result = t(
      `Ohne Karte: ${num(without)} Sekunden. Jetzt mit Karte.`,
      `Without the card: ${num(without)} seconds. Now with it.`,
    );
  } else if (withCard !== null) {
    result = t(
      `Mit Karte: ${num(withCard)} Sekunden. Jetzt ohne.`,
      `With the card: ${num(withCard)} seconds. Now without.`,
    );
  }

  return (
    <section className="race">
      <div className="wrap">
        <div className="text">
          <h2>
            {t(
              'Zwei Wege zur Google-Bewertung. Stoppen Sie selbst.',
              'Two ways to a Google review. Time them yourself.',
            )}
          </h2>
          <p className="lead">
            {t(
              'Spielen Sie Ihren Kunden: einmal ohne Karte, einmal mit.',
              'Be your own customer: once without the card, once with it.',
            )}
          </p>
          <p className="result" aria-live="polite">
            {result}
          </p>
        </div>
        <div className="track">
          <Lane
            title={t('Ohne Karte', 'Without card')}
            number={1}
            steps={WITHOUT_CARD}
            onTime={setWithout}
          />
          <Lane
            title={t('Mit Karte', 'With card')}
            number={2}
            steps={WITH_CARD}
            onTime={setWithCard}
          />
        </div>
      </div>
    </section>
  );
}

type Step = ComponentType<{ onDone: () => void }>;

function Lane({
  title,
  number,
  steps,
  onTime,
}: {
  title: string;
  number: number;
  steps: Step[];
  onTime: (seconds: number | null) => void;
}) {
  const { t, num } = useTexts();
  const [step, setStep] = useState(0);
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const seconds = (now - start) / 1000;
  const running = step > 0 && step < steps.length;
  const CurrentStep = steps[step];

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(timer);
  }, [running]);

  function next() {
    const time = performance.now();
    setNow(time);
    if (step === 0) setStart(time);
    setStep(step + 1);
    beep(690 + step * 70, 0.07);
    if (step === steps.length - 1) {
      beep(1240, 0.2, 'sine', 0.05, 0.08);
      onTime((time - start) / 1000);
    }
  }

  function again() {
    setStep(0);
    setStart(0);
    setNow(0);
    onTime(null);
  }

  return (
    <div className="lane">
      <h3>{title}</h3>
      <div className="clock">{num(seconds)}</div>
      <Phone>
        {CurrentStep ? (
          <CurrentStep onDone={next} />
        ) : (
          <div className="view black">
            <b>{num(seconds)} s</b>
            <span>
              {steps.length - 1} {t('Schritte', 'steps')}
            </span>
            <button type="button" className="again" onClick={again}>
              {t('Noch mal', 'Again')}
            </button>
          </div>
        )}
      </Phone>
      <span className="number" aria-hidden="true">
        {number}
      </span>
    </div>
  );
}

const WITHOUT_CARD: Step[] = [
  Go,
  OpenMaps,
  FindShop,
  FindReviews,
  WriteReview,
  TapStars,
];
const WITH_CARD: Step[] = [Go, TapCard, TapGoogle, TapStars];

function wrong(e: MouseEvent<HTMLButtonElement>) {
  beep(180, 0.12, 'square', 0.02);
  if (reducedMotion()) return;
  e.currentTarget.animate(
    { translate: ['0', '-6px', '6px', '0'] },
    { duration: 300 },
  );
}

function Task({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="view task">
      <h4>{title}</h4>
      {children}
    </div>
  );
}

function Go({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <div className="view black">
      <button type="button" className="go" onClick={onDone}>
        {t('Los!', 'Go!')}
      </button>
    </div>
  );
}

const MAPS = '#34a853';
const APPS = [
  ['#f2994a', 'M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z'],
  ['#5b6cff', 'M5 7h14v10H5zM5 7l7 6 7-6'],
  ['#e5484d', 'M9 7l8 5-8 5z'],
  [
    '#6b7280',
    'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM12 5v3M12 16v3M5 12h3M16 12h3',
  ],
  ['#22a06b', 'M6 17V9M12 17V6M18 17v-5'],
  ['#d9489c', 'M12 18s-6-4-6-8a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 8-6 8z'],
  ['#1b1b1b', 'M7 6h10v12H7zM10 15h4'],
  [
    '#8a63d2',
    'M9 17V7l8-2v10M9 17a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0zM17 15a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  ],
  ['#0ea5c6', 'M6 15a4 4 0 0 1 1-7 5 5 0 0 1 9 1 3.5 3.5 0 0 1 1 6z'],
  [
    MAPS,
    'M12 3a6.5 6.5 0 0 1 6.5 6.5C18.5 14.5 12 21 12 21S5.5 14.5 5.5 9.5A6.5 6.5 0 0 1 12 3zm0 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  ],
  ['#c27803', 'M6 8h12v9H6zM9 8V6h6v2'],
  ['#475569', 'M15.5 11a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0zM14.5 14.5L18 18'],
];

function OpenMaps({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task title={t('Öffnen Sie die Karten-App', 'Open the maps app')}>
      <div className="apps">
        {APPS.map(([colour, icon]) => (
          <button
            key={colour}
            type="button"
            className={colour === MAPS ? 'maps' : ''}
            style={{ background: colour }}
            aria-label={
              colour === MAPS
                ? t('Karten', 'Maps')
                : t('Andere App', 'Another app')
            }
            onClick={colour === MAPS ? onDone : wrong}
          >
            <Line d={icon} />
          </button>
        ))}
      </div>
    </Task>
  );
}

function FindShop({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task
      title={t(
        'Suchen Sie den Salon Musterschnitt',
        'Find Salon Musterschnitt',
      )}
    >
      {[
        'Salon Mustermann',
        'Muster Schnittchen',
        SALON.name,
        'Salon Musterstück',
        'Haarmuster Berlin',
      ].map((name) => (
        <button
          key={name}
          type="button"
          className="hit"
          onClick={name === SALON.name ? onDone : wrong}
        >
          {name}
        </button>
      ))}
    </Task>
  );
}

function FindReviews({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task title={t('Wo sind die Rezensionen?', 'Where are the reviews?')}>
      <div className="photo" />
      <div className="shop-name">{SALON.name}</div>
      <div className="tabs">
        <button type="button" onClick={wrong}>
          {t('Übersicht', 'Overview')}
        </button>
        <button type="button" onClick={wrong}>
          {t('Fotos', 'Photos')}
        </button>
        <button type="button" onClick={onDone}>
          {t('Rezensionen', 'Reviews')}
        </button>
        <button type="button" onClick={wrong}>
          {t('Info', 'About')}
        </button>
      </div>
    </Task>
  );
}

function WriteReview({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task title={t('Jetzt selbst schreiben', 'Now write your own')}>
      <div className="grey" />
      <div className="grey" />
      <div className="grey" />
      <button type="button" className="write" onClick={onDone}>
        {t('Rezension schreiben', 'Write a review')}
      </button>
      <div className="grey" />
    </Task>
  );
}

function TapCard({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task
      title={t(
        'Halten Sie das Handy an die Karte: antippen',
        'Hold the phone to the card: tap it',
      )}
    >
      <button
        type="button"
        className="small-card"
        aria-label={t('Karte', 'Card')}
        onClick={onDone}
      >
        <Face />
      </button>
    </Task>
  );
}

function TapGoogle({ onDone }: { onDone: () => void }) {
  return (
    <ShopPage
      name={SALON.name}
      theme={SALON.theme}
      mark={<Line d={SALON.icon} />}
      instagram={false}
      onGoogle={onDone}
    />
  );
}

function TapStars({ onDone }: { onDone: () => void }) {
  const { t } = useTexts();
  return (
    <Task title={t('Sterne antippen', 'Tap the stars')}>
      <div className="shop-name">{SALON.name}</div>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n}`} onClick={onDone}>
            <Star />
          </button>
        ))}
      </div>
    </Task>
  );
}
