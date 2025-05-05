import {Component, inject, Injector, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {EntityService, Template} from '../entity.service';
import {filter, map, Observable, of, switchMap} from 'rxjs';
import {MatList, MatListItem} from '@angular/material/list';
import {AsyncPipe, JsonPipe, NgComponentOutlet, NgForOf, NgIf} from '@angular/common';
import {MatProgressSpinner} from '@angular/material/progress-spinner';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {catchError} from 'rxjs/operators';
import {StringPropertyComponent} from '../../property/string-property/string-property.component';
import {WikibaseItemPropertyComponent} from '../../property/wikibase-item-property/wikibase-item-property.component';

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
    JsonPipe,
    NgComponentOutlet,
  ]
})
export class NewEntityComponent implements OnInit {
  entityForm: FormGroup;
  templateId$!: Observable<string | null>; // Observable for the route parameter
  errorMessage: string | null = null; // To store error messages
  templateDetails$!: Observable<Template | null>; // Holds the result of template details
  componentMap: Record<string, any> = {
    String:       StringPropertyComponent,
    WikibaseItem:       WikibaseItemPropertyComponent,
  };
  constructor(private fb: FormBuilder, private entityService: EntityService, private route: ActivatedRoute
  ) {
    this.entityForm = this.fb.group({});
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
            // Handle errors and set error message
            this.errorMessage = error.message;
            return of(null); // Return null if an error occurs
          })
        )
      )
    );
  }

  /**
   * Fetches template details by ID and handles errors
   */
  private fetchTemplateDetails(templateId: string) {
    this.templateDetails$ = this.entityService.getTemplateById(templateId).pipe(
      catchError((error) => {
        this.errorMessage = error.message;
        throw error;
      })
    );
  }

}
