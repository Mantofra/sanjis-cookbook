import { Request, Response, Router } from 'express';
import { CATEGORIES } from './categories.js';

export function createCategoriesRouter(): Router {
  const router = Router();

  router.get('/', (req: Request, res: Response) => {
    res.json(CATEGORIES);
  });

  return router;
}
