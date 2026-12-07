import { FormControl } from '@angular/forms';
import { cardExpiryValidator, cardNumberValidator } from './payment-validation.util';

describe('validadores del pago de demostración', () => {
  it('acepta números ficticios, incluidos ceros, y rechaza secuencias consecutivas', () => {
    expect(cardNumberValidator(new FormControl('4242 4242 4242 4242'))).toBeNull();
    expect(cardNumberValidator(new FormControl('0000 0000 0000 0000'))).toBeNull();
    expect(cardNumberValidator(new FormControl('1234567890123'))).toEqual({ cardSequence: true });
    expect(cardNumberValidator(new FormControl('4242'))).toEqual({ cardNumber: true });
  });

  it('acepta una expiración vigente MM/AA y rechaza fechas incorrectas o vencidas', () => {
    const now = new Date();
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const valid = `${String(nextMonth.getMonth() + 1).padStart(2, '0')}/${String(nextMonth.getFullYear()).slice(-2)}`;
    expect(cardExpiryValidator(new FormControl(valid))).toBeNull();
    expect(cardExpiryValidator(new FormControl('13/30'))).toEqual({ cardExpiry: true });
    expect(cardExpiryValidator(new FormControl('01/20'))).toEqual({ cardExpiry: true });
  });
});
