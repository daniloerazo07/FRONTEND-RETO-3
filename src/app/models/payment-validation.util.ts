import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const cardNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const digits = String(control.value ?? '').replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(digits)) return { cardNumber: true };

  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0 ? null : { cardNumber: true };
};

export const cardExpiryValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(control.value ?? ''));
  if (!match) return { cardExpiry: true };

  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  return year > now.getFullYear() || year === now.getFullYear() && month >= now.getMonth() + 1
    ? null
    : { cardExpiry: true };
};
