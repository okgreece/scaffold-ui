import {Component, Input, OnInit} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {NgIf} from '@angular/common';
import {BasePropertyComponent} from '../base/base-property.component';
import {QualifierComponent} from '../qualifier/qualifier.component';

@Component({
  selector: 'app-string-property',
  imports: [
    ReactiveFormsModule,
    MatInput,
    MatLabel,
    MatFormField,
    NgIf,
    QualifierComponent
  ],
  templateUrl: './string-property.component.html',
  styleUrl: './string-property.component.css'
})
export class StringPropertyComponent extends BasePropertyComponent
   implements OnInit
{

  override ngOnInit(): void {
    super.ngOnInit();
    this.initializeQualifiers();

    if (!!this.control) {
      const defaultValue = this.config().default;
      // Only set value if default is not "_" and not empty
      if (defaultValue && defaultValue !== '_') {
        this.control.setValue(defaultValue);
      } else {
        this.control.setValue(''); // Set empty string instead of "_"
      }
    }
  }




}
