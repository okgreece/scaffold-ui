import {Component, inject, Injector, OnDestroy, OnInit} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { NgIf } from '@angular/common';
import { NgxMatTimepickerModule } from 'ngx-mat-timepicker';
import { QualifierComponent } from '../qualifier/qualifier.component';
import { BasePropertyComponent } from '../base/base-property.component';
import {Subject, Subscription, takeUntil} from 'rxjs';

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
export class DateTimePropertyComponent extends BasePropertyComponent implements OnInit, OnDestroy {
  dateTimeForm: FormGroup;

  constructor() {
    super();
    this.dateTimeForm = this.fb.group({
      date: [''],
      time: ['']
    });
  }
  private destroy$ = new Subject<void>();

  override ngOnDestroy() {
    super.ngOnDestroy();
    this.destroy$.next();
    this.destroy$.complete();

  }

  override ngOnInit() {
    super.ngOnInit();
    this.initializeQualifiers();
    const defaultValue = this.formGroup().get('value')?.value;
    if (defaultValue) {
      // Split the ISO string into date and time parts
      const [datePart, timePart] = defaultValue.split('T');

      // Set the date
      this.dateTimeForm.patchValue({
        date: datePart ? new Date(datePart) : null,
        time: timePart || null
      }, { emitEvent: false });
    }

    this.dateTimeForm.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
      this.updateStructuredValue();
    });
  }

  private updateStructuredValue() {
    const date = this.dateTimeForm.value.date ? new Date(this.dateTimeForm.value.date) : null;
    const time = this.dateTimeForm.value.time;

    let dateTimeValue = '';
    if (date) {
      dateTimeValue = date.toISOString().split('T')[0];
      if (time) {
        dateTimeValue += `T${time}`;
      }
    }

    // Update the statement value directly on the provided statement FormGroup
    const valueControl = this.formGroup().get('value');
    valueControl?.setValue(dateTimeValue, { emitEvent: false });
  }
}
