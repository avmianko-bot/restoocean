/** Cu cât e ceasul aparatului înaintea celui de pe server, în milisecunde (negativ = în urmă). */
let ahead = 0;
/** Fiecare răspuns al serverului spune și cât e ceasul la el. Câteva secunde nu contează: pot fi doar drumul până aici. */
export function heard(r: Response): Response { const at = Date.parse(r.headers.get('date') ?? ''); if (at) { const d = Date.now() - at; ahead = Math.abs(d) < 15000 ? 0 : d; } return r; }
/**
 * Ora de pe server. Minutele comenzilor se socotesc după ea: orele lor vin tot de acolo, iar pe un calculator cu ceasul greșit toate ar părea întârziate,
 * iar cele terminate s-ar închide singure prea devreme.
 */
export const serverNow = () => Date.now() - ahead;
