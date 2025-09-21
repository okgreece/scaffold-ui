import { Component, OnInit } from '@angular/core';
import { Observable, map } from 'rxjs';
import { MatList, MatListItem } from '@angular/material/list';
import {RouterLink, RouterLinkActive} from '@angular/router';
import { AsyncPipe, KeyValuePipe } from '@angular/common';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { RdaTypeIconComponent } from '../rda-type-icon/rda-type-icon.component';
import { EntityService, Template } from '../entity.service';
import { MatDivider } from '@angular/material/divider';
import {MatIcon} from '@angular/material/icon';

@Component({
  selector: 'app-new-entity-menu',
  templateUrl: './new-entity.menu.component.html',
  styleUrl: './new-entity.menu.component.css',
  standalone: true,
  imports: [
    AsyncPipe,
    MatList,
    MatListItem,
    MatProgressSpinner,
    RdaTypeIconComponent,
    RouterLink,
    KeyValuePipe,
    MatDivider,
    RouterLinkActive,
    MatIcon
  ]
})
export class NewEntityMenuComponent implements OnInit {
  templatesGrouped$!: Observable<Map<string, Template[]>>;

  constructor(private entityService: EntityService) {}

  ngOnInit(): void {
    this.loadTemplateData();
  }

  private loadTemplateData() {
    this.templatesGrouped$ = this.entityService.getTemplates().pipe(
      map(templates => {
        // Group templates by target.label using a regular object instead of Map
        const grouped: Map<string, Template[]> = new Map();

        templates.forEach(template => {
          const targetLabel = template.target.label;
          if (!grouped.get(targetLabel)) {
            grouped.set(targetLabel, []);
          }
          grouped.get(targetLabel)!.push(template);
        });

        return grouped;
      })
    );
  }

  mapToKeyValue(map: Map<any, any>) {
    return Array.from(map.entries()).map(([key, value]) => ({ key, value }));
  }
}
