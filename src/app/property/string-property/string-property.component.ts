import {Component, Input, OnInit} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {NgIf} from '@angular/common';

@Component({
  selector: 'app-string-property',
  imports: [
    ReactiveFormsModule,
    MatInput,
    MatLabel,
    MatFormField,
    NgIf
  ],
  templateUrl: './string-property.component.html',
  styleUrl: './string-property.component.css'
})
export class StringPropertyComponent implements OnInit
{

  ngOnInit(): void {

  }
  get control(): FormControl {
    return this.formGroup.get(this.config.entity) as FormControl;
  }

  @Input() config!: any; // Configuration passed dynamically
  @Input() formGroup!: FormGroup; // FormGroup for binding

}
