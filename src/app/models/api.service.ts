import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiDetailError, PagedResponse } from './domain.model';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: ApiDetailError[]
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl;

  async get<T>(path: string): Promise<T> {
    return this.execute(() => this.http.get<T>(`${this.baseUrl}${path}`));
  }

  async post<T>(path: string, body: unknown, idempotencyKey?: string): Promise<T> {
    const headers = idempotencyKey
      ? new HttpHeaders({ 'Idempotency-Key': idempotencyKey })
      : undefined;
    return this.execute(() => this.http.post<T>(`${this.baseUrl}${path}`, body, { headers }));
  }

  async put<T>(path: string, body: unknown): Promise<T> {
    return this.execute(() => this.http.put<T>(`${this.baseUrl}${path}`, body));
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.execute(() => this.http.patch<T>(`${this.baseUrl}${path}`, body));
  }

  async delete<T>(path: string): Promise<T> {
    return this.execute(() => this.http.delete<T>(`${this.baseUrl}${path}`));
  }

  async allPages<T>(path: string): Promise<T[]> {
    const all: T[] = [];
    const separator = path.includes('?') ? '&' : '?';
    let page = 1;
    let totalPages = 1;
    do {
      const response = await this.get<PagedResponse<T>>(`${path}${separator}limit=100&page=${page}`);
      all.push(...response.data);
      totalPages = response.totalPages || 1;
      page += 1;
    } while (page <= totalPages);
    return all;
  }

  private async execute<T>(call: () => import('rxjs').Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(call());
    } catch (err) {
      throw this.normalizeError(err);
    }
  }

  private normalizeError(error: unknown): ApiRequestError {
    if (error instanceof ApiRequestError) return error;
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return new ApiRequestError(
          'La API no respondió. Verifica que el servidor esté activo e intenta nuevamente.',
          0
        );
      }
      const payload = error.error as { error?: { message?: string; details?: ApiDetailError[] } } | null;
      const message = payload?.error?.message ?? 'Ocurrió un error al comunicarse con la API.';
      const details = payload?.error?.details;
      const detailText = details?.length
        ? ` ${details.map(item => `${item.field}: ${item.message}`).join(' ' )}`
        : '';
      return new ApiRequestError(message + detailText, error.status, details);
    }
    return new ApiRequestError('Error inesperado en la solicitud.', 0);
  }
}
