import { useEffect, useRef, useState } from 'react';

export default function ProductScroller({ children }) {
  const track = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return undefined;

    const check = () => {
      setCanLeft(element.scrollLeft > 4);
      setCanRight(element.scrollLeft < element.scrollWidth - element.clientWidth - 4);
    };
    check();
    const observer = new ResizeObserver(check);
    observer.observe(element);
    return () => observer.disconnect();
  }, [children]);

  const scroll = (direction) => {
    track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.85, behavior: 'smooth' });
  };

  return (
    <div className="relative min-w-0">
      {canLeft && (
        <button type="button" onClick={() => scroll(-1)} aria-label="Voir précédent" className="absolute -left-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white text-secondary-shade shadow-[0_8px_24px_-8px_rgba(33,55,55,0.3)] transition hover:text-primary sm:-left-5">
          <i className="fa-solid fa-chevron-left text-xs" />
        </button>
      )}
      <div ref={track} onScroll={(event) => {
        const element = event.currentTarget;
        setCanLeft(element.scrollLeft > 4);
        setCanRight(element.scrollLeft < element.scrollWidth - element.clientWidth - 4);
      }} className="flex gap-5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {canRight && (
        <button type="button" onClick={() => scroll(1)} aria-label="Voir suivant" className="absolute -right-4 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center bg-white text-secondary-shade shadow-[0_8px_24px_-8px_rgba(33,55,55,0.3)] transition hover:text-primary sm:-right-5">
          <i className="fa-solid fa-chevron-right text-xs" />
        </button>
      )}
    </div>
  );
}
