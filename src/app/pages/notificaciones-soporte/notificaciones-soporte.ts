import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, finalize, interval } from 'rxjs';
import { ModulosService, PaginaTicketsSoporte, mensajeApi } from '../../services/modulos';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';

@Component({
  selector: 'app-notificaciones-soporte',
  imports: [DatePipe, SiteHeaderComponent, SiteFooterComponent],
  templateUrl: './notificaciones-soporte.html',
  styleUrl: './notificaciones-soporte.css',
})
export class NotificacionesSoporteComponent implements OnInit {
  private readonly api = inject(ModulosService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly cursor = signal<number | null>(null);
  protected readonly pagina = signal<PaginaTicketsSoporte | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.cargar(null);
    interval(20000).pipe(
      filter(() => this.cursor() === null),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.cargar(null, true));
  }

  protected cargar(antesDe: number | null, enSegundoPlano = false): void {
    if (this.cargando()) return;

    this.cargando.set(true);
    if (!enSegundoPlano) this.error.set('');
    this.api.listarTicketsSoporte(antesDe).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargando.set(false)),
    ).subscribe({
      next: (pagina) => {
        this.pagina.set(pagina);
        this.cursor.set(antesDe);
        this.error.set('');
      },
      error: (error) => {
        if (error.status === 401 || error.status === 403) this.pagina.set(null);
        this.error.set(mensajeApi(error, 'No fue posible consultar los reportes. Intenta actualizar la bandeja.'));
      },
    });
  }
}
