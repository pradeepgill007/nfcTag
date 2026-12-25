import { useLayoutEffect, useRef, useState } from 'react';
import { WhatsAppLogo } from '../t/[code]/link-button';
import { COLOURS, type Design } from './builder';
import { beep, reducedMotion, useDrag, useSeen, whatsappUrl } from './helpers';
import { Face } from './icons';
import { useTexts } from './lang';

const SETUP = 49;

// The torn edge at the bottom of the receipt.
const TORN = `polygon(0 0, 100% 0, ${Array.from({ length: 49 }, (_, i) => {
  const x = 100 - (i / 48) * 100;
  return `${x.toFixed(2)}% ${i % 2 ? '100%' : 'calc(100% - 11px)'}`;
}).join(', ')})`;

function print(paper: HTMLElement) {
  if (reducedMotion()) return;
  paper.animate(
    { transform: ['translateY(-104%)', 'none'] },
    { duration: 1500, easing: 'steps(22)' },
  );
}

// Two packages. The chosen one prints as a receipt, and tearing it off orders.
export function Prices({ design }: { design: Design }) {
  const { t, num, eur } = useTexts();
  const [plan, setPlan] = useState(25);
  const printer = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const tearLink = useRef<HTMLAnchorElement>(null);
  const seen = useSeen(printer, 0.25);

  useLayoutEffect(() => {
    if (seen) print(paper.current!);
  }, [seen]);

  const [offset, dragHandlers] = useDrag(({ y }) => {
    if (y > 90) tearLink.current!.click();
  });

  function choose(price: number) {
    setPlan(price);
    print(paper.current!);
    for (let i = 0; i < 16; i++) {
      beep(140 + (i % 3) * 40, 0.03, 'square', 0.012, i * 0.085);
    }
  }

  // Runs next to the link that opens WhatsApp. A new receipt follows.
  function tearOff() {
    beep(900, 0.12, 'sawtooth', 0.02);
    if (reducedMotion()) return;
    const sheet = paper.current!;
    const fall = sheet.animate(
      { transform: 'translate(30px, 560px) rotate(14deg)', opacity: 0 },
      { duration: 700, easing: 'cubic-bezier(.5, 0, .8, .6)' },
    );
    fall.onfinish = () => print(sheet);
  }

  const ownPage = plan === 25;
  const name = design.name.trim();
  const colour = COLOURS.find((c) => c.theme === design.theme)!;
  const buttons = [
    t('Google-Bewertung', 'Google review'),
    design.instagram && 'Instagram',
    design.website && 'Website',
  ]
    .filter(Boolean)
    .join(', ');

  let order = t(
    `Hallo Tapcheers, ich möchte bestellen: ${ownPage ? 'Eigene Seite mit Social Media' : 'Nur Google-Link'}, ${plan} € im Monat plus ${SETUP} € Einrichtung.`,
    `Hello Tapcheers, I’d like to order: ${ownPage ? 'own page with social media' : 'Google link only'}, €${plan} a month plus €${SETUP} setup.`,
  );
  if (ownPage && design.own) {
    order += t(
      `\n\nLaden: ${name || 'mein Laden'}\nFarbe: ${colour.de}\nKnöpfe: ${buttons}`,
      `\n\nShop: ${name || 'my shop'}\nColour: ${colour.en}\nButtons: ${buttons}`,
    );
  }
  const orderUrl = whatsappUrl(order);

  return (
    <section id="preise" className="prices">
      <div className="wrap">
        <div className="text">
          <h2>
            {t(
              'Was kostet das? Hier ist Ihr Bon.',
              'What does it cost? Here’s your receipt.',
            )}
          </h2>
          <p className="lead">
            {t(
              'Zwei Pakete, eine Einrichtung. Wählen Sie eins, und Ihr Bon wird neu gedruckt.',
              'Two packages, one setup fee. Choose one and the receipt prints again.',
            )}
          </p>
          <div
            className="plans"
            role="group"
            aria-label={t('Paket wählen', 'Choose a package')}
          >
            {[15, 25].map((price) => (
              <button
                key={price}
                type="button"
                aria-pressed={price === plan}
                onClick={() => choose(price)}
              >
                <b>
                  {eur(price, 0)} <small>{t('im Monat', 'a month')}</small>
                </b>
                <span>
                  {price === 25
                    ? t(
                        'Eigene Seite mit Logo, Google und Social Media',
                        'Your own page with logo, Google and social media',
                      )
                    : t(
                        'Nur Google-Link: Die Karte öffnet direkt Ihre Bewertungsseite',
                        'Google link only: the card opens your review page directly',
                      )}
                </span>
              </button>
            ))}
          </div>
          <a
            className="order"
            href={orderUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppLogo />
            {t('Per WhatsApp bestellen', 'Order on WhatsApp')}
          </a>
        </div>
        <div ref={printer} className="printer">
          <div className="slot" />
          <div
            ref={paper}
            className={`paper ${seen ? '' : 'waiting'} ${offset ? 'held' : ''}`}
            style={{
              clipPath: TORN,
              transform: offset
                ? `translate(${offset.x / 4}px, ${Math.max(0, offset.y)}px) rotate(${offset.x / 60 + Math.max(0, offset.y) / 40}deg)`
                : undefined,
            }}
            {...dragHandlers}
          >
            <Face />
            <h3>TAPCHEERS</h3>
            <p className="small">
              {design.own && name
                ? `${t('für', 'for')} ${name}`
                : t(
                    'Karten für Google-Bewertungen',
                    'Cards for Google reviews',
                  )}
            </p>
            <hr />
            <div className="line">
              <span>{t('Einrichtung, einmalig', 'Setup, one-off')}</span>
              <span>{num(SETUP, 2)}</span>
            </div>
            <div className="line">
              <span>
                {ownPage
                  ? t('Eigene Seite, 1 Monat', 'Own page, 1 month')
                  : t('Google-Link, 1 Monat', 'Google link, 1 month')}
              </span>
              <span>{num(plan, 2)}</span>
            </div>
            <ul>
              {ownPage ? (
                <>
                  <li>{t('Ihr Logo und Ihr Name', 'Your logo and name')}</li>
                  <li>{t('Google-Bewertung', 'Google review')}</li>
                  <li>{t('Instagram und mehr', 'Instagram and more')}</li>
                </>
              ) : (
                <li>{t('öffnet direkt Google', 'opens Google directly')}</li>
              )}
              <li>{t('keine App für Kunden', 'no app for customers')}</li>
            </ul>
            <hr />
            <div className="line total">
              <span>{t('ERSTER MONAT', 'FIRST MONTH')}</span>
              <span>{eur(SETUP + plan)}</span>
            </div>
            <div className="line">
              <span>{t('danach im Monat', 'then per month')}</span>
              <span>{eur(plan)}</span>
            </div>
            <div className="barcode" />
            <p className="small">
              {t('Vielen Dank für Ihren Besuch!', 'Thank you for your visit!')}
            </p>
          </div>
          <a
            ref={tearLink}
            className="tear"
            href={orderUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={tearOff}
          >
            {t('Abreißen und abschicken', 'Tear off and send')}
          </a>
        </div>
      </div>
    </section>
  );
}
