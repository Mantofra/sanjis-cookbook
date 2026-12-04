import { Component, computed, inject, input } from '@angular/core';
import { mostSpecific } from './categories';
import { CategoriesService } from './categories.service';

/** A recipe's categories as chips; renders nothing at all when there are none. */
@Component({
  selector: 'app-category-chips',
  host: { '[style.display]': "chips().length ? null : 'none'" },
  template: `
    <ul class="chips" aria-label="Categorie">
      @for (id of chips(); track id) {
        <li class="chip">{{ categoriesSrv.label(id) }}</li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    // Solid and squared, so a category never reads as a free-text tag.
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .chip {
      padding: 0.2rem 0.6rem;
      border-radius: var(--radius-xs);
      background: var(--basil);
      color: #fff;
      font-size: 0.8rem;
      font-weight: 700;
    }
  `,
})
export class CategoryChips {
  protected categoriesSrv = inject(CategoriesService);

  // `?? []`: a response cached offline before categories existed has no field at all.
  ids = input.required<string[] | undefined>();
  protected chips = computed(() => mostSpecific(this.ids() ?? []));
}
