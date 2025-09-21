import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {MatFormFieldModule, MatHint} from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { QualifierComponent } from '../qualifier/qualifier.component';
import { BasePropertyComponent } from '../base/base-property.component';

@Component({
  selector: 'app-edtf-property',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatHint,
    QualifierComponent
  ],
  templateUrl: 'edtf-property.component.html',
  styleUrl: 'edtf-property.component.css',
})
export class EdtfPropertyComponent extends BasePropertyComponent {
  override ngOnInit(): void {
    super.ngOnInit();
    this.initializeQualifiers();

    if (!!this.control) {
      const defaultValue = this.config().default;
      this.control.setValue(defaultValue);

    }
  }
}
