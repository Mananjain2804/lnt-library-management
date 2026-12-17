import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

/**
 * Field-level validation message for one form control.
 * Angular 22 components are OnPush by default, so reading control.invalid/touched in the template
 * never re-renders. The control's event stream (value, status, touched) is turned into a signal instead.
 */
@Component({
  selector: 'app-field-error',
  template: `@if (message(); as text) { <div class="invalid-feedback d-block">{{ text }}</div> }`
})
export class FieldError {
  control = input.required<AbstractControl>();
  serverError = input('');
  patternMessage = input('Enter a valid value.');
  private changed = toSignal(toObservable(this.control).pipe(switchMap(c => c.events.pipe(startWith(null)))));

  message = computed(() => {
    this.changed(); // re-evaluate on every control event
    const control = this.control();
    if (this.serverError()) return this.serverError(); // a 400 from the API shows even when client checks passed
    if (!control.invalid || !(control.touched || control.dirty)) return '';
    if (control.hasError('required')) return 'This field is required.';
    if (control.hasError('email')) return 'Enter a valid email address.';
    if (control.hasError('minlength')) return `Minimum length is ${control.errors?.['minlength'].requiredLength}.`;
    if (control.hasError('maxlength')) return `Maximum length is ${control.errors?.['maxlength'].requiredLength}.`;
    if (control.hasError('pattern')) return this.patternMessage();
    if (control.hasError('min')) return `Minimum value is ${control.errors?.['min'].min}.`;
    if (control.hasError('max')) return `Maximum value is ${control.errors?.['max'].max}.`;
    if (control.hasError('futureDate')) return 'Date cannot be in the future.';
    if (control.hasError('beforeToday')) return 'Date cannot be before today.';
    return 'Invalid value.';
  });
}
