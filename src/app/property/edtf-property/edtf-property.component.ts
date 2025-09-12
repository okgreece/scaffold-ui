import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { NgIf } from '@angular/common';
import { QualifierComponent } from '../qualifier/qualifier.component';
import { BasePropertyComponent } from '../base/base-property.component';

@Component({
  selector: 'app-edtf-property',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    NgIf,
    QualifierComponent
  ],
  templateUrl: 'edtf-property.component.html',
  styleUrl: 'edtf-property.component.css',
})
export class EdtfPropertyComponent extends BasePropertyComponent {
  // Everything else is handled by the BasePropertyComponent
}
