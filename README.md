# Violetta Floristería · Frontend Angular (RDA 3)

Aplicación web SPA desarrollada con **Angular 19**, **Bootstrap 5** y **TypeScript estricto**, conectada a la API REST de **Violetta Floristería** mediante `HttpClient`, autenticación **JWT** y arquitectura **MVC**.

## Arquitectura MVC en el Frontend

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| **Modelo** (`models/`) | `src/app/models/` | Interfaces de dominio (`domain.model.ts`), utilidades (`format.util.ts`) y servicios de acceso a API y estado con Signals (`ApiService`, `AuthService`, `CatalogService`, `CartService`, `CustomerService`, `AdminService`). |
| **Vista** (`views/`) | `src/app/views/` | Componentes presentacionales (`OnPush`, `@Input`, `@Output`) sin lógica de negocio ni llamadas HTTP directas (`NavbarViewComponent`, `FooterViewComponent`, `ProductCardViewComponent`, `CartDrawerViewComponent`, `OrderCardViewComponent` y vistas del panel admin). |
| **Controlador** (`controllers/`) | `src/app/controllers/` | Páginas inteligentes (`StorefrontPageComponent`, `LoginPageComponent`, `CheckoutPageComponent`, `AccountPageComponent`, `AdminPageComponent`), formularios reactivos (`ReactiveFormsModule`), `authGuard`, `roleGuard` y `authInterceptor`. |

## Seguridad implementada (OWASP Top 10)

1. **A01 – Broken Access Control:** Rutas privadas protegidas con `authGuard` y `roleGuard(['CLI'])` / `roleGuard(['EMP', 'ADM'])` más validación estricta en el backend por JWT y roles.
2. **A02 – Cryptographic Failures:** JWT firmado y validado en el backend, emitido únicamente en cookie `HttpOnly`, `Secure` y `SameSite=None` en producción; Angular envía credenciales y recupera la sesión con `/auth/me`, sin guardar tokens en almacenamiento web.
3. **A03 – Injection / XSS:** Sanitización automática de Angular en plantillas, prohibición de HTML sin escapar, validación de URLs de imagen (`safeImageUrl`) y validadores estrictos en `ReactiveForms` alineados con `express-validator` en la API.

## Rutas de la aplicación

| Ruta | Acceso | Descripción |
|---|---|---|
| `/` | Público | Tienda, héroe, ocasiones dinámicas, catálogo filtrable por ocasión y búsqueda. |
| `/login` | Público | Inicio de sesión y registro de cliente con validación reactiva y JWT. |
| `/checkout` | `CLI` | Finalización de pedido, libreta de direcciones, dedicatorias, `Idempotency-Key` y pago simulado. |
| `/mi-cuenta` | `CLI` | CRUD completo de direcciones e historial paginado de pedidos (confirmación de entrega, cancelación y factura). |
| `/admin` | `EMP` / `ADM` | Lazy-loaded. Resumen, arreglos y recetas, pedidos y producción, inventario/Kardex/lotes, proveedores, compras, entregas, facturas, usuarios/roles, ciudades y consulta MER de las 22 tablas. |

## Scripts y ejecución local

Requiere **Node.js 22+** y el backend ejecutándose en `http://localhost:5050` (configurado en `src/environments/environment.ts`).

```bash
npm ci
npm start        # Inicia servidor de desarrollo en http://localhost:4200
npm run lint     # Análisis estático con ESLint + angular-eslint
npm test         # Pruebas unitarias con Jest (jest-preset-angular)
npm run build    # Compilación optimizada de producción en dist/violetta-frontend
```

> Nota en Windows PowerShell: si la política de ejecución bloquea `npm.ps1`, utiliza `npm.cmd` (por ejemplo, `npm.cmd start`, `npm.cmd test`, `npm.cmd run lint`).
## Optimización aplicada

- **Lazy loading** de todas las rutas mediante `loadComponent`.
- **`ChangeDetectionStrategy.OnPush`** en vistas presentacionales y manejo de estado reactivo con **Angular Signals**.
- **`@for ... track`** en listados e imágenes con `loading="lazy"`.
- Configuración de producción con reemplazo automático de variables de entorno (`environment.prod.ts`) y *bundle budgets* en `angular.json`.

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy-pages.yml` compila Angular con la ruta base `/FRONTEND-RETO-3/` y publica `dist/violetta-frontend/browser` al hacer `push` a `main`. La URL del sitio es `https://daniloerazo07.github.io/FRONTEND-RETO-3/`. El backend continúa en Render; configura `CORS_ORIGINS` con `https://daniloerazo07.github.io` y conserva el origen de Render mientras siga activo como respaldo. El workflow incluye un `404.html` para las rutas de Angular.
