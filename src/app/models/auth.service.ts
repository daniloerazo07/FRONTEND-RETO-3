import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthResponse, LoginInput, RegisterInput, RoleCode, User } from './domain.model';

const TOKEN_STORAGE_KEY = 'violetta_jwt_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  private readonly userSignal = signal<User | null>(null);
  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  private readonly sessionNoticeSignal = signal<string>('');

  readonly user = this.userSignal.asReadonly();
  readonly token = this.tokenSignal.asReadonly();
  readonly sessionNotice = this.sessionNoticeSignal.asReadonly();

  readonly isAuthenticated = computed(() => this.userSignal() !== null && this.tokenSignal() !== null);
  readonly canShop = computed(() => this.hasRole('CLI'));
  readonly isAdmin = computed(() => this.hasRole('ADM'));
  readonly isOperator = computed(() => this.hasRole('ADM') || this.hasRole('EMP'));

  hasRole(role: RoleCode): boolean {
    return this.userSignal()?.roles.includes(role) ?? false;
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  clearNotice(): void {
    this.sessionNoticeSignal.set('');
  }

  async restoreSession(): Promise<void> {
    const stored = this.readStoredToken();
    if (!stored || this.isJwtExpired(stored)) {
      this.clearSessionState();
      return;
    }
    this.tokenSignal.set(stored);
    try {
      const { usuario } = await this.api.get<{ usuario: User }>('/auth/me');
      this.userSignal.set(usuario);
    } catch {
      this.clearSessionState();
    }
  }

  async login(input: LoginInput): Promise<User> {
    const response = await this.api.post<AuthResponse>('/auth/login', input);
    this.persistSession(response);
    return response.usuario;
  }

  async register(input: RegisterInput): Promise<User> {
    const response = await this.api.post<AuthResponse>('/auth/register', input);
    this.persistSession(response);
    return response.usuario;
  }

  async logout(): Promise<void> {
    try {
      if (this.tokenSignal()) {
        await this.api.post<void>('/auth/logout', {});
      }
    } finally {
      this.clearSessionState();
    }
  }

  handleSessionExpired(): void {
    if (this.userSignal() || this.tokenSignal()) {
      this.clearSessionState();
      this.sessionNoticeSignal.set('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
    }
  }

  private persistSession(response: AuthResponse): void {
    this.tokenSignal.set(response.token);
    this.userSignal.set(response.usuario);
    this.sessionNoticeSignal.set('');
    try {
      localStorage.setItem(TOKEN_STORAGE_KEY, response.token);
    } catch {
      // Ignora restricciones de almacenamiento privado.
    }
  }

  private clearSessionState(): void {
    this.tokenSignal.set(null);
    this.userSignal.set(null);
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignora restricciones de almacenamiento privado.
    }
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private isJwtExpired(token: string): boolean {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
      if (!payload.exp) return false;
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }
}
