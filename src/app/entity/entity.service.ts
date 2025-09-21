import {inject, Injectable} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {map, Observable, retry, throwError, timer} from 'rxjs';
import {catchError, shareReplay} from 'rxjs/operators';
import {API_CONFIG} from '../app.config';

export interface GenericProperty {
  label: string;
  propertyType: string;
  entity: string;
  uri: string;
  default?: string;
  defaultEntity?: string;
  defaultLabel?: string;
  required?: boolean;
}

export interface QualifierProperty extends GenericProperty {}

export interface ApplicableProperty extends GenericProperty {
  label: string;
  propertyType: string;
  entity: string;
  uri: string;
  default?: string;
  defaultEntity?: string;
  defaultLabel?: string;
  required?: boolean;
  qualifiers?: Array<QualifierProperty>;
  type: 'claim' | 'qualifier';

}

export interface Template {
  target: { entity: string; uri: string; label: string };
  entity: string;
  label: string;
  uri: string;
  applicableProperties: ApplicableProperty[];
}

@Injectable({providedIn: 'root'})
export class EntityService {
  private readonly apiConfig = inject(API_CONFIG);

  private readonly templatesEndpointBaseUrl: string;
  private readonly entitiesEndpointBaseUrl: string;

  constructor(private http: HttpClient) {
    this.templatesEndpointBaseUrl = `${this.apiConfig.baseUrl}${this.apiConfig.endpoints.templates}`;
    this.entitiesEndpointBaseUrl = `${this.apiConfig.baseUrl}${this.apiConfig.endpoints.entities}`;
  }

  /**
   * GET items, retry up to 3 times with exponential backoff,
   * share a single subscription across the app, and handle errors.
   */
  getTemplates(): Observable<Template[]> {
    return this.http.get<Template[]>(this.templatesEndpointBaseUrl).pipe(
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

  getTemplateById(templateId: string): Observable<Template> {
    const url = `${this.templatesEndpointBaseUrl}/${templateId}`;
    return this.http.get<Template>(url).pipe(
      catchError(error => {
        console.error(`Error fetching template with ID ${templateId}:`, error);
        return throwError(() => new Error('Failed to load template details. Please try again later.'));
      })
    );
  }

  putEntity(entity: any) {
    const url = `${this.entitiesEndpointBaseUrl}`;
    return this.http.put(url, entity).pipe(
      catchError(error => {
        console.error(`Error saving entity with title ${entity.title}:`, error);
        return throwError(() => new Error('Failed to save entity. Please try again later.'))
      })
    )
  }

  searchEntities(query: string) {
    const url = `${this.entitiesEndpointBaseUrl}/search?term=${query}`;

    return this.http.get(url).pipe(
      map((response) => {
        return response as any[];
      }),
      catchError(error => {
        console.error(`Error searching term`, error);
        return throwError(() => new Error('Failed to search. Please try again later.'))
      })
    )
  }

}
