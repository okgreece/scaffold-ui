import { Route } from '@angular/router';
import { EntityComponent } from './entity.component';
import { NewEntityComponent } from './new-entity/new-entity.component';

export const ENTITY_ROUTES: Route[] = [
  {
    path: 'entity',
    component: EntityComponent,
    children: [
      { path: 'new', component: NewEntityComponent },
      { path: 'new/:templateId', component: NewEntityComponent }, // With entity
    ]
  }
];
