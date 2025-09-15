import { Component } from '@angular/core';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';

@Component({
  selector: 'app-entity',
  templateUrl: './entity.component.html',
  styleUrl: './entity.component.css',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive] // Import other standalone features here
})
export class EntityComponent {}
