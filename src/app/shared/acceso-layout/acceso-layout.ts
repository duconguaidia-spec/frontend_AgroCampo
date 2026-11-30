import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-acceso-layout',
  imports: [RouterLink],
  templateUrl: './acceso-layout.html',
  styleUrl: './acceso-layout.css',
})
export class AccesoLayoutComponent {
  readonly titulo = input.required<string>();
  protected readonly anio = new Date().getFullYear();
}
