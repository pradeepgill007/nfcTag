import { useEffect, useRef, useState } from 'react';
import { reducedMotion, useSeen } from './helpers';
import { Star } from './icons';
import { useTexts } from './lang';
import { Phone, ReviewForm, Thanks } from './phone';
import { CAFE } from './shops';

const BEFORE = { count: 48, average: 4.4 };

// What is typed on the left phone shows up in the Google profile on the right.
export function TwoPhones() {
  const { t, num } = useTexts();
  const pair = useRef<HTMLDivElement>(null);
  const seen = useSeen(pair, 0.4);
  const [stars, setStars] = useState(5);
  const [posted, setPosted] = useState(false);
  // An example types itself until the visitor touches the left phone. From then
  // on the text is theirs.
  const [typed, setTyped] = useState(0);
  const [own, setOwn] = useState<string | null>(null);

  const example = t(
    'Der Käsekuchen war richtig cremig. Wir kommen wieder!',
    'The cheesecake was so creamy. We’ll be back!',
  );
  const text = own ?? example.slice(0, typed);
  const typing = seen && own === null && typed < example.length;

  useEffect(() => {
    if (!typing) return;
    const timer = setInterval(
      () => setTyped((n) => (reducedMotion() ? Infinity : n + 1)),
      55,
    );
    return () => clearInterval(timer);
  }, [typing]);

  const takeOver = () => setOwn(text);

  const count = BEFORE.count + (posted ? 1 : 0);
  const average =
    (BEFORE.count * BEFORE.average + (posted ? stars : 0)) / count;

  return (
    <section className="two-phones">
      <div className="wrap">
        <div className="text">
          <h2>
            {t(
              <>
                Ihr Kunde schreibt hier.
                <br />
                Alle lesen es dort.
              </>,
              <>
                Your customer types here.
                <br />
                Everyone reads it there.
              </>,
            )}
          </h2>
          <p className="lead">
            {t(
              'Wer Sie bei Google sucht, sieht Ihre Sterne und liest, was Ihre Kunden schreiben. Tippen Sie links etwas ein und posten Sie es.',
              'People who look you up on Google see your stars and read what your customers write. Type something on the left and post it.',
            )}
          </p>
          <p className="note">
            {t(
              'Beispiel mit einem erfundenen Café.',
              'Example with a made-up café.',
            )}
          </p>
        </div>
        <div ref={pair} className="pair">
          <figure onPointerDown={takeOver} onFocus={takeOver}>
            <figcaption>{t('Ihr Kunde', 'Your customer')}</figcaption>
            <Phone>
              {posted ? (
                <Thanks
                  onAgain={() => {
                    setPosted(false);
                    setOwn('');
                    setStars(5);
                  }}
                />
              ) : (
                <ReviewForm
                  name={CAFE.name}
                  stars={stars}
                  text={text}
                  onStars={setStars}
                  onText={setOwn}
                  onPost={() => setPosted(true)}
                  // Empty means "Noch mal" was tapped: back into the field.
                  autoFocus={own === ''}
                />
              )}
            </Phone>
          </figure>
          <figure>
            <figcaption>
              {t('Ihr Google-Profil', 'Your Google profile')}
            </figcaption>
            <Phone>
              <div className="view profile">
                <div className="shop-name">{CAFE.name}</div>
                <div className="rating">
                  <b>{num(average)}</b>
                  <div>
                    <Rating stars={average} />
                    <small>
                      {count} {t('Bewertungen', 'reviews')}
                    </small>
                  </div>
                </div>
                <ul>
                  <li className={`new ${posted ? '' : 'draft'}`}>
                    <Rating stars={stars} />
                    <p>
                      {text ||
                        t(
                          'Ihr Kunde schreibt gerade …',
                          'Your customer is typing …',
                        )}
                    </p>
                    <small>
                      {posted
                        ? t('Gerade gepostet', 'Posted just now')
                        : t('Noch nicht gepostet', 'Not posted yet')}
                    </small>
                  </li>
                  <li>
                    <Rating stars={4} />
                    <p>
                      {t(
                        'Ruhig, gemütlich und fair im Preis.',
                        'Quiet, cosy and fairly priced.',
                      )}
                    </p>
                  </li>
                  <li>
                    <Rating stars={5} />
                    <p>
                      {t(
                        'Das Frühstück kam schnell, und das Brot war noch warm.',
                        'Breakfast came quickly and the bread was still warm.',
                      )}
                    </p>
                  </li>
                </ul>
              </div>
            </Phone>
          </figure>
          <svg
            className="curve"
            viewBox="0 0 120 50"
            fill="none"
            stroke="currentColor"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 30C34 4 78 4 106 30M106 30l-4-19M106 30L87 28" />
          </svg>
        </div>
      </div>
    </section>
  );
}

function Rating({ stars }: { stars: number }) {
  return (
    <div className="rating-stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= Math.round(stars) ? '' : 'off'}>
          <Star />
        </span>
      ))}
    </div>
  );
}
