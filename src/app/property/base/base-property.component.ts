import { FormControl, FormGroup } from '@angular/forms';
import {Component, Input} from '@angular/core';

@Component({
  template: '',
})
export abstract class BasePropertyComponent {
  @Input() config!: any;
  @Input() formGroup!: FormGroup;

  get control(): FormControl {
    if (!this.formGroup || !this.config?.entity) {
      throw new Error('FormGroup or config.entity is not properly initialized');
    }

    // Check if this is a qualifier (has direct 'value' control)
    if (this.formGroup.get('value')) {
      return this.formGroup.get('value') as FormControl;
    }

    // Otherwise, it's a main property (look in claims)
    const claims = this.formGroup.get('claims');
    if (!claims) {
      throw new Error('Claims formGroup not found');
    }
    return claims.get(this.config.entity) as FormControl;
  }
  protected updateValue(value: any) {
    if (this.control) {
      this.control.setValue(value);
      this.control.markAsTouched();
    }
  }

}
