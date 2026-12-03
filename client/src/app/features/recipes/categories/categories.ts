import { Category } from '../../../core/models';

export function mostSpecific(ids: string[]): string[] {
  return ids.filter((id) => !ids.some((other) => other.startsWith(id + '/')));
}

export function toggleCategory(selected: string[], id: string, checked: boolean): string[] {
  if (checked) {
    const added = id.includes('/') ? [id.split('/')[0], id] : [id];
    return [...new Set([...selected, ...added])];
  }
  return selected.filter((item) => item !== id && !item.startsWith(id + '/'));
}

export function categoryLabel(list: Category[], id: string): string {
  const mainId = id.split('/')[0];
  const main = list.find((category) => category.id === mainId);
  if (!main) return id;
  if (id === mainId) return main.name;

  const sub = main.subcategories.find((subcategory) => subcategory.id === id);
  return sub ? `${main.name} · ${sub.name}` : id;
}
