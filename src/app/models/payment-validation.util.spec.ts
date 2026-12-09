import { FormControl } from '@angular/forms';
import {
  cardCvvValidator,
  cardExpiryValidator,
  cardNumberValidator,
  formatCardCvvValue,
  formatCardNumberValue
} from './payment-validation.util';

describe('validadores del pago de demostración', () => {
  it('formatea la tarjeta en grupos de cuatro y limita el CVV a tres dígitos', () => {
    expect(formatCardNumberValue('0123456789012345')).toBe('0123 4567 8901 2345');
    expect(formatCardNumberValue('1234 5678 9012 3456 7890')).toBe('1234 5678 9012 3456');
    expect(formatCardNumberValue('0000 0000 0000 000m')).toBeNull();
    expect(formatCardCvvValue('a1 2b34')).toBeNull();
    expect(formatCardCvvValue('123m')).toBeNull();
    expect(cardCvvValidator(new FormControl('123'))).toBeNull();
    expect(cardCvvValidator(new FormControl('1234'))).toEqual({ cardCvv: true });
  });

  it('acepta números ficticios, incluidos ceros, y rechaza secuencias consecutivas', () => {
    expect(cardNumberValidator(new FormControl('4242 4242 4242 4242'))).toBeNull();
    expect(cardNumberValidator(new FormControl('0000 0000 0000 0000'))).toBeNull();
    expect(cardNumberValidator(new FormControl('0000 0000 0000 00000'))).toEqual({ cardNumber: true });
    expect(cardNumberValidator(new FormControl('0000 0000 0000 000m'))).toEqual({ cardNumber: true });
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
