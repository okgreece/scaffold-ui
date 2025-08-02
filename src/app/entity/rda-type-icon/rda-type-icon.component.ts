import {Component, Input} from '@angular/core';
import {MatIcon} from '@angular/material/icon';

@Component({
  selector: 'app-rda-type-icon',
  imports: [
    MatIcon,
  ],
  standalone: true,
  templateUrl: './rda-type-icon.component.html',
  styleUrl: './rda-type-icon.component.css'
})
export class RdaTypeIconComponent {
  @Input() type: string = ''; // Input to receive the type
  // Method to map RDA types to specific icon classes or paths
  get icon(): string {
    switch (this.type.toLowerCase()) {
      case 'work (c10001)':
        return 'menu_book'; // Icon for "Work"
      case 'agent (c10002)':
        return 'person_outline'; // Icon for "Agent"
      case 'item (c10003)':
        return 'tag'; // Icon for "Item"
      case 'person (c10004)':
        return 'person'; // Icon for "Person"
      case 'corporate body (c10005)':
        return 'corporate_fare'; // Icon for "Corporate Body"
      case 'expression (c10006)':
        return 'description'; // Icon for "Expression"
      case 'manifestation (c10007)':
        return 'view_week'; // Icon for "Manifestation"
      case 'family (c10008)':
        return 'group'; // Icon for "Family"
      case 'place (c10009)':
        return 'location_on'; // Icon for "Place"
      case 'timespan (c10010)':
        return 'schedule'; // Icon for "Timespan"
      case 'collective agent (c10011)':
        return 'group_work'; // Icon for "Collective Agent"
      case 'nomen (c10012)':
        return 'label'; // Icon for "Nomen"
      case 'rda entity (c10013)':
        return 'category'; // Icon for "RDA Entity"
      default:
        return 'help_outline'; // Default fallback icon

    }
  }

}
