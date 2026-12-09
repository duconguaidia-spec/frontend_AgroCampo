import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { timeout } from 'rxjs';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { CotizacionGanado, ModulosService } from '../../services/modulos';
import { IconoComponent } from '../../shared/icono';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';


interface PerfilUsuario {
  titulo: string;
  descripcion: string;
  etiqueta: string;
}

interface ResumenHome {
  Contadores: {
    Foros: number | null;
    Noticias: number | null;
    Veterinarias: number | null;
  };
  Noticias: { Id: number; Titulo: string }[];
}

@Component({
  selector: 'app-inicio',

  standalone: true,

  imports: [
    CommonModule,
    RouterLink,
    SiteHeaderComponent,
    SiteFooterComponent,
    IconoComponent,
  ],

  templateUrl: './home.html',

  styleUrl: './home.css',
})


export class HomeComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly modulos = inject(ModulosService);
  protected readonly resumen = signal<ResumenHome | null>(null);
  protected readonly subastasConPrecios = signal<number | null>(null);
  protected readonly totalVideos = signal<number | null>(null);

  ngOnInit(): void {
    this.http.get<ResumenHome>('/api/v1/home').pipe(timeout(12000)).subscribe({
      next: (resumen) => this.resumen.set(resumen),
      error: () => this.resumen.set(null),
    });
    this.modulos.obtener<{ cotizaciones: CotizacionGanado[] }>('estadisticas-ganado').subscribe({
      next: ({ cotizaciones }) => {
        const subastasConPrecios = cotizaciones
          .filter(({ precio }) => precio !== null)
          .map(({ subasta_id }) => subasta_id);
        this.subastasConPrecios.set(new Set(subastasConPrecios).size);
      },
      error: () => this.subastasConPrecios.set(null),
    });
    this.modulos.listarVideosActivos().subscribe({
      next: (videos) => this.totalVideos.set(videos.length),
      error: () => this.totalVideos.set(null),
    });
  }

  protected readonly perfiles: PerfilUsuario[] = [

    {
      titulo: 'Administrador General',
      etiqueta: 'AG',
      descripcion:
        'Supervisa la plataforma, permisos, registros de veterinarias y estadísticas del sector.',
    },

    {
      titulo: 'Veterinario Registrado',
      etiqueta: 'VR',
      descripcion:
        'Publica servicios, productos y responde consultas de la comunidad agropecuaria.',
    },

    {
      titulo: 'Usuario General',
      etiqueta: 'UG',
      descripcion:
        'Consulta información, mapa interactivo, contenido educativo, noticias y videos.',
    }

  ];

}
