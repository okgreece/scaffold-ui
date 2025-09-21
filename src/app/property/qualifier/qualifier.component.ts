import {Component, Input, OnInit, inject, OnDestroy} from '@angular/core';
import {FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import {NgComponentOutlet} from '@angular/common';
import { ApplicableProperty } from '../../entity/entity.service';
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
    NgComponentOutlet,
  ],
  templateUrl: './qualifier.component.html',
  styleUrl: './qualifier.component.css',
})
export class QualifierComponent implements OnInit, OnDestroy{
  @Input() qualifierForm!: FormGroup;
  @Input() propertyConfig!: ApplicableProperty;
  readonly componentMap = PROPERTY_COMPONENTS;
  @Input() hostInjector: any;

  // Modified to store original qualifier references
  qualifierGroups = new Map<string, {
    formArray: FormArray<FormGroup>;
    qualifiers: any[]; // Store the original qualifiers for reference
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
        group.formArray.valueChanges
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

      // Store the form array and original qualifiers array
      this.qualifierGroups.set(entity, {
        formArray,
        qualifiers // Keep all original qualifiers to reference their individual properties
      });
    });
  }

  getQualifierConfig(group: any, index: number) {
    // Get the specific qualifier configuration for this index
    const qualifier = group.qualifiers[index];

    return {
      label: qualifier.label,
      propertyType: qualifier.propertyType,
      default: qualifier.default,
      defaultEntity: qualifier.defaultEntity,
      defaultLabel: qualifier.defaultLabel,
      entity: 'value'
    };
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
  mapToKeyValue(map: Map<any, any>) {
    return Array.from(map.entries()).map(([key, value]) => ({ key, value }));
  }

}

