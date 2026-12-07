import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthResponse, LoginInput, RegisterInput, RoleCode, User } from './domain.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);

  private readonly userSignal = signal<User | null>(null);
  private readonly sessionNoticeSignal = signal<string>('');

  readonly user = this.userSignal.asReadonly();
  readonly sessionNotice = this.sessionNoticeSignal.asReadonly();

  readonly isAuthenticated = computed(() => this.userSignal() !== null);
  readonly canShop = computed(() => this.hasRole('CLI'));
  readonly isAdmin = computed(() => this.hasRole('ADM'));
  readonly isOperator = computed(() => this.hasRole('ADM') || this.hasRole('EMP'));

  hasRole(role: RoleCode): boolean {
    return this.userSignal()?.roles.includes(role) ?? false;
  }

  clearNotice(): void {
    this.sessionNoticeSignal.set('');
  }

  async restoreSession(): Promise<void> {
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
      await this.api.post<void>('/auth/logout', {});
    } finally {
      this.clearSessionState();
    }
  }

  handleSessionExpired(): void {
    if (this.userSignal()) {
      this.clearSessionState();
      this.sessionNoticeSignal.set('Tu sesión expiró. Inicia sesión nuevamente para continuar.');
    }
  }

  private persistSession(response: AuthResponse): void {
    this.userSignal.set(response.usuario);
    this.sessionNoticeSignal.set('');
  }

  private clearSessionState(): void {
    this.userSignal.set(null);
  }
}
