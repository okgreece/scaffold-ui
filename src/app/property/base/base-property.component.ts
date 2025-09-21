import {Component, Input, inject, Injectable, input, InputSignal, Injector, OnInit, OnDestroy} from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ApplicableProperty } from '../../entity/entity.service';
import {Subject} from 'rxjs';


@Component({
  template: '',
  standalone: true
})
export abstract class BasePropertyComponent implements OnInit, OnDestroy {
  config: InputSignal<ApplicableProperty> = input.required<ApplicableProperty>();
  formGroup: InputSignal<FormGroup<any>> = input.required<FormGroup>();
  protected destroy$ = new Subject<void>();


  protected fb = inject(FormBuilder);
  qualifierForm: FormGroup;
  hostInjector = inject(Injector);

  // Cache the control to avoid repeated lookups
  private _cachedControl: FormControl | null = null;
  private _lastConfigEntity: string | null = null;

  constructor() {
    this.qualifierForm = this.fb.group({});
  }

  ngOnInit() {
    // Initialize the cached control
    this._initializeControl();
  }

  ngOnDestroy() {
    this._cachedControl = null;
    this.destroy$.next();
    this.destroy$.complete();
  }

  private _initializeControl(): void {
    if (!this.formGroup || !this.config().entity) {
      throw new Error('FormGroup or config.entity is not properly initialized');
    }

    const currentEntity = this.config().entity;

    // Only recalculate if the entity changed
    if (this._cachedControl && this._lastConfigEntity === currentEntity) {
      return;
    }

    // Check if this is a qualifier (has direct 'value' control)
    if (this.formGroup().get('value')) {
      this._cachedControl = this.formGroup().get('value') as FormControl;
    } else {
      // Otherwise, it's a main property (look in claims)
      const claims = this.formGroup().get('claims');
      if (!claims) {
        throw new Error('Claims formGroup not found');
      }
      this._cachedControl = claims.get(currentEntity) as FormControl;
    }

    this._lastConfigEntity = currentEntity;
  }

  get control(): FormControl {
    // Return cached control or reinitialize if needed
    if (!this._cachedControl || this._lastConfigEntity !== this.config().entity) {
      this._initializeControl();
    }
    return this._cachedControl!;
  }

  protected initializeQualifiers() {
    if (!this.formGroup().get('value')) {
      this.formGroup().addControl('value', this.fb.control(''));
    }

    let qualifiersGroup = this.formGroup().get('qualifiers') as FormGroup | null;
    if (this.config().qualifiers && this.config().qualifiers!.length > 0) {
      if (!qualifiersGroup) {
        qualifiersGroup = this.fb.group({});
        this.formGroup().addControl('qualifiers', qualifiersGroup);
      }
      this.qualifierForm = qualifiersGroup;
    }
  }

/*  getQualifierFormGroup(qualifier: any): FormGroup {
    const control = this.qualifierForm.get(qualifier.entity);
    return this.fb.group({
      value: control
    });
  }

  getQualifierConfig(qualifier: any) {
    return {
      ...qualifier,
      entity: 'value'
    };
  }*/
}
