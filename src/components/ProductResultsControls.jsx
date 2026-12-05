import { useEffect, useRef, useState } from 'react';

const money = (value) => new Intl.NumberFormat('fr-FR').format(Number(value || 0));

export function PriceRangeSlider({ min, max, selectedMin, selectedMax, onApply }) {
  const [values, setValues] = useState({
    min: selectedMin === null ? min : Math.max(min, Math.min(max, Number(selectedMin))),
    max: selectedMax === null ? max : Math.max(min, Math.min(max, Number(selectedMax))),
  });
  const [dragging, setDragging] = useState(null);
  const track = useRef(null);
  const valuesRef = useRef(values);

  useEffect(() => {
    const nextValues = {
      min: selectedMin === null ? min : Math.max(min, Math.min(max, Number(selectedMin))),
      max: selectedMax === null ? max : Math.max(min, Math.min(max, Number(selectedMax))),
    };
    valuesRef.current = nextValues;
    setValues(nextValues);
  }, [min, max, selectedMin, selectedMax]);

  useEffect(() => {
    if (!dragging) return undefined;
    const move = (event) => {
      const rect = track.current?.getBoundingClientRect();
      if (!rect) return;
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      const value = Math.round(min + ratio * (max - min));
      const next = dragging === 'min'
        ? { ...valuesRef.current, min: Math.min(value, valuesRef.current.max) }
        : { ...valuesRef.current, max: Math.max(value, valuesRef.current.min) };
      valuesRef.current = next;
      setValues(next);
    };
    const end = () => {
      setDragging(null);
      onApply(valuesRef.current.min, valuesRef.current.max);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end, { once: true });
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
    };
  }, [dragging, max, min, onApply]);

  const percent = (value) => ((value - min) / (max - min)) * 100;
  const start = (handle) => (event) => {
    event.preventDefault();
    setDragging(handle);
  };

  return (
    <div className="select-none">
      <div className="flex items-center justify-between text-xs font-medium text-secondary-shade">
        <span>{money(values.min)} FCFA</span><span>{money(values.max)} FCFA</span>
      </div>
      <div ref={track} className="relative mt-4 h-1.5 rounded-full bg-grey-tint">
        <div className="absolute h-1.5 rounded-full bg-primary" style={{ left: `${percent(values.min)}%`, right: `${100 - percent(values.max)}%` }} />
        <button type="button" onPointerDown={start('min')} style={{ left: `${percent(values.min)}%` }} className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-primary bg-white shadow active:cursor-grabbing" aria-label="Prix minimum" />
        <button type="button" onPointerDown={start('max')} style={{ left: `${percent(values.max)}%` }} className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-primary bg-white shadow active:cursor-grabbing" aria-label="Prix maximum" />
      </div>
    </div>
  );
}

export function Pagination({ currentPage, lastPage, onPage }) {
  const visiblePages = [...new Set([1, lastPage, currentPage - 1, currentPage, currentPage + 1]
    .filter((page) => page >= 1 && page <= lastPage))].sort((a, b) => a - b);

  return (
    <nav aria-label="Pagination" className="mt-16 flex flex-wrap items-center justify-center gap-2 text-sm">
      <button type="button" disabled={currentPage <= 1} onClick={() => onPage(currentPage - 1)} className="border border-secondary-shade/10 px-3 py-2 text-secondary-shade transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40">Précédent</button>
      {visiblePages.map((page, index) => (
        <span key={page} className="contents">
          {index > 0 && page - visiblePages[index - 1] > 1 && <span className="px-1 text-grey">…</span>}
          <button type="button" onClick={() => onPage(page)} aria-current={page === currentPage ? 'page' : undefined} className={`min-w-9 border px-3 py-2 transition ${page === currentPage ? 'border-primary bg-primary text-white' : 'border-secondary-shade/10 text-secondary-shade hover:border-primary hover:text-primary'}`}>{page}</button>
        </span>
      ))}
      <button type="button" disabled={currentPage >= lastPage} onClick={() => onPage(currentPage + 1)} className="border border-secondary-shade/10 px-3 py-2 text-secondary-shade transition hover:border-primary hover:text-primary disabled:pointer-events-none disabled:opacity-40">Suivant</button>
    </nav>
  );
}
