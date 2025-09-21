import {ApplicationConfig, InjectionToken, provideZoneChangeDetection} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import {provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {MAT_FORM_FIELD_DEFAULT_OPTIONS} from '@angular/material/form-field';


export interface ApiConfig {
  baseUrl: string;
  wikibaseUrl: string;
  endpoints: {
    templates: string;
    entities: string;
    languages: string;
  };
}


export const API_CONFIG = new InjectionToken<ApiConfig>('api.config');


export const apiConfig: ApiConfig = {
  baseUrl: 'http://localhost:3000',
  wikibaseUrl: 'https://wikibase2.nlg.okfn.gr',
  endpoints: {
    templates: '/templates',
    entities: '/entities',
    languages: '/api/languages',
  },
};


export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: API_CONFIG, useValue: apiConfig },
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: {
        subscriptSizing: 'dynamic'
      }
    }
  ]
};
