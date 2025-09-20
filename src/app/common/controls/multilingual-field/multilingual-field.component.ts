import {Component, forwardRef, Input, OnDestroy, signal} from '@angular/core';
import {
  ControlValueAccessor,
  FormArray,
  FormBuilder,
  FormGroup,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {AsyncPipe, NgForOf} from '@angular/common';
import {MatAutocomplete, MatAutocompleteTrigger, MatOption} from '@angular/material/autocomplete';
import {map, Observable, of, startWith, Subject, takeUntil} from 'rxjs';
import {take} from 'rxjs/operators';
import {ApiService} from '../../api.service';

interface Language {
  bcp47: string;
  name: string;
}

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
export class MultilingualFieldComponent implements ControlValueAccessor, OnDestroy {
  @Input() fieldLabel = 'Label';
  @Input() defaultLanguage = 'en';
  languages = signal<Language[]>([]);

  form: FormGroup;
  private destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private apiService: ApiService) {
    this.form = this.fb.group({
      entries: this.fb.array([])
    });

    // whenever the entries' array changes, push the new value to the parent
    const entriesSubscription =
      this.entriesFormArray.valueChanges
        .pipe(takeUntil(this.destroy$))
        .subscribe(entries => {
          this.onChange(this.transformToOutput(entries));
        });

    // load list of available languages
    this.apiService.getLanguages().pipe(
      take(1),
      takeUntil(this.destroy$)
    ).subscribe(
      langs => this.languages.set(langs)
    );
  }

  get entriesFormArray(): FormArray {
    return this.form.get('entries') as FormArray;
  }

  onLanguageSelected(event: any, index: number): void {
    const selectedLang = event.option.value;
    const control = this.entriesFormArray.at(index);
    control.patchValue({
      lang: selectedLang.bcp47
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getFilteredLanguages(index: number): Observable<Language[]> {
    const control = this.entriesFormArray.at(index)?.get('lang');
    if (!control) return of([]);

    return control.valueChanges.pipe(
      startWith(control.value),
      takeUntil(this.destroy$),
      map(value => {
        if (value === null || value === undefined) return this.languages();

        // Handle both string input and Language object
        const searchValue = typeof value === 'string' ? value : value?.bcp47 || '';
        const filterValue = searchValue.toLowerCase();

        return this.languages().filter(lang =>
          lang.bcp47.toLowerCase().includes(filterValue) ||
          lang.name.toLowerCase().includes(filterValue)
        );
      })
    );
  }

  private _filterLanguages(value: string): Language[] {
    if (!value) return this.languages();

    const filterValue = value.toLowerCase();
    return this.languages().filter(lang =>
      lang.bcp47.toLowerCase().includes(filterValue) ||
      lang.name.toLowerCase().includes(filterValue)
    );
  }

  displayLanguage = (language: Language | string | null): string => {
    if (!language) return '';
    if (typeof language === 'string') {
      const found = this.languages().find(l => l.bcp47 === language);
      return found ? `${found.name} (${found.bcp47})` : language;
    }
    return `${language.name} (${language.bcp47})`;
  }

  private createEntryFormGroup(lang: string) {
    return this.fb.group({
      lang: [lang, Validators.required],
      value: ['', Validators.required]
    });
  }

  private transformToOutput(entries: any[]): Record<string, string> {
    const result: Record<string, string> = {};
    entries.forEach(entry => {
      if (entry.lang && entry.value) {
        result[entry.lang] = entry.value;
      }
    });
    return result;
  }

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
  onChange: any = () => {
  };
  onTouched: any = () => {
  };

  writeValue(value: any): void {
    const entries = this.transformFromInput(value);

    while (this.entriesFormArray.length) {
      this.entriesFormArray.removeAt(0);
    }

    if (entries.length === 0) {
      this.entriesFormArray.push(this.createEntryFormGroup(this.defaultLanguage));
    } else {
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
