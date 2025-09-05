import {Component, inject, Injector, OnDestroy, OnInit, signal} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {ApplicableProperty, EntityService, Template} from '../entity.service';
import {filter, finalize, map, Observable, of, Subject, switchMap, tap} from 'rxjs';
import {MatList, MatListItem} from '@angular/material/list';
import {AsyncPipe, NgComponentOutlet, NgForOf, NgIf} from '@angular/common';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {catchError, take} from 'rxjs/operators';
import {StringPropertyComponent} from '../../property/string-property/string-property.component';
import {EdtfPropertyComponent} from '../../property/edtf-property/edtf-property.component';
import {WikibaseItemPropertyComponent} from '../../property/wikibase-item-property/wikibase-item-property.component';
import {RdaTypeIconComponent} from '../rda-type-icon/rda-type-icon.component';
import {MatError, MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {MatButton, MatIconButton} from '@angular/material/button';
import {WikibaseEntity} from '../../model/wikibase-entity';
import {MatIcon} from '@angular/material/icon';
import {
  MultilingualFieldComponent
} from '../../common/controls/multilingual-field/multilingual-field.component';
import {transformControlsToLangValueMap} from '../../common/form-utils';
import {MatSnackBar} from '@angular/material/snack-bar';
import {HtmlSnackbarComponent} from '../../common/controls/html-snackbar/html-snackbar.component';

@Component({
  selector: 'app-template-application-new-entity',
  templateUrl: './new-entity.component.html',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatList,
    MatListItem,
    MatProgressSpinner,
    NgForOf,
    NgIf,
    AsyncPipe,
    RouterLink,
    NgComponentOutlet,
    RdaTypeIconComponent,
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
  defaultLanguage = 'en';
  templateId$!: Observable<string | null>; // Observable for the route parameter
  errorMessage: string | null = null; // To store error messages
  templateDetails$!: Observable<Template | null>; // Holds the result of template details
  componentMap: Record<string, any> = {
    String:       StringPropertyComponent,
    WikibaseItem:       WikibaseItemPropertyComponent,
    Edtf:       EdtfPropertyComponent,
  };
  saving = signal(false);
  saveOperation$!: Observable<any>; // Add this property
  private propertyGroupsByOrder: FormGroup[] = [];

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
  }

  templates$!: Observable<Template[]>;

  hostInjector = inject(Injector);
  loading = false;

  ngOnInit(): void {
    this.loadTemplateData();
  }

  private loadTemplateData() {
    this.loading = true;
    this.entityForm.disable();
    this.templates$ = this.entityService.getTemplates();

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
            return of(null);
          })
        )
      )
    );

    this.templateDetails$.pipe(take(1)).subscribe(template => {
      if (template?.applicableProperties) {
        // Reset per-load state
        this.propertyGroupsByOrder = [];
        // Also reset claims group to avoid leftovers between loads
        const claims = this.entityForm.get('claims') as FormGroup;
        Object.keys(claims.controls).forEach(k => claims.removeControl(k));

        this.addTemplateProperties(template.applicableProperties);
        this.loading = false;
        this.entityForm.enable();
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
        value: this.fb.control(property.default ?? '', property.required ? [Validators.required] : []),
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
    // Just trigger the submitSubject which will handle everything
    this.submitSubject.next();
  }

  private initSubmitResult(): Observable<null | Object> {
    return this.submitSubject.pipe(
      filter(() => this.entityForm.valid),
      map(() => {
        const formValue = this.entityForm.value;
        const transformedClaims: any = {};

        // For each claim key in the form
        Object.keys(formValue.claims).forEach(claimKey => {
          const claimValue = formValue.claims[claimKey];

          if (Array.isArray(claimValue)) {
            // Multiple statements for the same property
            const items = claimValue
              .map(item => {
                if (item && typeof item === 'object' && 'value' in item) {
                  const qualifiers = item.qualifiers ?? {};
                  return {
                    value: item.value,
                    qualifiers: this.transformQualifiers(qualifiers)
                  };
                }
                // Fallback for primitive values
                return { value: item };
              })
              // Drop empty items
              .filter(it => it.value !== null && it.value !== '' && it.value !== undefined);

            if (items.length === 1) {
              transformedClaims[claimKey] = items[0];
            } else if (items.length > 1) {
              transformedClaims[claimKey] = items;
            }
            // Do not include empty arrays
          } else if (claimValue && typeof claimValue === 'object' && 'value' in claimValue && 'qualifiers' in claimValue) {
            // Single structured statement
            transformedClaims[claimKey] = {
              value: claimValue.value,
              qualifiers: this.transformQualifiers(claimValue.qualifiers)
            };
          } else {
            // Simple single value
            transformedClaims[claimKey] = claimValue;
          }
        });

        const transformedEntity: WikibaseEntity = {
          ...this.entity,
          labels: formValue.labels,
          descriptions: formValue.descriptions,
          aliases: formValue.aliases,
          claims: transformedClaims
        };
        return transformedEntity;

      }),
      tap(() => this.saving.set(true)),
      switchMap(entity => {
        this.isSubmitting = true;
        return this.entityService.putEntity(entity).pipe(
          tap({
            next: (response: any) => {
              const entityId = response.id;
              this.entityForm.reset();
              this.loadTemplateData();

              this.snackBar.openFromComponent(HtmlSnackbarComponent, {
                data: `Entity saved successfully!<br><a target="_blank" href="http://wikibase.nlg.okfn.gr/wiki/Item:${entityId}">Entity ${entityId}</a>`,
                panelClass: ['html-snackbar'],
              });
            },
            error: (error) => {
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

  private transformQualifiers(qualifiers: any): any {
    const transformed: any = {};

    Object.keys(qualifiers).forEach(qualifierKey => {
      const qualifierValue = qualifiers[qualifierKey];

      if (Array.isArray(qualifierValue)) {
        // If it's an array, filter out empty values
        const nonEmptyValues = qualifierValue.filter(v => v !== null && v !== '');
        if (nonEmptyValues.length > 1) {
          transformed[qualifierKey] = nonEmptyValues;
        } else if (nonEmptyValues.length === 1) {
          transformed[qualifierKey] = nonEmptyValues[0];
        }
        // Don't include empty arrays
      } else if (qualifierValue !== null && qualifierValue !== '') {
        // Single non-empty value
        transformed[qualifierKey] = qualifierValue;
      }
      // Don't include null or empty string values
    });

    return transformed;
  }


}
