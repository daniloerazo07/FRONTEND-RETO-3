# Violetta Floristería · Frontend Angular (RDA 3)

Aplicación web SPA desarrollada con **Angular 19**, **Bootstrap 5** y **TypeScript estricto**, conectada a la API REST de **Violetta Floristería** mediante `HttpClient`, autenticación **JWT** y arquitectura **MVC**.

## Arquitectura MVC en el Frontend

| Capa | Ubicación | Responsabilidad |
|---|---|---|
| **Modelo** (`models/`) | `src/app/models/` | Interfaces de dominio (`domain.model.ts`), utilidades (`format.util.ts`) y servicios de acceso a API y estado con Signals (`ApiService`, `AuthService`, `CatalogService`, `CartService`, `CustomerService`, `AdminService`). |
| **Vista** (`views/`) | `src/app/views/` | Componentes presentacionales (`OnPush`, `@Input`, `@Output`) sin lógica de negocio ni llamadas HTTP directas (`NavbarViewComponent`, `FooterViewComponent`, `ProductCardViewComponent`, `CartDrawerViewComponent`, `OrderCardViewComponent` y vistas del panel admin). |
| **Controlador** (`controllers/`) | `src/app/controllers/` | Páginas inteligentes (`StorefrontPageComponent`, `LoginPageComponent`, `CheckoutPageComponent`, `AccountPageComponent`, `AdminPageComponent`), formularios reactivos (`ReactiveFormsModule`), `authGuard`, `roleGuard` y `authInterceptor`. |

## Seguridad implementada (OWASP Top 10)

Los identificadores de esta sección corresponden a OWASP Top 10:2021.

1. **A01 – Broken Access Control:** Un cliente podría intentar leer pedidos ajenos o acceder a funciones administrativas. Angular protege sus rutas mediante `authGuard` y `roleGuard`. La API aplica JWT, roles y propiedad del recurso.
2. **A02 – Cryptographic Failures:** JWT firmado y validado en el backend, emitido únicamente en cookie `HttpOnly`, `Secure` y `SameSite=None` en producción; Angular envía credenciales y recupera la sesión con `/auth/me`, sin guardar tokens en almacenamiento web.
3. **A03 – Injection / XSS:** Sanitización automática de Angular en plantillas, prohibición de HTML sin escapar, validación de URLs de imagen (`safeImageUrl`) y validadores estrictos en `ReactiveForms` alineados con `express-validator` en la API.

## Rutas de la aplicación

| Ruta | Acceso | Descripción |
|---|---|---|
| `/` | Público | Tienda, héroe, ocasiones dinámicas, catálogo filtrable por ocasión y búsqueda. |
| `/login` | Público | Inicio de sesión y registro de cliente con validación reactiva y JWT. |
| `/checkout` | `CLI` | Finalización de pedido, libreta de direcciones, dedicatorias, `Idempotency-Key` y pago simulado. |
| `/mi-cuenta` | `CLI` | CRUD completo de direcciones e historial paginado de pedidos (confirmación de entrega, cancelación y factura). |
| `/admin` | `EMP` / `ADM` | Carga diferida. Resumen, arreglos y recetas, pedidos y producción, inventario/Kardex/lotes, proveedores, compras, entregas y comprobantes. La configuración comercial, usuarios y zonas de entrega son para `ADM`. |

## Guía de uso

- **Cliente**. Crea una cuenta, agrega un arreglo desde la colección y revisa el carrito. En **Finalizar pedido**, selecciona o registra una dirección y confirma el pago simulado. Consulta el avance y confirma la entrega desde **Mi cuenta**.
- **Personal**. En **Administración → Operación → Pedidos**, abre el detalle y avanza el estado de un pedido. Usa **Anterior** y **Siguiente** para recorrer el listado. En **Catálogo e inventario → Inventario** puedes filtrar los saldos y consultar lotes, ajustes y movimientos.
- **Administrador**. En **Arreglos**, crea un registro con nombre y receta, encuéntralo en el listado, edita sus datos y usa **Desactivar** para retirarlo del catálogo. La baja lógica conserva los registros históricos. **Configuración** agrupa los ajustes comerciales, los usuarios y las zonas de entrega.

El menú lateral de escritorio se convierte en un selector de módulo en pantallas estrechas. Cada módulo admite un acceso directo, por ejemplo `/admin?modulo=inventario`, sujeto a los permisos de la cuenta. Angular gestiona la navegación y el estado. Bootstrap y el SCSS del componente definen la presentación.

En **Compras**, el botón **Agregar componente** permite registrar varios insumos del mismo proveedor en una recepción. **Consultar arreglos** filtra por código o nombre, ocasión y estado. En **Zonas de entrega** se puede editar el precio de envío de cada provincia. El carrito desglosa el IVA, y el resumen de compra actualiza el envío y el total al elegir dirección. Los cambios guardados muestran un aviso temporal en la esquina inferior izquierda.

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

El frontend también tiene un servicio estático en [Render](https://violetta-rda3-web.onrender.com/) con su configuración en `render.yaml`.
