import { Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    @if (open()) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">
        <div class="modal-dialog modal-dialog-centered"><div class="modal-content">
          <div class="modal-header"><h5 class="modal-title" id="confirmTitle">{{ title() }}</h5><button type="button" class="btn-close" aria-label="Close" (click)="close(false)"></button></div>
          <div class="modal-body"><p>{{ message() }}</p>@if (checkboxLabel()) { <div class="form-check"><input #box id="confirmCheck" class="form-check-input" type="checkbox" [checked]="checked()" (change)="checked.set(box.checked)"><label class="form-check-label" for="confirmCheck">{{ checkboxLabel() }}</label></div> }</div>
          <div class="modal-footer"><button type="button" class="btn btn-outline-secondary" (click)="close(false)">Cancel</button><button type="button" class="btn btn-danger" (click)="close(true)">Confirm</button></div>
        </div></div>
      </div>
    }`
})
export class ConfirmDialog {
  open = input(false);
  title = input('Confirm action');
  message = input('');
  checkboxLabel = input('');
  confirm = output<boolean>();
  cancel = output<void>();
  checked = signal(false);

  /** Resets the checkbox on every close, so "Returned damaged" never carries over to the next loan. */
  close(confirmed: boolean) {
    const checked = this.checked();
    this.checked.set(false);
    if (confirmed) this.confirm.emit(checked);
    else this.cancel.emit();
  }
}
