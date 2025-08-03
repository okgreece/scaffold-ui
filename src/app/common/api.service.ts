import {inject, Injectable} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {Observable, of, retry, throwError, timer} from 'rxjs';
import { catchError,  shareReplay } from 'rxjs/operators';
import { API_CONFIG } from '../app.config';
export interface ApplicableProperty {
  label: string;
  propertyType: string;
  entity: string;
  uri: string;
  default?: string;
  defaultEntity?: string;
  defaultLabel?: string;
}

export interface Language {bcp47: string; name: string; }

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly apiConfig = inject(API_CONFIG);

  private readonly languagesEndpointBaseUrl: string;

  constructor(private http: HttpClient) {
    this.languagesEndpointBaseUrl = `${this.apiConfig.baseUrl}${this.apiConfig.endpoints.languages}`;
  }

  /**
   * GET items, retry up to 3 times with exponential backoff,
   * share a single subscription across the app, and handle errors.
   */
  getLanguages(): Observable<Language[]> {
    return this.http.get<Language[]>(this.languagesEndpointBaseUrl).pipe(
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
