import { useState, type ReactNode } from 'react';
import { GlobeIcon, GoogleLogo, InstagramLogo } from '../t/[code]/link-button';
import { beep } from './helpers';
import { Face, Line, Star } from './icons';
import { useTexts } from './lang';
import type { Shop } from './shops';

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="phone">
      <div className="screen">{children}</div>
    </div>
  );
}

export function CardPrint() {
  const { t } = useTexts();
  return (
    <>
      <Face />
      <span>{t('Handy hier hinhalten', 'Hold your phone here')}</span>
      <Waves />
    </>
  );
}

export function Waves() {
  return (
    <Line d="M7 9.5a5 5 0 0 1 0 5M11 7a9.5 9.5 0 0 1 0 10M15 4.5a14 14 0 0 1 0 15" />
  );
}

// The tag page in small, in the same colours as the real one (globals.css).
export function ShopPage({
  name,
  theme,
  mark,
  instagram = true,
  website = false,
  onGoogle,
}: {
  name: string;
  theme: string;
  mark: ReactNode;
  instagram?: boolean;
  website?: boolean;
  onGoogle?: () => void;
}) {
  const { t } = useTexts();
  return (
    <div className="view" data-theme-preview={theme}>
      <div className="mark">{mark}</div>
      <div className="shop-name">{name}</div>
      <button
        type="button"
        className={`link google ${onGoogle ? 'nudge' : ''}`}
        onClick={onGoogle}
      >
        <GoogleLogo />
        {t('Google-Bewertung', 'Google review')}
      </button>
      {instagram && (
        <div className="link instagram">
          <InstagramLogo />
          Instagram
        </div>
      )}
      {website && (
        <div className="link">
          <GlobeIcon />
          Website
        </div>
      )}
    </div>
  );
}

export function ReviewForm({
  name,
  stars,
  text,
  onStars,
  onText,
  onPost,
  autoFocus,
}: {
  name: string;
  stars: number;
  text: string;
  onStars: (stars: number) => void;
  onText: (text: string) => void;
  onPost: () => void;
  autoFocus?: boolean;
}) {
  const { t } = useTexts();
  return (
    <div className="view form">
      <div className="shop-name">{name}</div>
      <div className="stars" role="group" aria-label={t('Sterne', 'Stars')}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className={n <= stars ? 'on' : ''}
            aria-label={`${n}`}
            onClick={() => onStars(n)}
          >
            <Star />
          </button>
        ))}
      </div>
      <textarea
        aria-label={t('Ihre Erfahrung', 'Your experience')}
        placeholder={t('Ihre Erfahrung …', 'Your experience …')}
        value={text}
        onChange={(e) => onText(e.target.value)}
        autoFocus={autoFocus}
      />
      <button
        type="button"
        className="post"
        disabled={!stars}
        onClick={() => {
          beep(660, 0.1);
          beep(990, 0.16, 'sine', 0.05, 0.1);
          onPost();
        }}
      >
        {t('Posten', 'Post')}
      </button>
    </div>
  );
}

export function Thanks({ onAgain }: { onAgain: () => void }) {
  const { t } = useTexts();
  return (
    <div className="view thanks">
      <Face />
      <b>{t('Danke für Ihre Bewertung!', 'Thanks for your review!')}</b>
      <button type="button" className="again" onClick={onAgain}>
        {t('Noch mal', 'Again')}
      </button>
    </div>
  );
}

export type Screen = 'lock' | 'page' | 'form' | 'thanks';

// The customer's way: locked phone, shop page, review form, thanks.
export function ReviewDemo({
  shop,
  screen,
  onScreen,
  hint,
  instagram,
}: {
  shop: Shop;
  screen: Screen;
  onScreen: (screen: Screen) => void;
  hint?: string;
  instagram?: boolean;
}) {
  if (screen === 'lock') {
    return (
      <div className="view lock">
        <b>12:04</b>
        <span>{hint}</span>
      </div>
    );
  }
  if (screen === 'page') {
    return (
      <ShopPage
        name={shop.name}
        theme={shop.theme}
        mark={<Line d={shop.icon} />}
        instagram={instagram}
        onGoogle={() => onScreen('form')}
      />
    );
  }
  if (screen === 'form') {
    return <EmptyForm name={shop.name} onPost={() => onScreen('thanks')} />;
  }
  return <Thanks onAgain={() => onScreen('lock')} />;
}

function EmptyForm({ name, onPost }: { name: string; onPost: () => void }) {
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  return (
    <ReviewForm
      name={name}
      stars={stars}
      text={text}
      onStars={setStars}
      onText={setText}
      onPost={onPost}
    />
  );
}
