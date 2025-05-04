// src/app/services/data.service.ts
import {inject, Injectable} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {Observable, retry, throwError, timer} from 'rxjs';
import { catchError,  shareReplay } from 'rxjs/operators';
import { API_CONFIG } from '../app.config';

export interface Template { entity: string; label: string; }

@Injectable({ providedIn: 'root' })
export class EntityService {
  private readonly apiConfig = inject(API_CONFIG);

  private scaffoldEndpoint: string;

  constructor(private http: HttpClient) {
    this.scaffoldEndpoint = `${this.apiConfig.baseUrl}${this.apiConfig.endpoints.templates}`;
  }

  /**
   * GET items, retry up to 3 times with exponential backoff,
   * share a single subscription across the app, and handle errors.
   */
  getTemplates(): Observable<Template[]> {
    return this.http.get<Template[]>(this.scaffoldEndpoint).pipe(
      retry({
        count: 3,
        delay: (error, retryCount) => {
          // Calculate exponential backoff
          const delay = Math.pow(2, retryCount - 1) * 1000;
          console.log(`Retry attempt ${retryCount} after ${delay}ms`);
          return timer(delay);
        }
      }),
      shareReplay(1),
      catchError(error => {
        console.error('Error fetching templates:', error);
        return throwError(() => new Error('Failed to load templates. Please try again later.'));
      })
    );

  }
}
