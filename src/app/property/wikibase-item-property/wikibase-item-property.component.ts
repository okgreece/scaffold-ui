import {Component, OnDestroy, OnInit, signal} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {MatFormField, MatHint, MatInput, MatLabel} from '@angular/material/input';
import {AsyncPipe} from '@angular/common';
import {
  MatAutocomplete,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
  MatOption
} from '@angular/material/autocomplete';
import {
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  switchMap,
  takeUntil,
  tap
} from 'rxjs';
import {EntityService} from '../../entity/entity.service';
import {BasePropertyComponent} from '../base/base-property.component';
import {QualifierComponent} from '../qualifier/qualifier.component';
import {DisplayLabelPipe} from './pipes/display-label.pipe';

@Component({
  selector: 'app-wikibase-item-property',
  imports: [
    ReactiveFormsModule,
    MatInput,
    MatLabel,
    MatFormField,
    MatAutocompleteTrigger,
    MatAutocomplete,
    MatOption,
    AsyncPipe,
    QualifierComponent,
    DisplayLabelPipe,
    MatHint,
  ],
  templateUrl: './wikibase-item-property.component.html',
  styleUrl: './wikibase-item-property.component.css'
})
export class WikibaseItemPropertyComponent extends BasePropertyComponent implements OnInit, OnDestroy {
  private entityLabels = signal(new Map<string, string>());
  filteredOptions$: Observable<any[]> | undefined;

  constructor(private entityService: EntityService) {
    super();
  }
  optionSelected(event: MatAutocompleteSelectedEvent): void {
    // Set the selected value to the form control
    // Ensure the control always stores a bare Q-ID regardless of option value shape.
    const raw = event.option.value;
    const id = this.normalizeToId(raw);
    this.control.setValue(id);

    // Force close the panel
    event.option.deselect();
  }

  override ngOnInit(): void {
    super.ngOnInit();
    this.initializeQualifiers();

    // Initialize with default if provided first
    if (this.config().default && this.config().defaultLabel && this.config().defaultEntity) {
      const labels = new Map(this.entityLabels());
      labels.set(this.config().defaultEntity!, this.config().defaultLabel!);
      this.entityLabels.set(labels);

      if (this.control) {
        // Ensure we store a Q-ID
        this.control.setValue(this.normalizeToId(this.config().defaultEntity), { emitEvent: false });
      }
    }

    // One-shot normalize of any existing value (covers defaults/programmatic patches before init)
    if (this.control) {
      const current = this.control.value;
      const id = this.normalizeToId(current);
      if (current !== id) {
        this.control.setValue(id, { emitEvent: false });
      }
    }

    // Coerce any incoming value changes to Q-ID form (handles pastes, programmatic patches, URIs, objects)
    this.control.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        const id = this.normalizeToId(value);
        if (value !== id) {
          this.control.setValue(id, { emitEvent: false });
        }

      });

    this.filteredOptions$ = this.control.valueChanges.pipe(
      takeUntil(this.destroy$),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string') {
          // If it's the initial state and we have a default entity
          if (!value && this.config().defaultEntity) {
            const defaultEntity = [{
              id: this.config().defaultEntity,
              labels: { en: this.config().defaultLabel }
            }];
            this.updateLabels(defaultEntity);
            return of(defaultEntity);
          }

          // Only search if we have 3 or more characters
          if (value && value.length >= 3) {
            return this.searchEntities(value).pipe(
              tap(results => this.updateLabels(results))
            );
          }
        }
        return of([]);
      })
    );

  }

  displayFn = (itemId: string): string => {
    if (!itemId) return '';
    return this.entityLabels().get(itemId) || itemId;
  }


  private searchEntities(query: string): Observable<any[]> {
    return this.entityService.searchEntities(query).pipe(
      map((results) => results.slice(0, 10))
    );
  }

  private updateLabels(entities: any[]): void {
    const labels = new Map(this.entityLabels());
    entities.forEach(entity => {
      if (entity.label || entity.labels?.en) {
        // Accept both shapes: { label: '…' } or { labels: { en: '…' } }
        const label = entity.label ?? entity.labels?.en;
        labels.set(entity.id, label);
      }
    });
    this.entityLabels.set(labels);
  }

  // Normalize any incoming value (URI/object/string) to a bare Q-ID
  private normalizeToId(value: unknown): string {
    if (value == null) return '';
    if (typeof value === 'string') {
      // If it's a URI, take the last path or fragment segment
      if (/^https?:\/\//i.test(value)) {
        const last = value.split(/[\/#]/).pop() || value;
        const q = last.match(/Q\d+/i)?.[0];
        return q ?? last;
      }
      // If it looks like a Q-ID already, return as-is
      const q = value.match(/Q\d+/i)?.[0];
      return q ?? value;
    }
    if (typeof value === 'object') {
      // Common shapes: { id: 'Q123' } or { uri: '.../Q123' } or { value: '...' }
      const anyVal = value as any;
      if (anyVal.id) return this.normalizeToId(anyVal.id);
      if (anyVal.uri) return this.normalizeToId(anyVal.uri);
      if (anyVal.value) return this.normalizeToId(anyVal.value);
    }
    return String(value);
  }

  protected readonly Object = Object;



}
