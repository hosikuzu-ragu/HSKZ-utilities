export interface ConfirmDialogOptions {
  title: string;
  body: string;
  confirmLabel?: string;
  cancelLabel?: string;
  logTag?: string;
}

export interface PaginatedResult<T> {
  pageItems: T[];
  page: number;
  totalPages: number;
  totalItems: number;
}
