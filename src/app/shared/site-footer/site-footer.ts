import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AutenticacionService } from '../../services/autenticacion';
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
  protected readonly autenticacion = inject(AutenticacionService);
  protected readonly currentYear = new Date().getFullYear();
}
