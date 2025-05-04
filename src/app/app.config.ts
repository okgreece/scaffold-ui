import {ApplicationConfig, InjectionToken, provideZoneChangeDetection} from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import {provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';


export interface ApiConfig {
  baseUrl: string;
  endpoints: {
    templates: string;
    // Add other endpoints here
  };
}


export const API_CONFIG = new InjectionToken<ApiConfig>('api.config');


export const apiConfig: ApiConfig = {
  baseUrl: 'http://localhost:3000',
  endpoints: {
    templates: '/templates',
  },
};


export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: API_CONFIG, useValue: apiConfig }
  ]
};
