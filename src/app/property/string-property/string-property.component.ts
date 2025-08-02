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
    if(!!this.control &&
      this.config.default !== '_')
      this.control?.setValue(this.config.default);

  }
  get control(): FormControl  {
    // Access through the claims FormGroup
    const claimsGroup = this.formGroup.get('claims')!;
debugger;
    return claimsGroup.get(this.config.entity) as FormControl;
  }


  @Input() config!: any; // Configuration passed dynamically
  @Input() formGroup!: FormGroup; // FormGroup for binding

}
