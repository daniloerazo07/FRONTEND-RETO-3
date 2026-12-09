import { randomUUID } from 'node:crypto';
import { TestBed } from '@angular/core/testing';
import { AdminService } from '../../models/admin.service';
import { AdminOrderFormComponent } from './admin-order-form.component';

it('registra un pedido válido para el cliente seleccionado y reutiliza la clave al reintentar', async () => {
  if (!crypto.randomUUID) Object.defineProperty(crypto, 'randomUUID', { value: randomUUID });
  const registerOrder = jest.fn().mockRejectedValueOnce(new Error('Intenta nuevamente.')).mockResolvedValueOnce({ id: 'VIO123' });
  TestBed.configureTestingModule({ providers: [{ provide: AdminService, useValue: {
    registerOrder,
    listOrderCustomers: async () => [{ id: '0000000001', nombre: 'Ana', apellido: 'Prueba' }],
    getAdminProducts: async () => [{ id: 'PRD1', estado: 'A', cantidadFabricable: 2, precio: 30 }]
  } }] });
  const form = TestBed.runInInjectionContext(() => new AdminOrderFormComponent());
  const registered = jest.spyOn(form.registered, 'emit');
  form.open.set(true);
  await form.loadOptions();
  form.selectCustomer('0000000001');
  form.lines[0] = { productoId: 'PRD1', cantidad: 3, mensaje: ' Felicitaciones ' };
  await form.submit();
  expect(registerOrder).not.toHaveBeenCalled();

  form.lines[0].cantidad = 2;
  await form.submit();
  expect(form.open()).toBe(true);
  expect(form.saveError()).toBe('Intenta nuevamente.');
  const [input, key] = registerOrder.mock.calls[0];
  expect(input).toEqual(expect.objectContaining({ clienteId: '0000000001',
    entrega: { tipo: 'RETIRO', fechaProgramada: form.today },
    items: [{ productoId: 'PRD1', cantidad: 2, mensaje: 'Felicitaciones' }]
  }));
  await form.submit();
  expect(registerOrder).toHaveBeenLastCalledWith(input, key);
  expect(registered).toHaveBeenCalledWith({ id: 'VIO123' });
  expect(form.open()).toBe(false);
});
