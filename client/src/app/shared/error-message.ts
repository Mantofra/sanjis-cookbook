import { HttpErrorResponse } from '@angular/common/http';
const GENERIC = 'Qualcosa è andato storto. Riprova.';

export function errorMessage(err: unknown): string {
  if (!(err instanceof HttpErrorResponse)) return GENERIC;

  if (err.status === 0) return 'Sei offline: serve una connessione.';

  if (!err.error?.error?.message) return GENERIC;

  const msg = err.error.error.message;
  if (msg && msg !== '') return msg;

  return GENERIC;
}
