import { Component } from '@angular/core';
import {RouterLink, RouterOutlet} from '@angular/router';

@Component({
  selector: 'app-entity',
  templateUrl: './entity.component.html',
  standalone: true,
  imports: [RouterOutlet, RouterLink] // Import other standalone features here
})
export class EntityComponent {}
