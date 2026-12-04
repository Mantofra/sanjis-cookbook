import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Recipe } from '../../../core/models';
import { QuantityPipe } from '../../../shared/quantity.pipe';
import { RecipesService } from '../recipes.service';
import { mostSpecific } from '../categories/categories';
import { CategoriesService } from '../categories/categories.service';
import { scaleIngredients } from '../scaling/scaling';
import { SharePanel } from '../share-panel';
import { errorMessage } from '../../../shared/error-message';

@Component({
  imports: [RouterLink, QuantityPipe, SharePanel],
  selector: 'app-recipe-detail',
  styleUrl: './recipe-detail.page.scss',
  templateUrl: './recipe-detail.page.html',
})
export class RecipeDetailPage implements OnInit {
  private _recipesService = inject(RecipesService);
  protected categoriesService = inject(CategoriesService);
  private _router = inject(Router);

  // Bound from the `:id` route param via withComponentInputBinding()
  id = input.required<string>();

  protected recipe = signal<Recipe | null>(null);
  protected loading = signal<boolean>(true);
  protected notFound = signal<boolean>(false);
  protected error = signal<string | null>(null);
  protected deleting = signal<boolean>(false);
  protected chosenServings = signal<number>(1);
  protected scaledIngredients = computed(() => {
    const recipe = this.recipe();
    if (!recipe) return [];
    return scaleIngredients(recipe.ingredients, recipe.servings, this.chosenServings());
  });

  protected categoryChips(recipe: Recipe): string[] {
    // A response cached offline before categories existed has no field at all.
    return mostSpecific(recipe.categories ?? []);
  }

  ngOnInit(): void {
    this._getRecipe();
  }

  /** The share panel returns the updated recipe; keep the chosen servings as they are. */
  protected onRecipeChange(recipe: Recipe): void {
    this.recipe.set(recipe);
  }

  protected onDelete(): void {
    const recipe = this.recipe();
    if (!recipe || !confirm(`Eliminare "${recipe.title}"? Non potrai annullare.`)) return;

    this.deleting.set(true);
    this._recipesService.remove(recipe.id).subscribe({
      next: () => this._router.navigateByUrl('/recipes'),
      error: (err: HttpErrorResponse) => {
        this.deleting.set(false);
        this.error.set(errorMessage(err));
      },
    });
  }

  private _getRecipe(): void {
    this._recipesService.get(this.id()).subscribe({
      next: (recipe) => {
        this.loading.set(false);
        this.recipe.set(recipe);
        this.chosenServings.set(recipe.servings);
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set(errorMessage(err));
        }
      },
    });
  }
}
