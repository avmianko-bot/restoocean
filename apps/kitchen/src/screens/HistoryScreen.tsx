import { SalesScreen, type useCatalog } from '@ro/core';
type Cat = ReturnType<typeof useCatalog>;
/** Istoric individual: doar ce a gătit bucătarul acesta. */
export function HistoryScreen({ stationId, c }: { stationId: string; c: Cat }) { return <SalesScreen c={c} only={r => r.station_id === stationId} />; }
