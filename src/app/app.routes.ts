import { Routes } from '@angular/router';
import {ENTITY_ROUTES} from './entity/entity.routes';

export const routes: Routes = [
  { path: 'entity',
    children: [...ENTITY_ROUTES]
  }
];
