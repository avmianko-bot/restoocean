import { ChevronRight } from 'lucide-react';
import { Fragment, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Card } from '@ro/core';

export interface EntryBox<Id extends string = string> {
  id: Id; label: string; ref: RefObject<HTMLInputElement>;
  width: string;                                      // clasele de lățime, pe telefon și pe calculator
  value: string; placeholder: string;                 // placeholder = ce se folosește dacă nu scrii nimic
  keys?: 'numeric';                                   // tastatura de pe ecranele tactile: doar cifre
  words?: boolean;                                    // caseta primește un text (nume), nu o cifră mare
  help: ReactNode; error: string | null;              // rândul de sub casetă: ce înseamnă ce ai scris sau ce nu e bine
  keepHelp?: boolean;                                 // ajutorul rămâne și lângă o greșeală (ex. butoanele cu bucătari)
  skip?: boolean;                                     // Backspace sare peste ea la întoarcere (ex. cantitatea, când nu e scris niciun cod)
  onChange: (raw: string) => void;
  onEnter: () => void; onClear: () => void;
}

/**
 * Rând de casete completate doar din tastatură, în ordine: la „Comandă nouă” Nr. comandă → Cod comandă → Cantitate → Bucătar, la „Produse & stoc” Cod → Nume → Stoc.
 * Se trece mai departe doar cu Enter (nu sare singură, ca un Enter apăsat din obișnuință să nu ajungă în caseta greșită);
 * în ultima casetă Enter trimite / adaugă. Backspace pe o casetă goală se întoarce la cea dinainte, Esc o golește.
 */
export function EntryBar<Id extends string>({ boxes, busy, phoneHelp, action }: { boxes: EntryBox<Id>[]; /** se salvează acum: casetele nu mai primesc taste */ busy: boolean; phoneHelp: ReactNode; /** buton la capătul rândului, pentru cine folosește mouse-ul */ action?: ReactNode }) {
  function onKey(e: KeyboardEvent<HTMLInputElement>, i: number) {
    const b = boxes[i]; if (busy) { if (e.key === 'Enter') e.preventDefault(); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat && !e.nativeEvent.isComposing) b.onEnter(); }   // Enter ținut apăsat nu sare peste casete
    else if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); boxes.slice(0, i).reverse().find(x => !x.skip)?.ref.current?.focus(); }
    else if (e.key === 'Escape') b.onClear();
  }
  return <Card className="shrink-0 space-y-2 p-3 md:p-4">
    <div className="flex items-start gap-1.5 md:gap-3">{boxes.map((b, i) => <Fragment key={b.id}>
      {i > 0 && <ChevronRight size={22} strokeWidth={2} className="shrink-0 text-ocean-ink2 max-xl:hidden md:mt-11" aria-hidden />}
      <div className={b.width}>
        <label className="block"><span className="label truncate max-md:!text-xs">{b.label}</span>
          <input ref={b.ref} className={`input entry-box ${b.words ? 'entry-words' : b.value.length > 13 ? 'entry-longer' : b.value.length > 7 ? 'entry-long' : ''} ${b.error ? 'entry-bad' : ''}`} value={b.value} placeholder={b.placeholder} inputMode={b.keys}
            enterKeyHint={i === boxes.length - 1 ? 'send' : 'next'} autoComplete="off" autoCapitalize={b.words ? 'sentences' : 'off'} spellCheck={false} aria-label={b.label} aria-invalid={!!b.error} readOnly={busy}
            onFocus={e => e.currentTarget.select()} onChange={e => b.onChange(e.target.value)} onKeyDown={e => onKey(e, i)} /></label>
        <div className="mt-1.5 min-h-[1.5rem] space-y-1.5 text-sm max-md:hidden">{b.error && <div className="font-semibold text-bad" role="alert">{b.error}</div>}{(!b.error || b.keepHelp) && b.help}</div>
      </div></Fragment>)}
      {action && <div className="shrink-0 max-md:hidden md:mt-6">{action}</div>}</div>
    <div className="space-y-2 md:hidden">{phoneHelp}{action}</div>
  </Card>;
}
