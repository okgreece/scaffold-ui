import {Component, Input, OnInit} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {NgIf} from '@angular/common';
import {BasePropertyComponent} from '../base/base-property.component';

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
export class StringPropertyComponent extends BasePropertyComponent
   implements OnInit
{

  ngOnInit(): void {
    if(!!this.control &&
      this.config.default !== '_')
      this.control?.setValue(this.config.default);

  }




}
