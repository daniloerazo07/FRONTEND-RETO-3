import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function formatCardNumberValue(value: string): string | null {
  if (!/^[\d\s]*$/.test(value)) return null;
  const digits = value.replace(/\s/g, '').slice(0, 16);
  return digits.match(/.{1,4}/g)?.join(' ') ?? '';
}

export function formatCardCvvValue(value: string): string | null {
  if (!/^\d*$/.test(value)) return null;
  return value.slice(0, 3);
}

export const cardCvvValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  /^\d{3}$/.test(String(control.value ?? '')) ? null : { cardCvv: true };

export const cardNumberValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const digits = String(control.value ?? '').replace(/\s+/g, '');
  if (!/^\d{13,16}$/.test(digits)) return { cardNumber: true };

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
