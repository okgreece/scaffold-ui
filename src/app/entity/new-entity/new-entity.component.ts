import {Component, OnInit} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule} from '@angular/forms';
import {EntityService, Template} from '../entity.service';
import {Observable} from 'rxjs';
import {MatList, MatListItem} from '@angular/material/list';
import {AsyncPipe, JsonPipe, NgForOf, NgIf} from '@angular/common';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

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
    JsonPipe,
  ]
})
export class NewEntityComponent implements OnInit {
  entityForm: FormGroup;

  constructor(private fb: FormBuilder, private entityService: EntityService) {
    this.entityForm = this.fb.group({});
  }

  templates$!: Observable<Template[]>;

  ngOnInit() {
    this.templates$ = this.entityService.getTemplates();
  }
}
