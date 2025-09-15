import { Component, OnInit } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MatList, MatListItem } from '@angular/material/list';
import { RouterLink } from '@angular/router';
import { AsyncPipe, KeyValuePipe } from '@angular/common';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { RdaTypeIconComponent } from '../rda-type-icon/rda-type-icon.component';
import { EntityService, Template } from '../entity.service';
import { MatListSubheaderCssMatStyler } from '@angular/material/list';
import { MatDivider } from '@angular/material/divider';

@Component({
  selector: 'app-new-entity-menu',
  templateUrl: './new-entity.menu.component.html',
  standalone: true,
  imports: [
    AsyncPipe,
    MatList,
    MatListItem,
    MatProgressSpinner,
    RdaTypeIconComponent,
    RouterLink,
    KeyValuePipe,
    MatDivider
  ]
})
export class NewEntityMenuComponent implements OnInit {
  templatesGrouped$!: Observable<Record<string, Template[]>>;

  constructor(private entityService: EntityService) {}

  ngOnInit(): void {
    this.loadTemplateData();
  }

  private loadTemplateData() {
    this.templatesGrouped$ = this.entityService.getTemplates().pipe(
      map(templates => {
        // Group templates by target.label using a regular object instead of Map
        const grouped: Record<string, Template[]> = {};

        templates.forEach(template => {
          const targetLabel = template.target.label;
          if (!grouped[targetLabel]) {
            grouped[targetLabel] = [];
          }
          grouped[targetLabel].push(template);
        });

        return grouped;
      })
    );
  }
}
