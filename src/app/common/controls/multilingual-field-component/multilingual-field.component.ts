import { Component, Input, forwardRef } from '@angular/core';
import { ControlValueAccessor, FormArray, FormBuilder, FormGroup, NG_VALUE_ACCESSOR, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NgForOf, NgIf } from '@angular/common';

@Component({
  selector: 'app-multilingual-field',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    NgForOf,
    NgIf
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultilingualFieldComponent),
      multi: true
    }
  ],
  templateUrl: './multilingual-field.component.html',
  styleUrl: './multilingual-field.component.css'
})
export class MultilingualFieldComponent implements ControlValueAccessor {
  @Input() fieldLabel = 'Label'; // Can be 'Label', 'Description', or 'Alias'
  @Input() defaultLanguage = 'en';

  form: FormGroup;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      entries: this.fb.array([])
    });

    // Listen to form changes and propagate them
    this.form.valueChanges.subscribe(value => {
      if (this.onChange) {
        // Transform to the required format
        const transformed = this.transformToOutput(value.entries);
        this.onChange(transformed);
      }
    });
  }

  get entriesFormArray(): FormArray {
    return this.form.get('entries') as FormArray;
  }

  private createEntryFormGroup(lang: string) {
    return this.fb.group({
      lang: [lang, Validators.required],
      value: ['', Validators.required]
    });
  }

  // Transform form data to the required Wikibase format
  private transformToOutput(entries: any[]): Record<string, string> {
    const result: Record<string, string> = {};
    entries.forEach(entry => {
      if (entry.lang && entry.value) {
        result[entry.lang] =  entry.value ;
      }
    });
    return result;
  }

  // Transform Wikibase format to form data
  private transformFromInput(value: Record<string, { value: string }> | null): any[] {
    if (!value) return [];
    return Object.entries(value).map(([lang, data]) => ({
      lang,
      value: data.value
    }));
  }

  addEntry() {
    this.entriesFormArray.push(this.createEntryFormGroup(''));
  }

  removeEntry(index: number) {
    if (index !== 0) {
      this.entriesFormArray.removeAt(index);
    }
  }

  // ControlValueAccessor implementation
  onChange: any = () => {};
  onTouched: any = () => {};

  writeValue(value: any): void {
    const entries = this.transformFromInput(value);

    // Clear existing entries
    while (this.entriesFormArray.length) {
      this.entriesFormArray.removeAt(0);
    }

    // If no entries provided, add a default language
    if (entries.length === 0) {
      this.entriesFormArray.push(this.createEntryFormGroup(this.defaultLanguage));
    } else {
      // Add all entries
      entries.forEach(entry => {
        this.entriesFormArray.push(this.createEntryFormGroup(entry.lang));
        const lastIndex = this.entriesFormArray.length - 1;
        this.entriesFormArray.at(lastIndex).patchValue(entry);
      });
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.form.disable();
    } else {
      this.form.enable();
    }
  }
}
