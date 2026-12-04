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
        <li class="chip">
          @for (part of categoriesSrv.parts(id); track $index) {
            @if (!$first) {
              <span class="visually-hidden">, </span>
            }
            <span class="chip__part">{{ part }}</span>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    // Drawn like the app's cards and inputs (ink outline on surface), never a filled pill,
    // so it can't be mistaken for a free-text tag. Main category soft, subcategory bold.
    .chip {
      display: inline-flex;
      align-items: stretch;
      border: 2px solid var(--ink);
      border-radius: var(--radius-sm);
      background: var(--surface);
      color: var(--ink);
      font-size: 0.8rem;
      line-height: 1.3;
      overflow: hidden;

      &__part {
        padding: 0.12rem 0.5rem;
        font-weight: 800;

        &:not(:last-child) {
          border-right: 2px solid var(--line);
          color: var(--ink-soft);
          font-weight: 600;
        }
      }
    }
  `,
})
export class CategoryChips {
  protected categoriesSrv = inject(CategoriesService);

  // `?? []`: a response cached offline before categories existed has no field at all.
  ids = input.required<string[] | undefined>();
  protected chips = computed(() => mostSpecific(this.ids() ?? []));
}
