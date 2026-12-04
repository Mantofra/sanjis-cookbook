export interface Subcategory {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
  subcategories: Subcategory[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'antipasti',
    name: 'Antipasti',
    subcategories: [
      { id: 'antipasti/freddi', name: 'Freddi' },
      { id: 'antipasti/caldi', name: 'Caldi' },
      { id: 'antipasti/su-pane', name: 'Su pane' },
      { id: 'antipasti/verdure', name: 'Verdure' },
      { id: 'antipasti/di-mare', name: 'Di mare' },
      { id: 'antipasti/finger-food', name: 'Finger food' },
    ],
  },
  {
    id: 'primi',
    name: 'Primi piatti',
    subcategories: [
      { id: 'primi/pasta', name: 'Pasta' },
      { id: 'primi/gnocchi', name: 'Gnocchi' },
      { id: 'primi/pasta-ripiena', name: 'Pasta ripiena' },
      { id: 'primi/risotti', name: 'Risotti' },
      { id: 'primi/minestre-zuppe', name: 'Minestre e zuppe' },
    ],
  },
  {
    id: 'secondi',
    name: 'Secondi piatti',
    subcategories: [
      { id: 'secondi/carne', name: 'Carne' },
      { id: 'secondi/pesce', name: 'Pesce' },
      { id: 'secondi/uova', name: 'Uova' },
      { id: 'secondi/formaggi', name: 'Formaggi' },
    ],
  },
  {
    id: 'contorni',
    name: 'Contorni',
    subcategories: [
      { id: 'contorni/verdure-cotte', name: 'Verdure cotte' },
      { id: 'contorni/verdure-crude', name: 'Verdure crude' },
      { id: 'contorni/patate', name: 'Patate' },
      { id: 'contorni/funghi', name: 'Funghi' },
    ],
  },
  {
    id: 'pizze',
    name: 'Pizze, focacce e torte salate',
    subcategories: [
      { id: 'pizze/pizza', name: 'Pizza' },
      { id: 'pizze/focacce', name: 'Focacce' },
      { id: 'pizze/piadine', name: 'Piadine' },
      { id: 'pizze/torte-salate', name: 'Torte salate' },
    ],
  },
  {
    id: 'pane',
    name: 'Pane e lievitati',
    subcategories: [
      { id: 'pane/pane', name: 'Pane' },
      { id: 'pane/lievitati-dolci', name: 'Lievitati dolci' },
    ],
  },
  {
    id: 'dolci',
    name: 'Dolci e dessert',
    subcategories: [
      { id: 'dolci/torte', name: 'Torte' },
      { id: 'dolci/al-cucchiaio', name: 'Dolci al cucchiaio' },
      { id: 'dolci/biscotti', name: 'Biscotti e piccola pasticceria' },
      { id: 'dolci/fritti', name: 'Dolci fritti' },
      { id: 'dolci/cioccolato', name: 'Dolci al cioccolato' },
      { id: 'dolci/regionali-feste', name: 'Dolci regionali e delle feste' },
    ],
  },
  {
    id: 'salse',
    name: 'Salse e condimenti',
    subcategories: [
      { id: 'salse/sughi', name: 'Sughi per pasta' },
      { id: 'salse/fredde', name: 'Salse fredde' },
      { id: 'salse/calde', name: 'Salse calde' },
      { id: 'salse/creme-spalmabili', name: 'Creme spalmabili' },
    ],
  },
  {
    id: 'bevande',
    name: 'Bevande',
    subcategories: [
      { id: 'bevande/analcoliche', name: 'Analcoliche' },
      { id: 'bevande/calde', name: 'Calde' },
      { id: 'bevande/alcoliche', name: 'Alcoliche' },
    ],
  },
  {
    id: 'colazione',
    name: 'Colazione e merenda',
    subcategories: [],
  },
];

export const ALL_CATEGORY_IDS: string[] = CATEGORIES.flatMap((category) => [
  category.id,
  ...category.subcategories.map((subcategory) => subcategory.id),
]);

/** A subcategory's main id is the part before the '/'; a main id is its own parent. */
export function parentOf(id: string): string {
  return id.split('/')[0];
}

export function normalizeCategories(ids: string[]): string[] {
  const unsorted = new Set<string>();
  for (const id of ids) {
    unsorted.add(parentOf(id));
    unsorted.add(id);
  }
  const sorted = [...unsorted];
  sorted.sort((a: string, b: string) => ALL_CATEGORY_IDS.indexOf(a) - ALL_CATEGORY_IDS.indexOf(b));
  return sorted;
}
