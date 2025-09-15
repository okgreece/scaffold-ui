import { Routes } from '@angular/router';
import { EntityComponent } from './entity.component';
import { NewEntityComponent } from './new-entity/new-entity.component';
import {NewEntityMenuComponent} from './new-entity/new-entity.menu.component';

export const ENTITY_ROUTES: Routes = [
  {
    path: '',
    component: EntityComponent,
    children: [
      {
        path: '',
        redirectTo: 'new',
        pathMatch: 'full'
      },
      {
        path: 'new',
        children: [
          {
            path: '',
            component: NewEntityComponent
          },
          {
            path: '',
            component: NewEntityMenuComponent,
            outlet: 'sidenav'
          },
          {
            path: ':templateId',
            component: NewEntityComponent
          }
        ]
      }
    ]
  }
];
