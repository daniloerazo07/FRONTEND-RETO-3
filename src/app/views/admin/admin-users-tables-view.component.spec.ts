import { AdminUsersTablesViewComponent } from './admin-users-tables-view.component';

describe('AdminUsersTablesViewComponent record filters', () => {
  it('filters users by selected role and state after search', () => {
    const component = new AdminUsersTablesViewComponent();
    component.users = [{
      id: '1000000001',
      nombre: 'Ana',
      apellido: 'Flores',
      correo: 'ana@example.com',
      telefono: null,
      estado: 'ACTIVO',
      roles: ['EMP'],
      rol: 'user'
    }, {
      id: '1000000002',
      nombre: 'Luis',
      apellido: 'Rosas',
      correo: 'luis@example.com',
      telefono: null,
      estado: 'INACTIVO',
      roles: ['CLI'],
      rol: 'user'
    }];
    component.userFilterDraft.rol = 'EMP';
    component.userFilterDraft.estado = 'ACTIVO';

    expect(component.filteredUsers()).toHaveLength(2);
    component.applyUserFilter();

    expect(component.filteredUsers().map(user => user.id)).toEqual(['1000000001']);
  });

  it('narrows destination selection from province to city', () => {
    const component = new AdminUsersTablesViewComponent();
    component.destinations = {
      Pichincha: ['Quito', 'Cayambe'],
      Guayas: ['Guayaquil']
    };
    component.cityFilterDraft.provincia = 'Pichincha';
    component.cityFilterDraft.ciudad = 'Quito';
    component.applyCityFilter();

    expect(component.filteredDestinations()).toEqual([{ province: 'Pichincha', cities: ['Quito'] }]);
  });
});
