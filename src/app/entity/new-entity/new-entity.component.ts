import { Component, inject, Injector, OnDestroy, OnInit, signal} from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {ApplicableProperty, EntityService, Template} from '../entity.service';
import {filter, finalize, map, Observable, of, Subject, Subscription, switchMap, tap} from 'rxjs';
import {AsyncPipe, NgComponentOutlet,} from '@angular/common';
import {ActivatedRoute,} from '@angular/router';
import {catchError, take} from 'rxjs/operators';
import {MatError} from '@angular/material/input';
import {MatButton} from '@angular/material/button';
import {WikibaseEntity} from '../../model/wikibase-entity';
import {
  MultilingualFieldComponent
} from '../../common/controls/multilingual-field/multilingual-field.component';
import {MatSnackBar} from '@angular/material/snack-bar';
import {HtmlSnackbarComponent} from '../../common/controls/html-snackbar/html-snackbar.component';
import {PROPERTY_COMPONENTS} from '../../property/property-components';
import {API_CONFIG} from '../../app.config';
import {MatDivider} from '@angular/material/divider';

@Component({
  selector: 'app-template-application-new-entity',
  templateUrl: './new-entity.component.html',
  styleUrl: './new-entity.component.css',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    AsyncPipe,
    NgComponentOutlet,
    MatError,
    MatButton,
    MultilingualFieldComponent,

  ]
})
export class NewEntityComponent implements OnInit, OnDestroy{
  entityForm: FormGroup;
  entity: any = {}; // Object to bind the entity and its properties
  private submitSubject = new Subject<void>();
  submitResult$: Observable<any>;
  isSubmitting = false;
  templateId$!: Observable<string | null>; // Observable for the route parameter
  errorMessage: string | null = null; // To store error messages
  templateDetails$!: Observable<Template | null>; // Holds the result of template details
  readonly componentMap = PROPERTY_COMPONENTS;

  saving = signal(false);
  saveOperation$!: Observable<any>; // Add this property
  private propertyGroupsByOrder: FormGroup[] = [];
  private readonly apiConfig = inject(API_CONFIG);
  protected isFormReady: boolean = false;

  constructor(private fb: FormBuilder, private entityService: EntityService,
              private route: ActivatedRoute, private snackBar: MatSnackBar) {

    this.entityForm = this.fb.group({
      labels: [null],
      descriptions: [null],
      aliases: [null],
      claims: this.fb.group({})
    });
    this.submitResult$ = this.initSubmitResult();
  }







  ngOnDestroy(): void {
    this.submitSubject.complete();
    if (this.templateSubscription) {
      this.templateSubscription.unsubscribe();
    }

  }


  hostInjector = inject(Injector);
  loading = false;
  private templateSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.loadTemplateData();
  }

  private loadTemplateData() {
    this.loading = true;
    this.entityForm.disable();
    this.entityForm.reset();
    this.isFormReady = false;

    // Initialize the route-driven streams before using templateDetails$
    this.templateId$ = this.route.paramMap.pipe(
      map(params => params.get('templateId'))
    );

    this.templateDetails$ = this.templateId$.pipe(
      filter((id): id is string => !!id),
      switchMap(id =>
        this.entityService.getTemplateById(id).pipe(
          catchError(err => {
            this.errorMessage = err.message;
            this.isFormReady = false;
            return of(null);
          })
        )
      )
    );

    this.templateSubscription =
      this.templateDetails$.pipe(take(1)).subscribe(template => {
      if (template?.applicableProperties) {
        // Reset per-load state
        this.propertyGroupsByOrder = [];
        // Also reset the claims group to avoid leftovers between loads
        const claims = this.entityForm.get('claims') as FormGroup;
        Object.keys(claims.controls).forEach(k => claims.removeControl(k));

        this.addTemplateProperties(template.applicableProperties);
        this.loading = false;
        this.entityForm.enable();
        this.isFormReady = true;

      }
      else {
        this.loading = false;
        this.entityForm.enable();
        this.isFormReady = false; // Form is not ready if no template or properties
      }

      });
  }


  // Adds template properties dynamically to the form

  // Adds template properties dynamically to the form
  private addTemplateProperties(properties: ApplicableProperty[]): void {
    const claimsGroup = this.entityForm.get('claims') as FormGroup;

    // Ensure each property id holds a FormArray of statements
    const arraysByPid = new Map<string, FormArray<FormGroup>>();

    properties.forEach((property, idx) => {
      const pid = property.entity;
      if (!pid) {
        console.error('Invalid property detected', property);
        this.propertyGroupsByOrder[idx] = this.fb.group({ value: [''], qualifiers: this.fb.group({}) });
        return;
      }

      let arr = arraysByPid.get(pid);
      if (!arr) {
        arr = (claimsGroup.get(pid) as FormArray<FormGroup>) || this.fb.array<FormGroup>([]);
        if (!claimsGroup.get(pid)) {
          claimsGroup.addControl(pid, arr);
        }
        arraysByPid.set(pid, arr);
      }

      const statementGroup = this.fb.group({
        value: this.fb.control(property.default ? this.normalizeDefault(property) : '', property.required ? [Validators.required] : []),
        qualifiers: this.fb.group({})
      });

      arr.push(statementGroup);

      // Store by order index (stable)
      this.propertyGroupsByOrder[idx] = statementGroup;
    });
  }

  // Expose the mapped FormGroup by template order index
  getPropertyFormGroupByOrder(index: number): FormGroup {
    const group = this.propertyGroupsByOrder[index];
    if (!group) {
      // Always return a valid FormGroup to avoid breaking child components
      return this.fb.group({ value: [''], qualifiers: this.fb.group({}) });
    }
    return group;
  }


  onSubmit(): void {
  // Ensure the form is properly updated before submission
  this.forceUpdateFormValues();

  // Then trigger the submitSubject which will handle everything
  this.submitSubject.next();
}

/**
 * Forces all controls in the form to update their values
 * Handles string inputs and other types that might not be properly synced
 */
private forceUpdateFormValues(): void {
  // First ensure the form is enabled
  this.entityForm.enable();

  // Update all top-level controls
  this.updateAllControls();

  // Get all actual DOM input elements and force them to dispatch change events
  setTimeout(() => {
    const inputElements = document.querySelectorAll('input');
    inputElements.forEach(input => {
      // Create and dispatch events to ensure Angular picks up the latest values
      const event = new Event('input', { bubbles: true });
      input.dispatchEvent(event);

      const blurEvent = new Event('blur', { bubbles: true });
      input.dispatchEvent(blurEvent);
    });
  }, 0);

  // After forcing DOM events, update the form values again
  setTimeout(() => {
    this.updateAllControls();
  }, 10);
}

/**
 * Updates all form controls to ensure their values are current
 */
private updateAllControls(): void {
  // Force update on the main form controls
  Object.keys(this.entityForm.controls).forEach(key => {
    const control = this.entityForm.get(key);
    if (control) {
      control.markAsDirty();
      control.updateValueAndValidity({ onlySelf: false, emitEvent: true });

      // If it's a FormGroup or FormArray, recursively update its children
      if (control instanceof FormGroup || control instanceof FormArray) {
        this.updateFormGroupRecursively(control);
      }
    }
  });
}

/**
 * Recursively updates all controls in a FormGroup or FormArray
 */
private updateFormGroupRecursively(formGroup: FormGroup | FormArray): void {
  if (formGroup instanceof FormGroup) {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      if (control) {
        control.markAsDirty();
        control.updateValueAndValidity({ onlySelf: false, emitEvent: true });

        if (control instanceof FormGroup || control instanceof FormArray) {
          this.updateFormGroupRecursively(control);
        }
      }
    });
  } else if (formGroup instanceof FormArray) {
    formGroup.controls.forEach(control => {
      control.markAsDirty();
      control.updateValueAndValidity({ onlySelf: false, emitEvent: true });

      if (control instanceof FormGroup || control instanceof FormArray) {
        this.updateFormGroupRecursively(control);
      }
    });
  }
}

private initSubmitResult(): Observable<null | Object> {
  return this.submitSubject.pipe(
    filter(() => this.entityForm.valid),
    map(() => {
      // Force an extra update before mapping values
      this.updateAllControls();

      const formValue = this.entityForm.getRawValue(); // Use getRawValue to include disabled controls
      const transformedEntity: WikibaseEntity = {
        ...this.entity
      };

      transformedEntity.labels = formValue.labels;
      transformedEntity.descriptions = formValue.descriptions;
      transformedEntity.aliases = formValue.aliases;

      // Transform claims
      const transformedClaims = this.transformClaims(formValue.claims);
      if (Object.keys(transformedClaims).length > 0) {
        transformedEntity.claims = transformedClaims;
      }

      // Debug log to check values
      console.log('Submitting entity:', transformedEntity);
      return transformedEntity;
    }),
    tap(() => this.saving.set(true)),
    switchMap(entity => {
      this.isSubmitting = true;
      return this.entityService.putEntity(entity).pipe(
        tap({
          next: (response: any) => {
            const entityId = response.id;

            // Call the reset method after successful save
            this.performResetAfterSave(entityId);
          },
          error: () => {
            this.snackBar.open(
              'Failed to save entity. Please try again.',
              'Close',
              { duration: 5000 }
            );
          }
        }),
        catchError(error => {
          this.errorMessage = error.message;
          return of(null);
        }),
        finalize(() => {
          this.isSubmitting = false;
          this.saving.set(false);
        })
      );
    })
  );
}



  /**
   * Performs a complete form reset after successful save
   * @param entityId The ID of the saved entity
   */
  private performResetAfterSave(entityId: string): void {
    // Reset the errorMessage
    this.isFormReady = false;

    this.errorMessage = null;

    // Cancel any ongoing template subscription to prevent race conditions
    if (this.templateSubscription) {
      this.templateSubscription.unsubscribe();
      this.templateSubscription = null;
    }

    // First ensure the form is enabled before resetting
    this.entityForm.enable();

    // Reset the form state
    this.entityForm.reset();

    // Reset multilingual fields
    this.resetMultilingualFields();

    // Clear claims form group completely
    this.resetClaimsGroup();

    // Reset property groups array
    this.propertyGroupsByOrder = [];

    // Show success message with entity link
    this.snackBar.openFromComponent(HtmlSnackbarComponent, {
      data: `<h1 class="mat-title text-lg">  Item saved successfully!</h1><p>Item code: <a target="_blank" href="${this.apiConfig.wikibaseUrl}/wiki/Item:${entityId}">${entityId}</a>↗️</p>`,
      panelClass: ['html-snackbar'],
    });

    // Wait for the current execution cycle to finish
    setTimeout(() => {
      // Reload template data which will re-initialize all form controls
      this.loadTemplateData();
    }, 0);
  }

  /**
   * Resets multilingual fields by handling their internal form arrays
   */
  private resetMultilingualFields(): void {
    const fieldsToReset = ['labels', 'descriptions', 'aliases'];

    fieldsToReset.forEach(fieldName => {
      const control = this.entityForm.get(fieldName);
      if (control) {
        // Setting to null will trigger the value accessor in the multilingual field
        // which will properly reset its internal form array
        control.setValue(null);
      }
    });
  }

  /**
   * Completely resets the claims form group by removing all controls
   */
  private resetClaimsGroup(): void {
    const claimsGroup = this.entityForm.get('claims') as FormGroup;
    if (claimsGroup) {
      // Temporarily store all control names to avoid modification during iteration
      const controlNames = Object.keys(claimsGroup.controls);

      // Remove each control
      controlNames.forEach(name => {
        claimsGroup.removeControl(name);
      });

      // Re-add the claims FormGroup to ensure it's a fresh instance
      this.entityForm.setControl('claims', this.fb.group({}));
    }
  }

  /**
   * Transforms the claims data before submission, filtering out empty values
   */
  private transformClaims(claims: any): any {
    const transformed: any = {};

    Object.entries(claims).forEach(([claimKey, claimValue]) => {
      if (Array.isArray(claimValue)) {
        // Handle array of statements
        const processedStatements = claimValue
          .map(item => this.processStatement(item))
          .filter(item => this.isValueNonEmpty(item)); // Filter out empty values

        if (processedStatements.length === 1) {
          transformed[claimKey] = processedStatements[0];
        } else if (processedStatements.length > 1) {
          transformed[claimKey] = processedStatements;
        }
        // Don't include if empty
      } else if (claimValue && typeof claimValue === 'object') {
        // Handle a single statement
        const processedStatement = this.processStatement(claimValue);
        if (this.isValueNonEmpty(processedStatement)) {
          transformed[claimKey] = processedStatement;
        }
        // Don't include if empty
      } else if (this.isValueNonEmpty(claimValue)) {
        // Handle primitive values
        transformed[claimKey] = claimValue;
        // Don't include if empty
      }
    });

    return transformed;
  }

  /**
   * Processes a statement before submission
   */
  private processStatement(statement: any): any | null {
    if (!statement) return null;

    // Check if the value is empty
    if (!this.isValueNonEmpty(statement.value)) {
      return null;
    }

    const result: any = {
      value: statement.value
    };

    if (statement.qualifiers) {
      const transformedQualifiers = this.transformQualifiers(statement.qualifiers);
      if (Object.keys(transformedQualifiers).length > 0) {
        result.qualifiers = transformedQualifiers;
      }
    }

    return result;
  }

  /**
   * Transforms qualifiers, filtering out empty values
   */
  private transformQualifiers(qualifiers: any): any {
    const transformed: any = {};

    Object.keys(qualifiers).forEach(qualifierKey => {
      const qualifierValue = qualifiers[qualifierKey];

      if (Array.isArray(qualifierValue)) {
        // If it's an array, filter out empty values
        const nonEmptyValues = qualifierValue
          .filter(v => v !== null && this.isValueNonEmpty(v.value));

        if (nonEmptyValues.length > 1) {
          transformed[qualifierKey] = nonEmptyValues;
        } else if (nonEmptyValues.length === 1) {
          transformed[qualifierKey] = nonEmptyValues[0];
        }
        // Don't include empty arrays
      } else if (qualifierValue !== null && this.isValueNonEmpty(qualifierValue)) {
        // Single non-empty value
        transformed[qualifierKey] = qualifierValue;
      }
      // Don't include null or empty values
    });

    return transformed;
  }

  /**
   * Checks if a value should be considered non-empty for submission purposes
   * @param value The value to check
   * @returns true if the value is considered non-empty, false otherwise
   */
  private isValueNonEmpty(value: any): boolean {
    // Null and undefined are empty
    if (value === null || value === undefined) {
      return false;
    }

    // For strings, check if they're empty or just whitespace
    if (typeof value === 'string') {
      return value.trim() !== '';
    }

    // For objects (like those with 'value' property)
    if (typeof value === 'object') {
      // If it's an empty object
      if (Object.keys(value).length === 0) {
        return false;
      }

      // If it has a value property, check that
      if ('value' in value) {
        return this.isValueNonEmpty(value.value);
      }

      // Otherwise consider it non-empty
      return true;
    }

    // For other types (numbers, booleans, etc.) consider them non-empty
    return true;
  }




  private normalizeDefault(property: ApplicableProperty): string {
    if (property.propertyType === 'WikibaseItem') {
      return property.defaultEntity || '';
    }
    else if(property.default === '_') { return ''}
    return property.default || '';
  }






}
