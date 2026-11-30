import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EnlacesLegalesComponent } from '../enlaces-legales';

@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [RouterLink, EnlacesLegalesComponent],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.css',
})
export class SiteFooterComponent {
  readonly mostrarAcceso = input(false);
  protected readonly currentYear = new Date().getFullYear();
}
