import { Injectable } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { ApiErrorField, ApiErrorResponse } from './error-response.model';
import { environment } from 'src/env/environment';

type FormContext = 'login' | 'register';

@Injectable({
  providedIn: 'root'
})
export class ErrorHandlingService {
  private formRegistry = new Map<FormContext, FormGroup>();

  constructor(private snackBar: MatSnackBar) {}

  registerForm(context: FormContext, form: FormGroup): void {
    this.formRegistry.set(context, form);
  }

  unregisterForm(context: FormContext): void {
    this.formRegistry.delete(context);
  }

  clearServerErrors(form: FormGroup): void {
    Object.keys(form.controls).forEach((key) => {
      const control = form.get(key);
      if (!control) {
        return;
      }
      const errors = control.errors;
      if (!errors || !errors['server']) {
        return;
      }
      const { server, ...rest } = errors;
      control.setErrors(Object.keys(rest).length ? rest : null);
    });
    if (form.errors?.['server']) {
      const { server, ...rest } = form.errors;
      form.setErrors(Object.keys(rest).length ? rest : null);
    }
  }

  normalizeError(error: HttpErrorResponse): ApiErrorResponse {
    const body = error.error && typeof error.error === 'object' ? error.error : {};
    const normalized: ApiErrorResponse = {
      code: body.code,
      message: body.message || this.defaultMessage(error.status),
      errors: Array.isArray(body.errors) ? body.errors : undefined
    };

    if (!environment.production) {
      console.warn('API error', { status: error.status, code: normalized.code });
    }

    return normalized;
  }

  getContextForRequest(request: HttpRequest<any>): FormContext | null {
    const url = request.url.toLowerCase();
    if (request.method === 'POST' && url.endsWith('/users/login')) {
      return 'login';
    }
    if (request.method === 'POST' && url.endsWith('/users')) {
      return 'register';
    }
    return null;
  }

  applyFieldErrors(context: FormContext | null, errors: ApiErrorField[]): boolean {
    const form = context ? this.formRegistry.get(context) : undefined;
    if (!form) {
      return false;
    }

    let handled = false;
    const fallbackMessages: string[] = [];

    errors.forEach((entry) => {
      const fieldName = this.normalizeFieldName(entry.field);
      const control = fieldName ? form.get(fieldName) : null;
      if (!control) {
        fallbackMessages.push(entry.message);
        return;
      }
      const current = control.errors || {};
      control.setErrors({ ...current, server: entry.message });
      control.markAsTouched();
      handled = true;
    });

    if (fallbackMessages.length) {
      this.openSnackBar(fallbackMessages[0]);
      handled = true;
    }

    return handled;
  }

  applyUnauthorized(context: FormContext | null, message: string): boolean {
    const form = context ? this.formRegistry.get(context) : undefined;
    if (!form) {
      return false;
    }

    const passwordControl = form.get('password');
    if (passwordControl) {
      const current = passwordControl.errors || {};
      passwordControl.setErrors({ ...current, server: message });
      passwordControl.markAsTouched();
      return true;
    }

    form.setErrors({ ...(form.errors || {}), server: message });
    return true;
  }

  openSnackBar(message: string): void {
    this.snackBar.open(message, 'Dismiss', { duration: 5000 });
  }

  private normalizeFieldName(field: string | undefined): string | null {
    if (!field) {
      return null;
    }
    const trimmed = field.split('.').pop() || field;
    const normalized = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
    return normalized;
  }

  private defaultMessage(status: number): string {
    if (status === 400) {
      return 'Validation failed.';
    }
    if (status === 401) {
      return 'Invalid username or password.';
    }
    if (status === 409) {
      return 'Resource already exists.';
    }
    return 'An unexpected error occurred.';
  }
}
