import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { FieldError } from './field-error';

@Component({
  imports: [FieldError],
  template: `<app-field-error [control]="control" [serverError]="serverError()" />`,
})
class Host {
  control = new FormControl('', Validators.required);
  serverError = signal('');
}

describe('FieldError', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const text = async () => {
      await fixture.whenStable();
      return (fixture.nativeElement as HTMLElement).textContent?.trim() ?? '';
    };
    return { host: fixture.componentInstance, text };
  }

  // Regression: under Angular 22's OnPush default the message never appeared after the control changed.
  it('appears once the control is touched and clears when fixed', async () => {
    const { host, text } = await render();
    expect(await text()).toBe('');
    host.control.markAsTouched();
    expect(await text()).toBe('This field is required.');
    host.control.setValue('ok');
    expect(await text()).toBe('');
  });

  it('shows a server error even when client-side validation passes', async () => {
    const { host, text } = await render();
    host.control.setValue('9800');
    host.serverError.set('Phone must be 10 digits');
    expect(await text()).toBe('Phone must be 10 digits');
  });
});
