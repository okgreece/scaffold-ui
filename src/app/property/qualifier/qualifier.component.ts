import {Component, Input, OnInit, inject, OnDestroy} from '@angular/core';
import {FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import {JsonPipe, KeyValuePipe, NgComponentOutlet, NgForOf, NgIf} from '@angular/common';
import { ApplicableProperty, QualifierProperty } from '../../entity/entity.service';
import {PROPERTY_COMPONENTS} from '../property-components';
import {Subject, takeUntil} from 'rxjs';

@Component({
  selector: 'app-qualifier',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    NgForOf,
    NgComponentOutlet,
    NgIf,
    KeyValuePipe,
  ],
  template: `
    <ng-container *ngIf="qualifierGroups.size > 0">
      <div class="ml-8 mt-2 border-l-2 border-gray-200 pl-4">
        <div *ngFor="let group of qualifierGroups | keyvalue" class="mb-4">
          <div class="text-sm font-medium mb-2">{{group.value.label}}</div>
          <div *ngFor="let control of group.value.formArray.controls; let i = index"
               class="flex items-center gap-2 mb-2 p-2 bg-gray-50 rounded">
            <div class="flex-1">
              <ng-container *ngComponentOutlet="componentMap[group.value.propertyType];
                                              injector: hostInjector;
                                              inputs: {
                                                config: getQualifierConfig(group.value),
                                                formGroup: control
                                              }">
              </ng-container>
            </div>

            <span *ngIf="group.value.formArray.controls.length > 1"
                  class="text-xs text-gray-500">
              {{i + 1}}
            </span>
          </div>

        </div>
      </div>
    </ng-container>
  `
})
export class QualifierComponent implements OnInit, OnDestroy{
  @Input() qualifierForm!: FormGroup;
  @Input() propertyConfig!: ApplicableProperty;
  readonly componentMap = PROPERTY_COMPONENTS;
  @Input() hostInjector: any;

  qualifierGroups = new Map<string, {
    label: string;
    propertyType: string;
    default?: string;
    defaultEntity?: string;
    defaultLabel?: string;
    formArray: FormArray<FormGroup>;
  }>();

  private fb = inject(FormBuilder);
  private destroy$ = new Subject<void>();

  ngOnInit() {
    console.log('QualifierComponent ngOnInit');
    this.initializeQualifierGroups();

    // Add debugging for form changes
    setTimeout(() => {
      this.qualifierGroups.forEach((group, entity) => {
        console.log(`Subscribing to FormArray changes for ${entity}`);
        const subscription = group.formArray.valueChanges
          .pipe(takeUntil(this.destroy$))
          .subscribe(values => {
          console.log(`FormArray ${entity} values changed:`, values);
        });
      });
    }, 100);
  }

  private initializeQualifierGroups() {
    // Group qualifiers by entity
    const entityGroups = new Map<string, any[]>();

    this.propertyConfig.qualifiers?.forEach(qualifier => {
      if (!entityGroups.has(qualifier.entity)) {
        entityGroups.set(qualifier.entity, []);
      }
      entityGroups.get(qualifier.entity)?.push(qualifier);
    });

    // Create FormArrays for each group
    entityGroups.forEach((qualifiers, entity) => {
      const formArray = this.fb.array<FormGroup>([]);

      // Attach the FormArray to the parent form so changes propagate
      this.qualifierForm.addControl(entity, formArray);

      qualifiers.forEach(qualifier => {
        // Create a FormGroup per qualifier item; child component will bind to 'value'
        const itemGroup = this.fb.group({
          value: this.fb.control(qualifier.default || '', qualifier.required ? [Validators.required] : [])
        });
        formArray.push(itemGroup);
      });

      this.qualifierGroups.set(entity, {
        label: qualifiers[0].label,
        propertyType: qualifiers[0].propertyType,
        defaultEntity: qualifiers[0].defaultEntity,
        defaultLabel: qualifiers[0].defaultLabel,
        default: qualifiers[0].default,
        formArray
      });
    });
  }

  getQualifierConfig(group: any) {
    return {
      ...group,
      entity: 'value'
    };
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();

  }

}

