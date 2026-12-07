import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const cardNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const digits = String(control.value ?? '').replace(/\s+/g, '');
  if (!/^\d{13,19}$/.test(digits)) return { cardNumber: true };

  let ascending = 1;
  let descending = 1;
  for (let index = 1; index < digits.length; index += 1) {
    const difference = Number(digits[index]) - Number(digits[index - 1]);
    ascending = difference === 1 ? ascending + 1 : 1;
    descending = difference === -1 ? descending + 1 : 1;
    if (ascending >= 6 || descending >= 6) return { cardSequence: true };
  }
  return null;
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
