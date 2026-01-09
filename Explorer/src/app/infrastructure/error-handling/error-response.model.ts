export interface ApiErrorField {
  field: string;
  message: string;
}

export interface ApiErrorResponse {
  code?: string;
  message?: string;
  errors?: ApiErrorField[];
}
