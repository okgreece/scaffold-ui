import {Component, input, Input, OnInit, signal} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormField, MatInput, MatLabel } from '@angular/material/input';
import {AsyncPipe, NgIf} from '@angular/common';
import { MatAutocomplete, MatAutocompleteTrigger, MatOption } from '@angular/material/autocomplete';
import { debounceTime, distinctUntilChanged, map, Observable, of, switchMap, tap } from 'rxjs';
import {ApplicableProperty, EntityService} from '../../entity/entity.service';
import { toSignal } from '@angular/core/rxjs-interop';
import {BasePropertyComponent} from '../base/base-property.component';
import {QualifierComponent} from '../qualifier/qualifier.component';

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
    NgIf,
    QualifierComponent,
  ],
  templateUrl: './wikibase-item-property.component.html',
  styleUrl: './wikibase-item-property.component.css'
})
export class WikibaseItemPropertyComponent extends BasePropertyComponent implements OnInit {
  private entityLabels = signal(new Map<string, string>());
  filteredOptions$: Observable<any[]> | undefined;




  constructor(private entityService: EntityService) {
    super();
  }

  ngOnInit(): void {
    this.initializeQualifiers();

    // Initialize with default if provided first
    if (this.config().default && this.config().defaultLabel && this.config().defaultEntity) {
      const labels = new Map(this.entityLabels());
      labels.set(this.config().defaultEntity!, this.config().defaultLabel!);
      this.entityLabels.set(labels);

      if (this.control) {
        this.control.setValue(this.config().defaultEntity, { emitEvent: false });
      }
    }

    this.filteredOptions$ = this.control.valueChanges.pipe(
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
      if (entity.label) {

        labels.set(entity.id, entity.label);
      }
    });
    this.entityLabels.set(labels);
  }

  protected readonly Object = Object;
}
