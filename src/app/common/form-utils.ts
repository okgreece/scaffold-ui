import { AbstractControl } from '@angular/forms';

export const transformControlsToLangValueMap = (
  controls: AbstractControl[],
  valueTransform: (value: string) => any = (v) => v
): Record<string, any> => {
  return controls.reduce((acc, control) => {
    const lang = control.get('lang')?.value;
    const value = control.get('value')?.value;

    if (lang && value) {
      acc[lang] = valueTransform(value);
    }

    return acc;
  }, {} as Record<string, any>);
};

