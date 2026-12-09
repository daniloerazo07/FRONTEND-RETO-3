export type RoleCode = 'CLI' | 'EMP' | 'ADM';

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono: string | null;
  estado: 'ACTIVO' | 'INACTIVO' | 'BLOQUEADO';
  roles: RoleCode[];
  rol: 'admin' | 'user';
}

export interface AuthResponse {
  usuario: User;
  expiraEn: number;
}

export interface LoginInput {
  correo: string;
  password: string;
}

export interface RegisterInput {
  cedula: string;
  nombre: string;
  apellido: string;
  correo: string;
  telefono?: string;
  password: string;
}

export interface RecipeLine {
  componenteId: string;
  cantidad: number;
}

export interface Product {
  id: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  imagen: string | null;
  categorias: string[];
  alt: string;
  detalle: string;
  crop: string;
  cantidadFabricable: number;
  estado?: 'A' | 'I';
  receta?: RecipeLine[];
}

export interface RestockOffer {
  id: string;
  nombre: string;
  cantidadFabricable: number;
}

export type OrderCustomer = Pick<User, 'id' | 'nombre' | 'apellido' | 'telefono'>;

export interface ManualOrderInput {
  clienteId: string;
  items: { productoId: string; cantidad: number; mensaje?: string }[];
  observacion?: string;
  entrega: {
    tipo: 'DOMICILIO' | 'RETIRO';
    fechaProgramada: string;
    direccionId?: number;
    nombreDestinatario?: string;
    telefonoDestinatario?: string;
    franja?: string;
  };
}

export interface Occasion {
  id: string;
  nombre: string;
  detalle: string;
}

export interface OptionsConfig {
  ocasiones: Occasion[];
  franjas: string[];
  estados: [string, string][];
  estadosUsuario: [string, string][];
  estadosCompra: [string, string][];
  tiposComponente: string[];
  unidades: string[];
  perecible: [string, string][];
  ajustes: string[];
}

export interface BusinessSettings {
  ivaPorcentaje: number;
}

export interface ShippingRates {
  tarifas: Record<string, number>;
  gratis: ShippingLocation;
}

export interface ShippingLocation {
  provincia: string;
  ciudad: string;
}

export interface ShippingRateUpdate {
  provincia: string;
  tarifa: number;
}

export interface CartItem {
  producto: Product;
  cantidad: number;
  totalLinea: number;
}

export interface CartState {
  items: CartItem[];
  cantidad: number;
  subtotal: number;
  ivaPorcentaje: number;
  iva: number;
  envio: number | null;
  total: number;
  actualizado: string | null;
}

export interface Address {
  id: number;
  alias: string | null;
  provincia: string;
  ciudad: string;
  sector: string | null;
  callePrincipal: string;
  calleSecundaria: string | null;
  numeroDomicilio: string | null;
  referencia: string | null;
  principal: 'S' | 'N';
  estado: 'A' | 'I';
}

export interface AddressInput {
  alias?: string;
  provincia: string;
  ciudad: string;
  sector?: string;
  callePrincipal: string;
  calleSecundaria?: string;
  numeroDomicilio?: string;
  referencia?: string;
  principal?: 'S' | 'N';
}

export type DestinationsMap = Record<string, string[]>;

export interface OrderItem {
  productoId: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  totalLinea: number;
  mensaje: string | null;
}

export interface OrderHistoryEvent {
  estado: string;
  fecha: string;
  observacion: string | null;
}

export interface OrderPayment {
  id: number;
  metodo: string;
  estado: string;
  monto: number;
  fecha: string;
  referencia: string | null;
  observacion: string | null;
}

export interface PaymentRecord extends OrderPayment {
  pedidoId: string;
  cliente: string;
  fechaConfirmacion: string | null;
}

export interface OrderDelivery {
  pedidoId?: string;
  tipo: 'DOMICILIO' | 'RETIRO';
  fechaProgramada: string;
  franja: string | null;
  nombreDestinatario: string | null;
  telefonoDestinatario: string | null;
  provincia: string | null;
  ciudad: string | null;
  callePrincipal: string | null;
  fechaReal: string | null;
}

export interface Order {
  id: string;
  fecha: string;
  estado: string;
  subtotal: number;
  costoEnvio: number;
  iva: number;
  ivaPorcentaje: number | null;
  total: number;
  observacion: string | null;
  comprador?: { id: string; nombre: string; apellido: string; correo: string };
  items: OrderItem[];
  historial: OrderHistoryEvent[];
  pagos: OrderPayment[];
  entrega: OrderDelivery;
  factura: { id: string; estado: string } | null;
}

export interface Invoice {
  id: string;
  pedidoId: string;
  fecha: string;
  identificacion: string;
  nombreRazonSocial: string;
  direccion: string;
  subtotal: number;
  iva: number;
  costoEnvio: number;
  total: number;
  estado: 'EMITIDA' | 'ANULADA';
  detalleFacturaList: {
    descripcion: string;
    cantidad: number;
    precioUnitario: number;
  }[];
}

export interface ProductionOrder {
  pedidoId: string;
  motivo: string;
  componentes: {
    componenteId: string;
    nombre: string;
    cantidad: number;
    unidad: string;
    estado: string;
  }[];
  salidas: {
    componenteId: string;
    loteId: string;
    cantidad: number;
  }[];
}

export interface ComponentStock {
  id: string;
  nombre: string;
  descripcion: string | null;
  tipo: string;
  unidad: string;
  perecible: 'S' | 'N';
  stockMinimo: number;
  estado: 'A' | 'I';
  diasVidaUtil: number | null;
  stock: {
    fisico: number;
    utilizable: number;
    reservado: number;
    disponible: number;
  };
}

export interface Lot {
  id: string;
  componenteId: string;
  saldo: number;
  fechaIngreso: string;
  fechaCaducidad: string | null;
  observacion: string | null;
  utilizable: boolean;
}

export interface InventoryMovement {
  id: number;
  loteId: string;
  tipo: string;
  cantidad: number;
  fecha: string;
  pedidoId: string | null;
  motivo: string | null;
  referencia: string | null;
}

export interface StockReservation {
  pedidoId: string;
  componenteId: string;
  cantidad: number;
  estado: string;
}

export interface StockAlerts {
  bajoMinimo: { id: string; nombre: string }[];
  deficit: { id: string; nombre: string }[];
  vencidos: { id: string }[];
  proximos: { id: string }[];
}

export interface Vendor {
  id: string;
  razonSocial: string;
  contacto: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  estado: 'A' | 'I';
  antiguedadDesde?: string | null;
  proveedorComponenteList: { componenteId: string; estado: string }[];
}

export interface Purchase {
  id: string;
  proveedorId: string;
  fecha: string;
  numeroDocumento: string | null;
  observacion: string | null;
  estado: 'REGISTRADA' | 'ANULADA';
  proveedor: { id: string; razonSocial: string };
  detalleCompraList: {
    componenteId: string;
    cantidad: number;
    precioUnitario: number;
    componente: { nombre: string };
    loteList: { id: string; cantidadRecibida: number }[];
  }[];
}

export interface AdminSummary {
  productos: number;
  componentes: number;
  pedidos: number;
  facturas: number;
  ventasFacturadas: number;
}

export interface Role {
  id: RoleCode;
  nombre: string;
  descripcion: string | null;
  estado: string;
}

export interface TableSection {
  tabla: string;
  etiqueta: string;
  grupo: string;
}

export interface TableMetadata {
  columnas: { campo: string; columna: string }[];
  idCampos: string[];
  referencias: { tabla: string; campos: string[]; destino: string[] }[];
}

export interface PagedResponse<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiDetailError {
  field: string;
  message: string;
}
