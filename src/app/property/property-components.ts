import { Type } from '@angular/core';
import { StringPropertyComponent } from './string-property/string-property.component';
import { WikibaseItemPropertyComponent } from './wikibase-item-property/wikibase-item-property.component';
import { EdtfPropertyComponent } from './edtf-property/edtf-property.component';

export const PROPERTY_COMPONENTS: Record<string, Type<any>> = {
  String: StringPropertyComponent,
  WikibaseItem: WikibaseItemPropertyComponent,
  Edtf: EdtfPropertyComponent,
};
