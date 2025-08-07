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
  };
  saving = signal(false);
  saveOperation$!: Observable<any>; // Add this property

  constructor(private fb: FormBuilder, private entityService: EntityService,
    private route: ActivatedRoute, private snackBar: MatSnackBar) {
    this.entityForm = this.fb.group({
      labels: [null],      // Changed to null initial value
      descriptions: [null], // Changed to null initial value
      aliases: [null],      // Changed to null initial value
      claims: this.fb.group({})
    });
    this.submitResult$ = this.initSubmitResult();
}




  private initSubmitResult(): Observable<null | Object> {
    return this.submitSubject.pipe(
      filter(() => this.entityForm.valid),
      map(() => {
        debugger;
        const formValue = this.entityForm.value;

        const transformedEntity: WikibaseEntity = {
          ...this.entity,
          labels: formValue.labels,
          descriptions: formValue.descriptions,
          aliases: formValue.aliases,
          claims: formValue.claims
        };

        return transformedEntity;

      }),
      switchMap(entity => {
        this.isSubmitting = true;
        return this.entityService.putEntity(entity).pipe(
          tap({
            next: (response: any) => {
              const entityId = response.id;
              this.entityForm.reset();
              this.snackBar.open(
                `Entity saved successfully! Entity number: ${entityId}`,
                'Close',
                { duration: 5000 }
              );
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
        this.addTemplateProperties(template.applicableProperties);
        this.loading = false;
        this.entityForm.enable();
      }
    });
  }
  // Adds template properties dynamically to the form
  private addTemplateProperties(properties: ApplicableProperty[]): void {
    const claimsGroup = this.entityForm.get('claims') as FormGroup;

    properties.forEach((property) => {
      const controlName = property.entity;
      // Ensure the control name is valid and non-empty
      if (!controlName) {
        console.error('Invalid property detected', property);
        return;
      }


      claimsGroup.addControl(
        controlName,
        this.fb.control('', Validators.required)
      );


    });
  }


  onSubmit(): void {
    this.submitSubject.next();

    if (this.entityForm.valid) {
      this.saving.set(true);
      this.saveOperation$ = this.entityService.putEntity(this.entityForm.value).pipe(
        tap({
          next: (response: any) => {
            const entityId = response.id;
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
        finalize(() => this.saving.set(false))
      );
    }

  }

}
