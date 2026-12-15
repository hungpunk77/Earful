export interface ThematicCategoryDef {
  id: string;
  name: string;
  subtitle: string;
  keywords: string[];
}

export const THEMATIC_CATEGORIES: ThematicCategoryDef[] = [
  {
    id: 'tech',
    name: 'Technológia & Tudomány',
    subtitle: 'Szoftver, mesterséges intelligencia, tudomány és innováció',
    keywords: [
      'tech', 'technology', 'software', 'ai', 'science', 'tudomány', 'informatika',
      'fejleszt', 'startup', 'physics', 'engineering', 'space', 'cyber', 'digital',
      'computing', 'coding', 'program', 'robot', 'hardver', 'mobil', 'android',
    ],
  },
  {
    id: 'news',
    name: 'Hírek & Közélet',
    subtitle: 'Napi hírháttér, politika, gazdasági és társadalmi elemzések',
    keywords: [
      'news', 'hír', 'közélet', 'politic', 'daily', 'world', 'társadalom',
      'society', 'documentary', 'journal', 'aktuál', 'világ', 'riport', 'elemzés',
    ],
  },
  {
    id: 'business',
    name: 'Üzlet & Pénzügy',
    subtitle: 'Vállalkozás, befektetés, karrier és piacok',
    keywords: [
      'business', 'üzlet', 'finance', 'pénzügy', 'marketing', 'invest', 'befektet',
      'vállalkoz', 'entrepreneur', 'econom', 'gazdaság', 'career', 'management', 'sales',
    ],
  },
  {
    id: 'culture',
    name: 'Kultúra & Történelem',
    subtitle: 'Művészet, film, könyvek, zene és történelem',
    keywords: [
      'culture', 'kultúr', 'history', 'történel', 'film', 'mozi', 'music', 'zene',
      'art', 'művészet', 'book', 'könyv', 'literature', 'philosophy', 'filozóf',
      'design', 'comedy', 'humor', 'színház', 'irodalom',
    ],
  },
  {
    id: 'health',
    name: 'Egészség & Életmód',
    subtitle: 'Pszichológia, sport, táplálkozás és tudatos életvitel',
    keywords: [
      'health', 'egészség', 'fitness', 'sport', 'mental', 'psych', 'pszichológ',
      'életmód', 'nutrition', 'sleep', 'alvás', 'mindful', 'wellness', 'orvos',
      'medicine', 'futás', 'edzés',
    ],
  },
  {
    id: 'other',
    name: 'Általános & Egyéb',
    subtitle: 'Vegyes témájú és besorolatlan letöltött adások',
    keywords: [],
  },
];

export function classifyEpisodeToFolder(
  categories: string[] = [],
  podcastTitle = '',
  episodeTitle = ''
): string {
  const haystack = [...categories, podcastTitle, episodeTitle]
    .join(' ')
    .toLowerCase();

  for (const cat of THEMATIC_CATEGORIES) {
    if (cat.id === 'other') continue;
    if (cat.keywords.some((kw) => haystack.includes(kw))) {
      return cat.id;
    }
  }
  return 'other';
}

export function getThematicFolderName(folderId: string): string {
  const found = THEMATIC_CATEGORIES.find((c) => c.id === folderId);
  return found ? found.name : 'Általános & Egyéb';
}
