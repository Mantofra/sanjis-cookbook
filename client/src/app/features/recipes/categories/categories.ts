import { Category } from '../../../core/models';

/** A subcategory's main id is the part before the '/'; a main id is its own parent. */
export function parentOf(id: string): string {
  return id.split('/')[0];
}

export function mostSpecific(ids: string[]): string[] {
  return ids.filter((id) => !ids.some((other) => other.startsWith(id + '/')));
}

export function toggleCategory(selected: string[], id: string, checked: boolean): string[] {
  if (checked) {
    return [...new Set([...selected, parentOf(id), id])];
  }
  return selected.filter((item) => item !== id && !item.startsWith(id + '/'));
}

/** Display names for an id: `[main]` or `[main, sub]`; `[id]` while unknown, so a chip is never empty. */
export function categoryParts(list: Category[], id: string): string[] {
  const mainId = parentOf(id);
  const main = list.find((category) => category.id === mainId);
  if (!main) return [id];
  if (id === mainId) return [main.name];

  const sub = main.subcategories.find((subcategory) => subcategory.id === id);
  return sub ? [main.name, sub.name] : [id];
}

export function categoryLabel(list: Category[], id: string): string {
  return categoryParts(list, id).join(' · ');
}
