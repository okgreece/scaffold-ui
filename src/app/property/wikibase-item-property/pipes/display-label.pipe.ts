// Create: src/app/common/pipes/display-label.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'displayLabel',
  pure: true,
  standalone: true
})
export class DisplayLabelPipe implements PipeTransform {
  transform(option: any): string {
    if (!option) return '';
    if (option.label) return option.label;
    if (option.labels?.en) return option.labels.en;

    // Safe way to get the first available label
    if (option.labels && typeof option.labels === 'object') {
      const keys = Object.keys(option.labels);
      if (keys.length > 0 && option.labels[keys[0]]) {
        return option.labels[keys[0]];
      }
    }

    return option.entity || '';
  }
}
