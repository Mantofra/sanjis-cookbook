import { Category } from '../../../core/models';
import { categoryLabel, categoryParts, mostSpecific, parentOf, toggleCategory } from './categories';

const list: Category[] = [
  { id: 'primi', name: 'Primi piatti', subcategories: [{ id: 'primi/pasta', name: 'Pasta' }] },
  { id: 'bevande', name: 'Bevande', subcategories: [{ id: 'bevande/calde', name: 'Calde' }] },
  { id: 'colazione', name: 'Colazione e merenda', subcategories: [] },
];

describe('parentOf', () => {
  it('gives the main id of a subcategory', () => {
    expect(parentOf('primi/pasta')).toBe('primi');
  });

  it('gives a main id back unchanged', () => {
    expect(parentOf('colazione')).toBe('colazione');
  });
});

describe('mostSpecific', () => {
  it('drops a main category when one of its subcategories is there', () => {
    expect(mostSpecific(['primi', 'primi/pasta'])).toEqual(['primi/pasta']);
  });

  it('keeps a main category that has no subcategory selected', () => {
    expect(mostSpecific(['colazione'])).toEqual(['colazione']);
  });

  it('returns an empty list for an empty list', () => {
    expect(mostSpecific([])).toEqual([]);
  });

  it('handles each branch on its own', () => {
    expect(mostSpecific(['primi', 'primi/pasta', 'bevande'])).toEqual(['primi/pasta', 'bevande']);
  });
});

// The order of the result doesn't matter (the server sorts), so these tests sort before comparing.
describe('toggleCategory', () => {
  it('ticking a subcategory also ticks its parent', () => {
    const result = toggleCategory([], 'primi/pasta', true);
    expect(result.sort()).toEqual(['primi', 'primi/pasta']);
  });

  it('ticking a main category adds only that category', () => {
    expect(toggleCategory([], 'primi', true)).toEqual(['primi']);
  });

  it('unticking a main category also unticks its subcategories', () => {
    const result = toggleCategory(['primi', 'primi/pasta', 'bevande'], 'primi', false);
    expect(result).toEqual(['bevande']);
  });

  it('unticking a subcategory leaves its parent ticked', () => {
    const result = toggleCategory(['primi', 'primi/pasta'], 'primi/pasta', false);
    expect(result).toEqual(['primi']);
  });

  it('does not duplicate something already ticked', () => {
    const result = toggleCategory(['primi', 'primi/pasta'], 'primi/pasta', true);
    expect(result.sort()).toEqual(['primi', 'primi/pasta']);
  });

  it.each([true, false])('does not mutate the input array (checked: %s)', (checked) => {
    const selected = ['primi', 'bevande'];

    const result = toggleCategory(selected, checked ? 'primi/pasta' : 'primi', checked);

    expect(selected).toEqual(['primi', 'bevande']); // contents unchanged
    expect(result).not.toBe(selected); // a new array
  });
});

describe('categoryParts', () => {
  it('gives just the name of a main category', () => {
    expect(categoryParts(list, 'colazione')).toEqual(['Colazione e merenda']);
  });

  it('gives parent name then subcategory name', () => {
    expect(categoryParts(list, 'bevande/calde')).toEqual(['Bevande', 'Calde']);
  });

  it.each(['dolci', 'primi/pizza'])('falls back to the id for unknown %s', (id) => {
    expect(categoryParts(list, id)).toEqual([id]);
  });

  it('falls back to the id while the list is still empty', () => {
    expect(categoryParts([], 'primi/pasta')).toEqual(['primi/pasta']);
  });
});

describe('categoryLabel', () => {
  it('shows the name of a main category', () => {
    expect(categoryLabel(list, 'colazione')).toBe('Colazione e merenda');
  });

  it.each([
    ['primi/pasta', 'Primi piatti · Pasta'],
    ['bevande/calde', 'Bevande · Calde'],
  ])('shows parent and name for the subcategory %s', (id, label) => {
    expect(categoryLabel(list, id)).toBe(label);
  });

  it.each(['dolci', 'primi/pizza', 'dolci/torte'])('falls back to the id for unknown %s', (id) => {
    expect(categoryLabel(list, id)).toBe(id);
  });

  it('falls back to the id while the list is still empty', () => {
    expect(categoryLabel([], 'primi/pasta')).toBe('primi/pasta');
  });
});
