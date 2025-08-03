import {Component, Input, OnInit} from '@angular/core';
import {FormControl, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {AsyncPipe, NgForOf, NgIf} from '@angular/common';
import {MatAutocomplete, MatAutocompleteTrigger, MatOption} from '@angular/material/autocomplete';
import {debounceTime, distinctUntilChanged, map, Observable, switchMap, tap} from 'rxjs';
import {EntityService} from '../../entity/entity.service';

@Component({
  selector: 'app-wikibase-item-property',
  imports: [
    ReactiveFormsModule,
    MatInput,
    MatLabel,
    MatFormField,
    NgIf,
    MatAutocompleteTrigger,
    MatAutocomplete,
    MatOption,
    AsyncPipe,
    NgForOf,
  ],
  templateUrl: './wikibase-item-property.component.html',
  styleUrl: './wikibase-item-property.component.css'
})
export class WikibaseItemPropertyComponent implements OnInit
{
  private entityLabels = new Map<string, string>();
  labelLoading = new Set<string>();

  displayFn = (itemId: string): string => {
    if (!itemId) return '';

    // If we don't have the label yet and aren't already loading it
    if (!this.entityLabels.has(itemId) && !this.labelLoading.has(itemId)) {
      this.labelLoading.add(itemId);

      this.entityService.getEntity(itemId).subscribe({
        next: (entity) => {
          if (entity?.labels?.en) {
            this.entityLabels.set(itemId, entity.labels.en);
            this.labelLoading.delete(itemId);
            // Force the input to update its display value
            this.control.updateValueAndValidity();
          }
        },
        error: () => {
          this.labelLoading.delete(itemId);
        }
      });
    }

    // Return the cached label if we have it, otherwise the ID
    return this.entityLabels.get(itemId) || itemId;
  }

  ngOnInit(): void {
    this.filteredOptions$ = this.control.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      switchMap(value => {
        if (typeof value === 'string' && value) {
          return this.searchEntities(value).pipe(
            tap(results => {
              // Store labels from search results
              results.forEach(entity => {
                if (entity.labels?.en) {
                  this.entityLabels.set(entity.id, entity.labels.en);
                }
              });
            })
          );
        }
        return [];
      })
    );

    if (this.config.default && this.config.defaultLabel && this.config.defaultEntity) {
      // Store the default label
      this.entityLabels.set(this.config.default, this.config.defaultLabel);
      // Set the default value in the control
      if (this.control && !!this.config.defaultEntity) {
        this.control.setValue(this.config.defaultEntity);
      }
    }

  }
  get control(): FormControl {
    const claims = this.formGroup?.get('claims');
    if (!claims || !this.config?.entity) {
      throw new Error('FormGroup or config.entity is not properly initialized');
    }
    return claims.get(this.config.entity) as FormControl;
  }


  constructor(private entityService: EntityService) {
    // Initialize the filteredOptions$ stream

  }




  private searchEntities(query: string): Observable<any[]> {
    return this.entityService.searchEntities(query).pipe(
      map((results) => results.slice(0, 10)) // Limit to 10 results
    );
  }

  filteredOptions$: Observable<any[]> | undefined;

  @Input() config!: any; // Configuration passed dynamically
  @Input() formGroup!: FormGroup; // FormGroup for binding

  protected readonly Object = Object;
}
