import type { Lang } from '../domain/types';
/** Dicționar mic, pentru când serviciul de traducere nu răspunde. */
const WORDS: Record<string, { sk: string; zh: string }> = {
  'supă': { sk: 'polievka', zh: '汤' }, 'pui': { sk: 'kuracia', zh: '鸡肉' }, 'rață': { sk: 'kačica', zh: '鸭肉' }, 'spaghete': { sk: 'špagety', zh: '意大利面' },
  'salată': { sk: 'šalát', zh: '沙拉' }, 'morcov': { sk: 'mrkva', zh: '胡萝卜' }, 'țelină': { sk: 'zeler', zh: '芹菜' }, 'pătrunjel': { sk: 'petržlen', zh: '欧芹' },
  'tăiței': { sk: 'rezance', zh: '面条' }, 'ceapă': { sk: 'cibuľa', zh: '洋葱' }, 'usturoi': { sk: 'cesnak', zh: '大蒜' }, 'roșii': { sk: 'paradajky', zh: '番茄' },
  'castraveți': { sk: 'uhorky', zh: '黄瓜' }, 'verdeață': { sk: 'zelenina', zh: '蔬菜' }, 'cartofi': { sk: 'zemiaky', zh: '土豆' }, 'orez': { sk: 'ryža', zh: '米饭' },
  'porc': { sk: 'bravčové', zh: '猪肉' }, 'vită': { sk: 'hovädzie', zh: '牛肉' }, 'pește': { sk: 'ryba', zh: '鱼' }, 'brânză': { sk: 'syr', zh: '奶酪' }, 'ou': { sk: 'vajce', zh: '鸡蛋' },
};
/** null dacă nu știe toate cuvintele: un nume tradus pe jumătate încurcă mai tare decât unul netradus. */
export function suggestTranslation(roText: string, target: Exclude<Lang, 'ro'>): string | null {
  const words = roText.toLowerCase().split(/\s+/).map(w => WORDS[w]); if (words.some(w => !w)) return null;
  return words.map(w => (target === 'sk' ? w.sk : w.zh)).join(target === 'sk' ? ' ' : '');
}
