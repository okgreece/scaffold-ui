import {Component, Input, inject, Injectable, input, InputSignal, Injector} from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ApplicableProperty } from '../../entity/entity.service';
import { StringPropertyComponent } from '../string-property/string-property.component';
import { WikibaseItemPropertyComponent } from '../wikibase-item-property/wikibase-item-property.component';
import { EdtfPropertyComponent } from '../edtf-property/edtf-property.component';


@Component({
  template: '',
  standalone: true
})
export abstract class BasePropertyComponent {
  config: InputSignal<ApplicableProperty> = input.required<ApplicableProperty>();
  formGroup: InputSignal<FormGroup<any>> = input.required<FormGroup>();


  protected fb = inject(FormBuilder);
  qualifierForm: FormGroup;
  hostInjector = inject(Injector);


  constructor() {
    this.qualifierForm = this.fb.group({});
  }

  get control(): FormControl {
    if (!this.formGroup || !this.config().entity) {
      throw new Error('FormGroup or config.entity is not properly initialized');
    }

    // Check if this is a qualifier (has direct 'value' control)
    if (this.formGroup().get('value')) {
      return this.formGroup().get('value') as FormControl;
    }

    // Otherwise, it's a main property (look in claims)
    const claims = this.formGroup().get('claims');
    if (!claims) {
      throw new Error('Claims formGroup not found');
    }
    return claims.get(this.config().entity) as FormControl;
  }

  protected updateValue(value: any) {
    if (this.control) {
      this.control.setValue(value);
      this.control.markAsTouched();
    }
  }

  protected initializeQualifiers() {
    if (!this.formGroup().get('value')) {
      this.formGroup().addControl('value', this.fb.control(''));
    }

    let qualifiersGroup = this.formGroup().get('qualifiers') as FormGroup | null;
    if (this.config().qualifiers && this.config().qualifiers!.length > 0) {
      if (!qualifiersGroup) {
        qualifiersGroup = this.fb.group({});
        this.formGroup().addControl('qualifiers', qualifiersGroup);
      }
      this.qualifierForm = qualifiersGroup;
    }
  }

  getQualifierFormGroup(qualifier: any): FormGroup {
    const control = this.qualifierForm.get(qualifier.entity);
    return this.fb.group({
      value: control
    });
  }

  getQualifierConfig(qualifier: any) {
    return {
      ...qualifier,
      entity: 'value'
    };
  }
}
