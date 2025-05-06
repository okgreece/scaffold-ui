import {Component, inject, Injector, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ApplicableProperty, EntityService, Template} from '../entity.service';
import {filter, map, Observable, of, switchMap} from 'rxjs';
import {MatList, MatListItem} from '@angular/material/list';
import {AsyncPipe, JsonPipe, NgComponentOutlet, NgForOf, NgIf} from '@angular/common';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {catchError} from 'rxjs/operators';
import {StringPropertyComponent} from '../../property/string-property/string-property.component';
import {WikibaseItemPropertyComponent} from '../../property/wikibase-item-property/wikibase-item-property.component';
import {RdaTypeIconComponent} from '../rda-type-icon/rda-type-icon.component';
import {MatError, MatFormField, MatInput, MatLabel} from '@angular/material/input';
import {MatButton} from '@angular/material/button';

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
    MatFormField,
    MatLabel,
    MatError,
    MatButton,
    MatInput,
  ]
})
export class NewEntityComponent implements OnInit {
  entityForm: FormGroup;
  entity: any = {}; // Object to bind the entity and its properties

  templateId$!: Observable<string | null>; // Observable for the route parameter
  errorMessage: string | null = null; // To store error messages
  templateDetails$!: Observable<Template | null>; // Holds the result of template details
  componentMap: Record<string, any> = {
    String:       StringPropertyComponent,
    WikibaseItem:       WikibaseItemPropertyComponent,
  };
  constructor(private fb: FormBuilder, private entityService: EntityService, private route: ActivatedRoute
  ) {
    this.entityForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]] // Bound to `entity.title`
    });

  }

  templates$!: Observable<Template[]>;
  hostInjector = inject(Injector);

  ngOnInit() {
    this.templates$ = this.entityService.getTemplates();
    this.templateId$ = this.route.paramMap.pipe(
      map((params) => params.get('templateId')) // Get `templateId` param (it may be null if not present)
    );
    this.templateDetails$ = this.templateId$.pipe(
      filter((templateId): templateId is string => !!templateId), // Only proceed if `templateId` exists
      switchMap((templateId) =>
        this.entityService.getTemplateById(templateId).pipe(
          catchError((error) => {
            // Handle errors and set an error message
            this.errorMessage = error.message;
            return of(null); // Return null if an error occurs
          })
        )
      )
    );

    this.templateDetails$.subscribe((template) => {
      if (template?.applicableProperties) {
        this.addTemplateProperties(template.applicableProperties);
      }
    });


  }

  // Adds template properties dynamically to the form
  private addTemplateProperties(properties: ApplicableProperty[]): void {
    properties.forEach((property) => {
      const controlName = property.entity; // Dynamic property name
      // Ensure control name is valid and non-empty
      if (!controlName) {
        console.error('Invalid property detected', property);
        return;
      }

      this.entityForm.addControl(
        controlName,
        this.fb.control('', Validators.required) // Add dynamic control with validators (if necessary)
      );
      // Bind the property to the entity object
      this.entity[controlName] = '';
    });
  }


  onSubmit(): void {
    if (this.entityForm.valid) {
      this.entity = { ...this.entity, ...this.entityForm.value };
      console.log('Entity submitted:', this.entity);
    } else {
      console.error('Form is invalid');
    }
  }

}
