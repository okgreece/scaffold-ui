import {Component, Input, forwardRef, effect, signal} from '@angular/core';
import { ControlValueAccessor, FormArray, FormBuilder, FormGroup, NG_VALUE_ACCESSOR, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {AsyncPipe, NgForOf, NgIf} from '@angular/common';
import {map, Observable, of, startWith, take} from 'rxjs';
import {ApiService, Language} from '../../api.service';
import {MatAutocomplete, MatAutocompleteTrigger, MatOption} from '@angular/material/autocomplete';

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
    NgIf,
    MatAutocomplete,
    MatOption,
    MatAutocompleteTrigger,
    AsyncPipe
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
  languages = signal<Language[]>([]);

  form: FormGroup;

  constructor(private fb: FormBuilder, private apiService: ApiService
  ) {
    this.form = this.fb.group({
      entries: this.fb.array([])

    });

    // Transform form values reactively
    effect(() => {
      const value = this.form.value;
      if (this.onChange && value?.entries) {
        const transformed = this.transformToOutput(value.entries);
        this.onChange(transformed);
      }
    });

    // Load languages once
    effect(() => {
      this.apiService.getLanguages().pipe(take(1)).subscribe(
        (langs: Language[]) => this.languages.set(langs)
      );
    });

  }

  get entriesFormArray(): FormArray {
    return this.form.get('entries') as FormArray;
  }
  getFilteredLanguages(index: number): Observable<Language[]> {
    const control = this.entriesFormArray.at(index)?.get('lang');
    if (!control) return of([]);

    return control.valueChanges.pipe(
      startWith(''),
      map(value => this._filterLanguages(value))
    );
  }
  private _filterLanguages(value: string): Language[] {
    const filterValue = (value || '').toLowerCase();
    return this.languages().filter(lang =>
      lang.bcp47.toLowerCase().includes(filterValue) ||
      lang.name.toLowerCase().includes(filterValue)
    );
  }

  displayLanguage(language: Language | string): string {
    if (!language) return '';
    if (typeof language === 'string') return language;
    return `${language.name} (${language.bcp47})`;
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
