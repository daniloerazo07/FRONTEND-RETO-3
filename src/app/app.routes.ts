import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './controllers/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./controllers/pages/storefront-page.component').then(m => m.StorefrontPageComponent),
    title: 'Violetta | Flores que hablan por ti'
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./controllers/pages/login-page.component').then(m => m.LoginPageComponent),
    title: 'Acceso | Violetta'
  },
  {
    path: 'checkout',
    canActivate: [authGuard, roleGuard(['CLI'])],
    loadComponent: () =>
      import('./controllers/pages/checkout-page.component').then(m => m.CheckoutPageComponent),
    title: 'Finalizar pedido | Violetta'
  },
  {
    path: 'mi-cuenta',
    canActivate: [authGuard, roleGuard(['CLI'])],
    loadComponent: () =>
      import('./controllers/pages/account-page.component').then(m => m.AccountPageComponent),
    title: 'Mi cuenta | Violetta'
  },
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['EMP', 'ADM'])],
    loadComponent: () =>
      import('./controllers/pages/admin-page.component').then(m => m.AdminPageComponent),
    title: 'Administración | Violetta'
  },
  {
    path: '**',
    redirectTo: ''
  }
];
