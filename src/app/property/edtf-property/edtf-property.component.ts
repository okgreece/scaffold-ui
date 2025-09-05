import { Component, inject, Injector, OnInit } from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { NgIf } from '@angular/common';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
import { QualifierComponent } from '../qualifier/qualifier.component';
import { StringPropertyComponent } from '../string-property/string-property.component';
import { WikibaseItemPropertyComponent } from '../wikibase-item-property/wikibase-item-property.component';
import { BasePropertyComponent } from '../base/base-property.component';
import {GenericProperty} from '../../entity/entity.service';

@Component({
  selector: 'app-edtf-property',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule,
    NgIf,
    NgxMatTimepickerModule,
    QualifierComponent
  ],
  templateUrl: 'edtf-property.component.html',
  styleUrl: 'edtf-property.component.css',
})
export class EdtfPropertyComponent extends BasePropertyComponent implements OnInit {
  edtfForm: FormGroup;
  qualifierForm: FormGroup;
  hostInjector = inject(Injector);

  componentMap: Record<string, any> = {
    String: StringPropertyComponent,
    WikibaseItem: WikibaseItemPropertyComponent,
    Edtf: EdtfPropertyComponent
  };

  constructor(private fb: FormBuilder) {
    super();
    this.edtfForm = this.fb.group({
      date: [''],
      time: ['']
    });
    this.qualifierForm = this.fb.group({});
  }

  ngOnInit() {

    // Do NOT rebuild claims here; the parent already gives us the statement FormGroup.
    // Ensure the statement group has value + qualifiers and reuse its qualifiers group.
    if (!this.formGroup.get('value')) {
      this.formGroup.addControl('value', this.fb.control(''));
    }
    let qualifiersGroup = this.formGroup.get('qualifiers') as FormGroup | null;
    if (!qualifiersGroup) {
      qualifiersGroup = this.fb.group({});
      this.formGroup.addControl('qualifiers', qualifiersGroup);
    }
    this.qualifierForm = qualifiersGroup;

    // Keep structured 'value' in sync with edtfForm
    this.edtfForm.valueChanges.subscribe(() => {
      this.updateStructuredValue();
    });


  }



  private updateStructuredValue() {
    const date = this.edtfForm.value.date ? new Date(this.edtfForm.value.date) : null;
    const time = this.edtfForm.value.time;

    let edtfValue = '';
    if (date) {
      edtfValue = date.toISOString().split('T')[0];
      if (time) {
        edtfValue += `T${time}`;
      }
    }

    // Update the statement value directly on the provided statement FormGroup
    const valueControl = this.formGroup.get('value');
    valueControl?.setValue(edtfValue, { emitEvent: false });
  }


  override get control() {
    return this.formGroup.get('value') as FormControl;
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
