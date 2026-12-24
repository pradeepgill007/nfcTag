import { useEffect, useRef, useState } from 'react';
import type { PointerEvent, RefObject } from 'react';

// The number behind every WhatsApp button: country code first, digits only.
const WHATSAPP_NUMBER = '4915510255482';

export function whatsappUrl(text: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let audio: AudioContext | undefined;

export function beep(
  frequency: number,
  seconds: number,
  type: OscillatorType = 'sine',
  volume = 0.05,
  delay = 0,
) {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + delay;
    tone.type = type;
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    tone.connect(gain).connect(audio.destination);
    tone.start(start);
    tone.stop(start + seconds);
  } catch {
    // No sound in this browser. The page works without it.
  }
}

// Turns true once this share of the element (0 to 1) has been on the screen.
export function useSeen(target: RefObject<Element | null>, share: number) {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !target.current) return;
    const observer = new IntersectionObserver(
      (entries) => setSeen(entries.some((e) => e.intersectionRatio >= share)),
      { threshold: share },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, [target, share, seen]);
  return seen;
}

type Offset = { x: number; y: number };

// Lets the pointer carry an element around. The offset is null while nobody
// holds it. Buttons and text fields inside the element work as usual.
export function useDrag(onDrop: (offset: Offset, tapped: boolean) => void) {
  const [offset, setOffset] = useState<Offset | null>(null);
  const start = useRef({ x: 0, y: 0 });

  const handlers = {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.button || (e.target as Element).closest('button, textarea')) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { x: e.clientX, y: e.clientY };
      setOffset({ x: 0, y: 0 });
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (!offset) return;
      setOffset({
        x: e.clientX - start.current.x,
        y: e.clientY - start.current.y,
      });
    },
    onPointerUp() {
      if (!offset) return;
      setOffset(null);
      onDrop(offset, Math.hypot(offset.x, offset.y) < 6);
    },
    // The browser took the touch over to scroll the page, so nothing was dropped.
    onPointerCancel() {
      setOffset(null);
    },
  };

  return [offset, handlers] as const;
}
