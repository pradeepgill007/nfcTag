import { useRef, useState, type CSSProperties } from 'react';
import { beep, reducedMotion } from './helpers';
import { Face, Line } from './icons';
import { useTexts } from './lang';
import { Phone, ReviewDemo, Waves, type Screen } from './phone';
import { SHOPS, type Shop } from './shops';

// Six shops. The tapped one opens up and the phone moves over to it.
export function Street({ onPick }: { onPick: (shop: Shop) => void }) {
  const { lang, t } = useTexts();
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [screen, setScreen] = useState<Screen>('page');

  function pick(i: number) {
    beep(520 + 60 * i, 0.09, 'triangle', 0.06);
    setCurrent(i);
    setScreen('page');
    onPick(SHOPS[i]);
    // Small screens scroll the street, so centre the shop. Widths as in
    // home.css: 10px margin, 150px for each closed shop, 306px for the open one.
    strip.current!.scrollTo({
      left: 10 + 150 * i + 306 / 2 - strip.current!.clientWidth / 2,
      behavior: reducedMotion() ? 'instant' : 'smooth',
    });
  }

  return (
    <section className="street">
      <div className="wrap">
        <h2>{t('Welcher Laden ist Ihrer?', 'Which shop is yours?')}</h2>
        <p className="lead">
          {t(
            'Die Karte steht da, wo Ihre Kunden kurz Zeit haben. Tippen Sie auf Ihren Laden.',
            'The card stands where your customers have a moment. Tap your shop.',
          )}
        </p>
      </div>
      <div className="scene">
        <div ref={strip} className="strip">
          {SHOPS.map((shop, i) => (
            <button
              key={shop.name}
              type="button"
              className="house"
              aria-label={shop[lang]}
              aria-pressed={i === current}
              onClick={() => pick(i)}
              style={
                {
                  '--wall': shop.wall,
                  '--sign': shop.sign,
                  '--glass': shop.glass,
                } as CSSProperties
              }
            >
              <span className="wall">
                <span className="upstairs">
                  <i />
                  <i />
                </span>
                <span className="sign">
                  <Line d={shop.icon} />
                  {shop[lang]}
                </span>
                <span className="front">
                  <span className="window">
                    <span className="card">
                      <Face />
                      <Waves />
                    </span>
                  </span>
                  <span className="door" />
                </span>
              </span>
              <span className="awning" />
            </button>
          ))}
          <div
            className="visitor"
            style={{ '--shop': current } as CSSProperties}
          >
            <Phone>
              <ReviewDemo
                key={current}
                shop={SHOPS[current]}
                screen={screen}
                onScreen={(next) => setScreen(next === 'lock' ? 'page' : next)}
              />
            </Phone>
          </div>
        </div>
      </div>
    </section>
  );
}
