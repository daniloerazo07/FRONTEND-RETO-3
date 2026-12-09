import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiRequestError } from '../../models/api.service';
import { AuthService } from '../../models/auth.service';
import { CartService } from '../../models/cart.service';
import { NotificationService } from '../../models/notification.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-7 col-lg-5">
          <div class="card shadow-sm border-0">
            <div class="card-body p-4">
              <p class="eyebrow mb-1">Acceso seguro JWT</p>
              <h1 class="h3 mb-3">{{ mode() === 'login' ? 'Iniciar sesión' : 'Crear cuenta de cliente' }}</h1>

              <div class="btn-group w-100 mb-4" role="group" aria-label="Modo de acceso">
                <button
                  type="button"
                  class="btn"
                  [class.btn-violetta]="mode() === 'login'"
                  [class.btn-outline-secondary]="mode() !== 'login'"
                  (click)="switchMode('login')"
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  class="btn"
                  [class.btn-violetta]="mode() === 'register'"
                  [class.btn-outline-secondary]="mode() !== 'register'"
                  (click)="switchMode('register')"
                >
                  Crear cuenta
                </button>
              </div>

              @if (errorMessage()) {
                <div class="alert alert-danger small" role="alert">
                  <strong>{{ errorMessage() }}</strong>
                  @if (fieldErrors().length) {
                    <ul class="mb-0 mt-1 ps-3">
                      @for (err of fieldErrors(); track $index) {
                        <li>{{ err.field }}: {{ err.message }}</li>
                      }
                    </ul>
                  }
                </div>
              }

              @if (mode() === 'login') {
                <form [formGroup]="loginForm" (ngSubmit)="submitLogin()" novalidate>
                  <div class="mb-3">
                    <label class="form-label" for="login-email">Correo electrónico</label>
                    <input
                      id="login-email"
                      type="email"
                      class="form-control"
                      formControlName="correo"
                      autocomplete="username"
                      maxlength="150"
                      [class.is-invalid]="loginForm.controls.correo.touched && loginForm.controls.correo.invalid"
                    >
                    <div class="invalid-feedback">Ingresa un correo electrónico válido.</div>
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="login-pass">Contraseña</label>
                    <input
                      id="login-pass"
                      type="password"
                      class="form-control"
                      formControlName="password"
                      autocomplete="current-password"
                      maxlength="72"
                      [class.is-invalid]="loginForm.controls.password.touched && loginForm.controls.password.invalid"
                    >
                    <div class="invalid-feedback">Ingresa tu contraseña.</div>
                  </div>
                  <button type="submit" class="btn btn-violetta w-100" [disabled]="loading()">
                    {{ loading() ? 'Validando acceso…' : 'Entrar' }}
                  </button>
                </form>
              } @else {
                <form [formGroup]="registerForm" (ngSubmit)="submitRegister()" novalidate>
                  <div class="mb-3">
                    <label class="form-label" for="reg-cedula">Cédula (10 dígitos)</label>
                    <input
                      id="reg-cedula"
                      type="text"
                      inputmode="numeric"
                      class="form-control"
                      formControlName="cedula"
                      maxlength="10"
                      [class.is-invalid]="registerForm.controls.cedula.touched && registerForm.controls.cedula.invalid"
                    >
                    <div class="invalid-feedback">Ingresa exactamente 10 dígitos numéricos.</div>
                  </div>
                  <div class="row g-2 mb-3">
                    <div class="col-sm-6">
                      <label class="form-label" for="reg-nombre">Nombre</label>
                      <input
                        id="reg-nombre"
                        type="text"
                        class="form-control"
                        formControlName="nombre"
                        maxlength="60"
                        [class.is-invalid]="registerForm.controls.nombre.touched && registerForm.controls.nombre.invalid"
                      >
                    </div>
                    <div class="col-sm-6">
                      <label class="form-label" for="reg-apellido">Apellido</label>
                      <input
                        id="reg-apellido"
                        type="text"
                        class="form-control"
                        formControlName="apellido"
                        maxlength="60"
                        [class.is-invalid]="registerForm.controls.apellido.touched && registerForm.controls.apellido.invalid"
                      >
                    </div>
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="reg-telefono">Teléfono (opcional)</label>
                    <input
                      id="reg-telefono"
                      type="tel"
                      class="form-control"
                      formControlName="telefono"
                      maxlength="15"
                    >
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="reg-correo">Correo electrónico</label>
                    <input
                      id="reg-correo"
                      type="email"
                      class="form-control"
                      formControlName="correo"
                      maxlength="150"
                      [class.is-invalid]="registerForm.controls.correo.touched && registerForm.controls.correo.invalid"
                    >
                  </div>
                  <div class="mb-3">
                    <label class="form-label" for="reg-pass">Contraseña</label>
                    <input
                      id="reg-pass"
                      type="password"
                      class="form-control"
                      formControlName="password"
                      autocomplete="new-password"
                      maxlength="72"
                      [class.is-invalid]="registerForm.controls.password.touched && registerForm.controls.password.invalid"
                    >
                    <div class="form-text">Usa al menos 8 caracteres combinando letras y números.</div>
                  </div>
                  <button type="submit" class="btn btn-violetta w-100" [disabled]="loading()">
                    {{ loading() ? 'Creando cuenta…' : 'Crear mi cuenta' }}
                  </button>
                </form>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly cart = inject(CartService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<'login' | 'register'>('login');
  readonly loading = signal(false);
  readonly errorMessage = signal('');
  readonly fieldErrors = signal<{ field: string; message: string }[]>([]);

  readonly loginForm = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required, Validators.maxLength(72)]]
  });

  readonly registerForm = this.fb.nonNullable.group({
    cedula: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellido: ['', [Validators.required, Validators.maxLength(60)]],
    telefono: ['', [Validators.pattern(/^(\+?\d{7,14})?$/)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72), Validators.pattern(/^(?=.*\p{L})(?=.*\d)/u)]]
  });

  switchMode(next: 'login' | 'register'): void {
    this.mode.set(next);
    this.errorMessage.set('');
    this.fieldErrors.set([]);
  }

  async submitLogin(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }
    await this.authenticate(() => this.auth.login(this.loginForm.getRawValue()));
  }

  async submitRegister(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }
    const raw = this.registerForm.getRawValue();
    await this.authenticate(async () => {
      await this.auth.register({
        ...raw,
        telefono: raw.telefono.trim() || undefined
      });
      this.notifications.saved('Cuenta creada correctamente.');
    });
  }

  private async authenticate(action: () => Promise<unknown>): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    this.fieldErrors.set([]);
    try {
      await action();
      const pendingProduct = this.route.snapshot.queryParamMap.get('pendingProduct');
      if (pendingProduct && this.auth.canShop()) {
        await this.cart.addItem(pendingProduct, 1, true).catch(() => undefined);
      }
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      if (this.auth.isOperator() && !returnUrl) {
        await this.router.navigate(['/admin']);
      } else {
        await this.router.navigateByUrl(returnUrl || '/');
      }
    } catch (error) {
      if (error instanceof ApiRequestError) {
        this.errorMessage.set(error.message);
        this.fieldErrors.set(error.details ?? []);
      } else {
        this.errorMessage.set('No se pudo completar el acceso.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
