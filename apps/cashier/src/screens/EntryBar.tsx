import { Fragment, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';

export interface EntryBox<Id extends string = string> {
  id: Id; label: string; ref: RefObject<HTMLInputElement>;
  width: string;                                      // clasele de lățime, pe telefon și pe calculator
  value: string; placeholder: string;                 // placeholder = ce se folosește dacă nu scrii nimic
  keys?: 'numeric';                                   // tastatura de pe ecranele tactile: doar cifre
  words?: boolean;                                    // caseta primește un text (nume), nu o cifră mare
  fits?: number;                                      // câte semne încap la mărimea întreagă (7, dacă nu e spus); peste ele scrisul se micșorează
  error: string | null;                               // ce nu e bine; se vede pe rândul de sub casete
  sends?: boolean;                                    // Enter aici termină tot (trimite sau adaugă), nu trece la altă casetă: așa scrie pe tasta de pe ecranele tactile
  skip?: boolean;                                     // Backspace sare peste ea la întoarcere (ex. cantitatea, când nu e scris niciun cod)
  after?: ReactNode;                                  // ceva pus imediat după casetă, pe același rând (ex. „Tip: La pachet”)
  onChange: (raw: string) => void;
  onEnter: () => void; onClear: () => void;
}

const sizeOf = ({ value, placeholder, fits = 7 }: EntryBox) => { const n = (value || placeholder).length; return n > fits * 1.8 ? 'entry-longer' : n > fits ? 'entry-long' : ''; };

/**
 * Rând de casete completate doar din tastatură, în ordine: la „Comandă nouă” Nr. comandă → Cod produs → Cantitate (→ Bucătar, dacă sunt mai mulți), la „Produse & stoc” Cod → Nume → Stoc.
 * Se trece mai departe doar cu Enter (nu sare singură, ca un Enter apăsat din obișnuință să nu ajungă în caseta greșită);
 * în ultima casetă Enter trimite / adaugă. Backspace pe o casetă goală se întoarce la cea dinainte, Esc o golește.
 * Sub casete e un singur rând, mereu la fel de înalt: ce nu e bine, cu roșu, sau `line` = ce înseamnă ce ai scris (`at` = caseta în care ești acum).
 */
export function EntryBar<Id extends string>({ boxes, busy, line, on, keep, side, action }: { boxes: EntryBox<Id>[]; /** se salvează acum: casetele nu mai primesc taste */ busy: boolean; line: (at: Id) => ReactNode; /** rândul e colorat: ce ai scris s-a recunoscut */ on?: boolean;
  /** lângă ce ai scris, și când e greșit (ex. „Îl am din nou”, la un produs oprit) */ keep?: ReactNode; /** în dreapta rândului (ex. bucătarii) */ side?: ReactNode; /** buton la capătul casetelor, pentru cine folosește mouse-ul */ action?: ReactNode }) {
  const [at, setAt] = useState(boxes[0].id);
  function onKey(e: KeyboardEvent<HTMLInputElement>, i: number) {
    const b = boxes[i]; if (busy) { if (e.key === 'Enter') e.preventDefault(); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !e.nativeEvent.isComposing) b.onEnter(); }   // Enter ținut apăsat nu sare peste casete
    else if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); boxes.slice(0, i).reverse().find(x => !x.skip)?.ref.current?.focus(); }
    else if (e.key === 'Escape') b.onClear();
  }
  const error = boxes.find(b => b.error)?.error;
  return <section className="entry">
    <div className="flex flex-wrap items-end gap-2 md:flex-nowrap md:gap-2.5">{boxes.map((b, i) => <Fragment key={b.id}>
      <label className={`block ${b.width}`}><span className="label truncate max-md:!text-xs">{b.label}</span>
        <input ref={b.ref} className={`input entry-box ${b.words ? 'entry-words' : sizeOf(b)} ${b.error ? 'entry-bad' : ''}`} value={b.value} placeholder={b.placeholder} inputMode={b.keys}
          enterKeyHint={b.sends ? 'send' : 'next'} autoComplete="off" autoCapitalize={b.words ? 'sentences' : 'off'} spellCheck={false} aria-label={b.label} aria-invalid={!!b.error} readOnly={busy}
          onFocus={e => { setAt(b.id); e.currentTarget.select(); }} onChange={e => b.onChange(e.target.value)} onKeyDown={e => onKey(e, i)} /></label>
      {b.after}</Fragment>)}
      {action}</div>
    <div className={`entry-line ${error ? 'entry-line-bad' : on ? 'entry-line-on' : ''}`}>
      {error ? <b className="min-w-0 leading-tight" role="alert">{error}</b> : <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 md:flex-1">{line(at)}</div>}{keep}
      {side && <div className="ml-auto flex min-w-0 flex-wrap items-center gap-1.5 md:shrink-0 md:flex-nowrap">{side}</div>}</div>
  </section>;
}
