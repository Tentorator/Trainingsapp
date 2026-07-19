import { useState } from 'react';
import type { ReferenceSource } from '../data/referenceData';

/** Ausklappbare Quellenangabe für Referenzwerte */
export default function SourceInfo({ source }: { source: ReferenceSource }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 rounded-lg bg-card-2/60 p-2 text-xs text-slate-400">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between">
        <span>Quelle: {source.name}</span>
        <span>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <dl className="mt-2 space-y-1">
          <div><dt className="inline font-medium">Veröffentlicht: </dt><dd className="inline">{source.published}</dd></div>
          <div><dt className="inline font-medium">Zielgruppe: </dt><dd className="inline">{source.targetGroup}</dd></div>
          <div><dt className="inline font-medium">Stichprobe: </dt><dd className="inline">{source.sampleSize}</dd></div>
          <div><dt className="inline font-medium">Methode: </dt><dd className="inline">{source.method}</dd></div>
          {source.note && (
            <div className="text-amber-400/90"><dt className="inline font-medium">Hinweis: </dt><dd className="inline">{source.note}</dd></div>
          )}
          {source.url && (
            <div>
              <a href={source.url} target="_blank" rel="noreferrer" className="text-accent underline">
                {source.url}
              </a>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}
