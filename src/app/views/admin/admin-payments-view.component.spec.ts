import { PaymentRecord } from '../../models/domain.model';
import { AdminPaymentsViewComponent } from './admin-payments-view.component';

it('consulta pagos por cliente, estado y fecha de confirmación en Ecuador', () => {
  const view = new AdminPaymentsViewComponent();
  const confirmed: PaymentRecord = {
    id: 1, pedidoId: 'PED-1', cliente: 'María Pérez', metodo: 'TRANSFERENCIA', estado: 'CONFIRMADO',
    fecha: '2026-12-08T19:00:00Z', fechaConfirmacion: '2026-12-10T02:30:00Z', monto: 35,
    referencia: 'TRANSFER-01', observacion: null
  };
  view.payments = [confirmed, { ...confirmed, id: 2, estado: 'PENDIENTE', fechaConfirmacion: null }];
  view.draft = { busqueda: 'maria', metodo: 'TRANSFERENCIA', estado: 'CONFIRMADO', desde: '2026-12-09', hasta: '2026-12-09' };
  expect(view.filteredPayments()).toHaveLength(2);
  view.applyFilter();
  expect(view.filteredPayments()).toEqual([confirmed]);

  view.draft.hasta = '2026-12-08';
  expect(view.validDateRange()).toBe(false);
  view.applyFilter();
  expect(view.filteredPayments()).toEqual([confirmed]);

  view.clearFilter();
  expect(view.filteredPayments()).toHaveLength(2);
});
