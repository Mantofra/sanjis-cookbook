import { AppError } from '../../errors/app-error.js';
import authService from '../auth/auth.service.js';
import { normalizeCategories } from '../categories/categories.js';
import {
  OwnerRef,
  PopulatedRecipeDocument,
  RECIPE_POPULATE,
  RecipeModel,
  SharedUserRef,
} from './recipe.model.js';
import { RecipeDto, RecipeInput, RecipeUpdate } from './recipes.schemas.js';

class RecipesService {
  toRecipeDto(doc: PopulatedRecipeDocument, userId: string): RecipeDto {
    const isOwner = doc.owner._id.toString() === userId;

    return {
      id: doc._id.toString(),
      title: doc.title,
      categories: doc.categories ?? [],
      description: doc.description ?? '',
      servings: doc.servings,
      prepMinutes: doc.prepMinutes,
      cookMinutes: doc.cookMinutes,
      tags: doc.tags,
      ingredients: doc.ingredients.map((ing) => ({
        quantity: ing.quantity,
        unit: ing.unit,
        name: ing.name,
      })),
      steps: doc.steps,
      owner: {
        id: doc.owner._id.toString(),
        displayName: doc.owner.displayName,
      },
      isOwner,
      ...(isOwner
        ? {
            sharedWith: doc.sharedWith.map((u) => ({
              id: u._id.toString(),
              email: u.email,
              displayName: u.displayName,
            })),
          }
        : {}),
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  async createRecipe(userId: string, input: RecipeInput): Promise<RecipeDto> {
    const recipe = await RecipeModel.create({
      ...input,
      categories: normalizeCategories(input.categories),
      owner: userId,
    });
    const populated = await recipe.populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);
    return this.toRecipeDto(populated, userId);
  }

  async getRecipe(userId: string, id: string): Promise<RecipeDto> {
    const recipe = await RecipeModel.findOne({
      _id: id,
      $or: [{ owner: userId }, { sharedWith: userId }],
    }).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);

    if (!recipe) throw new AppError(404, 'Ricetta non trovata');
    return this.toRecipeDto(recipe, userId);
  }

  async listRecipes(userId: string, scope: 'mine' | 'shared'): Promise<RecipeDto[]> {
    const filter = scope === 'mine' ? { owner: userId } : { sharedWith: userId };

    const recipes = await RecipeModel.find(filter).sort({ updatedAt: -1, _id: -1 }).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);
    return recipes.map((recipe) => this.toRecipeDto(recipe, userId));
  }

  async updateRecipe(userId: string, id: string, input: RecipeUpdate): Promise<RecipeDto> {
    // Only touch categories when the client sent them; otherwise a PATCH would wipe them.
    const update = input.categories
      ? { ...input, categories: normalizeCategories(input.categories) }
      : input;
    const recipe = await RecipeModel.findOneAndUpdate({ _id: id, owner: userId }, update, {
      returnDocument: 'after',
      runValidators: true,
    }).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);
    if (!recipe) throw new AppError(404, 'Ricetta non trovata');
    return this.toRecipeDto(recipe, userId);
  }

  async deleteRecipe(userId: string, id: string): Promise<void> {
    const recipe = await RecipeModel.findOneAndDelete({ _id: id, owner: userId }).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);

    if (!recipe) throw new AppError(404, 'Ricetta non trovata');
    return;
  }

  async shareRecipe(ownerId: string, recipeId: string, email: string): Promise<RecipeDto> {
    // Check ownership before looking up the email, so non-owners can't probe which emails exist.
    if (!(await RecipeModel.exists({ _id: recipeId, owner: ownerId })))
      throw new AppError(404, 'Ricetta non trovata');
    const targetUserId = await authService.getUserId(email);
    if (targetUserId.toString() === ownerId)
      throw new AppError(400, 'Non puoi condividere una ricetta con te stesso');
    const recipe = await RecipeModel.findOneAndUpdate(
      { _id: recipeId, owner: ownerId },
      { $addToSet: { sharedWith: targetUserId } },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    ).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);
    if (!recipe) throw new AppError(404, 'Ricetta non trovata');
    return this.toRecipeDto(recipe, ownerId);
  }

  async unshareRecipe(ownerId: string, recipeId: string, targetUserId: string): Promise<RecipeDto> {
    const recipe = await RecipeModel.findOneAndUpdate(
      { _id: recipeId, owner: ownerId },
      { $pull: { sharedWith: targetUserId } },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    ).populate<{
      owner: OwnerRef;
      sharedWith: SharedUserRef[];
    }>(RECIPE_POPULATE);
    if (!recipe) throw new AppError(404, 'Ricetta non trovata');
    return this.toRecipeDto(recipe, ownerId);
  }
}

export default new RecipesService();
