import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Star } from 'lucide-react';
import { shownPostcards, showingSamples, type Postcard } from '../lib/feedback';
import { Postage } from './Postage';
import './feedback.css';

/** Fewer cards than this do not fill a wide screen, so the strip stands still. */
const LOOP_FROM = 5;

const desktopMotion = '(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)';

function Letter({ item }: { item: Postcard }) {
  return (
    <figure className="letter">
      <div className="letter-photo">
        <img src={item.photo} alt={item.dish} loading="lazy" decoding="async" />
      </div>
      <figcaption>
        <Postage stamp={item.stamp} />
        <div className="letter-stars" role="img" aria-label={item.rating + " trên 5 sao"}>
          {[1, 2, 3, 4, 5].map(i => <Star key={i} size={15} fill={i <= item.rating ? 'currentColor' : 'none'} strokeWidth={1} aria-hidden="true" />)}
        </div>
        <blockquote>“{item.message}”</blockquote>
        <p><strong>{item.name}</strong> · {item.city}</p>
      </figcaption>
    </figure>
  );
}

export function Feedback() {
  const rail = useRef<HTMLDivElement>(null);
  const groupWidth = useRef(0);
  const [loop, setLoop] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(desktopMotion);
    function refresh() {
      setLoop(query.matches && shownPostcards.length >= LOOP_FROM);
      setHovered(false);
    }
    refresh();
    query.addEventListener('change', refresh);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(rail.current!);
    return () => {
      query.removeEventListener('change', refresh);
      observer.disconnect();
    };
  }, []);

  // The duplicate group is visual only. The two copies share an identical stride.
  useLayoutEffect(() => {
    const el = rail.current!;
    const group = el.firstElementChild as HTMLElement;
    function position() {
      const width = group.getBoundingClientRect().width;
      groupWidth.current = width;
      el.scrollLeft = loop ? width + (width / shownPostcards.length - el.clientWidth) / 2 : 0;
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    return () => observer.disconnect();
  }, [loop]);

  useEffect(() => {
    if (!loop || !visible || paused || hovered) return;
    const el = rail.current!;
    let previous = performance.now();
    let remainder = 0;
    let frame: number;
    function move(now: number) {
      remainder += Math.min(now - previous, 80) * 0.026;
      previous = now;
      const pixels = Math.floor(remainder);
      if (pixels > 0) {
        const next = el.scrollLeft - pixels;
        el.scrollLeft = next < 0 ? next + groupWidth.current : next;
        remainder -= pixels;
      }
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [loop, visible, paused, hovered]);

  function step(direction: number) {
    const el = rail.current!;
    if (loop) setPaused(true);
    const group = el.firstElementChild!;
    // On phones the outer padding centers the first and last card.
    const stride = parseFloat(getComputedStyle(group.firstElementChild!).width) + parseFloat(getComputedStyle(group).columnGap);
    const inset = loop ? (el.clientWidth - stride) / 2 : 0;
    const index = Math.round((el.scrollLeft + inset) / stride) + direction;
    let left = index * stride - inset;
    const max = el.scrollWidth - el.clientWidth;
    if (loop && (left < 0 || left > max)) {
      const shift = (left < 0 ? 1 : -1) * stride * shownPostcards.length;
      el.scrollLeft += shift;
      left += shift;
    } else if (!loop) {
      if (direction < 0 && el.scrollLeft >= max - 1) left = (Math.ceil((max - 6) / stride) - 1) * stride;
      if (direction < 0 && el.scrollLeft <= 1) left = max;
      if (direction > 0 && el.scrollLeft >= max - 1) left = 0;
    }
    el.scrollTo({ left, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  return (
    <section id="phan-hoi" className="letters" data-still={paused || hovered || !visible} aria-labelledby="letters-title" aria-roledescription="Băng chuyền"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          step(event.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <div className="letters-title">
        <p>{showingSamples ? 'Phản hồi minh họa' : 'Khách nói gì'}</p>
        <h2 id="letters-title">Thư gửi <em>nhà Nở</em></h2>
        <svg viewBox="0 0 180 90" aria-hidden="true" className="flight">
          <path d="M2 81C71 72 68 9 42 30S77 91 129 34" stroke="currentColor" strokeWidth="1.6" fill="none" strokeDasharray="5 5" />
          <g fill="currentColor"><path d="M122 20L175 3L155 48L145 31L168 9L140 28Z"/><path d="M141 31L149 39L141 44Z"/></g>
        </svg>
      </div>
      <div className="letters-controls" role="group" aria-label="Điều khiển phản hồi">
        <button type="button" aria-label="Phản hồi trước" onClick={() => step(-1)}><ArrowLeft /></button>
        {loop && <button type="button" className="letters-toggle" aria-label={paused ? 'Tiếp tục cuộn' : 'Tạm dừng cuộn'}
          onClick={() => setPaused(value => !value)}>
          {paused ? <Play fill="currentColor"/> : <Pause fill="currentColor"/>}
        </button>}
        <button type="button" aria-label="Phản hồi tiếp theo" onClick={() => step(1)}><ArrowRight /></button>
      </div>
      <div ref={rail} className={'letters-rail' + (loop ? ' looping' : '')} tabIndex={0}
        role="group" aria-label="Bưu thiếp phản hồi" onFocus={() => { if (loop) setPaused(true); }}
        onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onWheel={event => { if (loop && event.deltaX) setPaused(true); }}>
        {(loop ? [0, 1] : [0]).map(copy => (
          <div className="letters-set" key={copy} aria-hidden={copy === 1}>
            {shownPostcards.map(item => <Letter key={item.name + item.message} item={item} />)}
          </div>
        ))}
      </div>
    </section>
  );
}
