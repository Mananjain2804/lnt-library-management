import { HttpErrorResponse } from '@angular/common/http';
import { ApiError, NormalizedApiError } from '../models/library.models';
export function normalizeApiError(error: HttpErrorResponse): NormalizedApiError {
  if (error.status === 0) return { message: 'Cannot reach the server. Is the backend running on :8080?', fieldErrors: {} };
  const body = error.error as ApiError | null;
  return { message: body?.message || 'An unexpected error occurred.', fieldErrors: body?.fieldErrors || {} };
}
