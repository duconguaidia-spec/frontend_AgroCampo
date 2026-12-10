import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AutenticacionService } from '../../services/autenticacion';
import { IconoComponent, type NombreIcono } from '../../shared/icono';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';

interface Modulo {
  titulo: string;
  requisitos: string;
  descripcion: string;
  ruta: string;
  icono: NombreIcono;
}

@Component({
  selector: 'app-mas-informacion',
  standalone: true,
  imports: [CommonModule, RouterLink, SiteHeaderComponent, SiteFooterComponent, IconoComponent],
  templateUrl: './mas-informacion.html',
  styleUrl: './mas-informacion.css',
})
export class MasInformacionComponent {
  protected readonly autenticacion = inject(AutenticacionService);
  private readonly modulos: Modulo[] = [
    
    {
      titulo: 'Roles y usuarios',
      icono: 'usuario',
      requisitos: 'Usuarios',
      descripcion: 'Auditoría de actividades y edición de datos personales, intereses y ubicación.',
      ruta: '/perfil',
    },
    {
      titulo: 'Gestión Agropecuaria',
      icono: 'cultivos',
      requisitos: 'Gestión',
      descripcion:
        'Registro de cultivos, ganado, producción local, inventario y noticias del sector.',
      ruta: '/estadisticas',
    },
    {
      titulo: 'Veterinarias',
      icono: 'veterinaria',
      requisitos: 'Servicios',
      descripcion: 'Mapa interactivo, registro, catálogo de servicios y contactos de veterinarias.',
      ruta: '/veterinarias',
    },
    {
      titulo: 'Contenido Educativo',
      icono: 'libro',
      requisitos: 'Contenido',
      descripcion: 'Videos, artículos, guías y foro de discusión para compartir experiencias.',
      ruta: '/foro',
    },
    {
      titulo: 'Reportes y Análisis',
      icono: 'estadisticas',
      requisitos: 'Análisis',
      descripcion: 'Reportes de actividad, paneles de visualización y exportación de datos.',
      ruta: '/estadisticas',
    },
    {
      titulo: 'Soporte y Mantenimiento',
      icono: 'soporte',
      requisitos: 'Soporte',
      descripcion: 'Preguntas frecuentes y canal para reportar incidencias técnicas.',
      ruta: '/ayuda-soporte',
    },
  ];

  protected readonly modulosVisibles = computed(() => this.autenticacion.esAdministrador()
    ? this.modulos.filter((modulo) => modulo.ruta !== '/ayuda-soporte')
    : this.modulos);

  constructor() {
    if (!this.autenticacion.autenticado()) {
      this.autenticacion.verificarSesion().pipe(takeUntilDestroyed()).subscribe();
    }
  }
}
