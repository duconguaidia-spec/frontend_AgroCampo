import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule, registerLocaleData } from '@angular/common';
import localeEsCo from '@angular/common/locales/es-CO';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { AutenticacionService } from '../../services/autenticacion';
import { IconoComponent } from '../../shared/icono';
import { CategoriaApi, CotizacionGanado, ModulosService, mensajeApi } from '../../services/modulos';

interface SubastaApi { id: number; fecha_subasta: string; nombre?: string; numero_externo?: number | null; }
interface PanelEstadisticas {
  ultima_carga: string | null;
  revision: string;
  categorias: CategoriaApi[];
  subastas: SubastaApi[];
  cotizaciones: CotizacionGanado[];
}

const colores = ['#69707a', '#9b6b48', '#ef8a29', '#2672ad', '#6372d8', '#df8d58', '#77702b', '#328064'];
registerLocaleData(localeEsCo);

@Component({
  selector: 'app-estadisticas',
  imports: [CommonModule, RouterLink, SiteHeaderComponent, SiteFooterComponent, IconoComponent],
  templateUrl: './estadisticas.html',
  styleUrl: './estadisticas.css',
})
export class EstadisticasComponent implements OnInit {
  protected readonly autenticacion = inject(AutenticacionService);
  private readonly api = inject(ModulosService);
  private readonly panel = signal<PanelEstadisticas | null>(null);
  protected readonly ultimaCarga = computed(() => this.panel()?.ultima_carga ?? null);
  protected readonly error = signal('');
  protected readonly exportMessage = signal('');
  protected readonly mensajeActualizacion = signal('');
  protected readonly sincronizando = signal(false);
  protected readonly exportando = signal(false);
  protected readonly categorias = computed(() => (this.panel()?.categorias ?? []).map((categoria, i) => ({
    id: categoria.id,
    nombre: categoria.nombre,
    sigla: categoria.nombre.split(/\s+/).filter((parte) => !/^de$/i.test(parte)).map((parte) => parte[0]).join('').toUpperCase(),
    color: colores[i] ?? `hsl(${(i * 137.5) % 360} 55% 40%)`,
  })));
  protected readonly subastas = computed(() => {
    const panel = this.panel();
    if (!panel) return [];
    const precios = new Map(panel.cotizaciones.map((p) => [`${p.subasta_id}:${p.categoria_id}`, p.precio]));
    return panel.subastas.map((subasta) => ({
      ...subasta,
      valores: this.categorias().map((c) => precios.get(`${subasta.id}:${c.id}`) ?? null),
    }));
  });
  protected readonly anchoGrafica = computed(() => {
    const grupos = this.subastas().length;
    const barras = this.categorias().length;
    const anchoGrupo = barras * 28 + Math.max(barras - 1, 0) * 5;
    return Math.max(720, 70 + grupos * anchoGrupo + Math.max(grupos - 1, 0) * 20);
  });
  protected readonly valores = computed(() => this.subastas().flatMap((s) => s.valores).filter((valor): valor is number => valor !== null));
  protected readonly promedio = computed(() => this.valores().length ? this.valores().reduce((a, b) => a + b, 0) / this.valores().length : null);
  protected readonly mayor = computed(() => this.valores().length ? Math.max(...this.valores()) : null);
  protected readonly maximo = computed(() => Math.max(1000, Math.ceil((this.mayor() ?? 0) / 1000) * 1000));

  ngOnInit(): void { this.cargar(); }

  private cargar(): void {
    this.api.obtener<PanelEstadisticas>('estadisticas-ganado').subscribe({
      next: (panel) => {
        this.error.set('');
        this.panel.set(panel);
      },
      error: (error) => this.error.set(mensajeApi(error, 'No fue posible cargar las cotizaciones.')),
    });
  }

  protected exportar(formato: 'pdf' | 'xlsx'): void {
    const panel = this.panel();
    if (this.exportando() || !panel?.cotizaciones.length) return;
    this.exportando.set(true);
    this.exportMessage.set('');
    this.api.crear<{ id: number }>('reportes', { formato, revision: panel.revision }).pipe(finalize(() => this.exportando.set(false))).subscribe({
      next: ({ id }) => this.exportMessage.set(`Reporte #${id} listo. Puedes descargarlo en Mis reportes.`),
      error: (error) => {
        this.exportMessage.set(mensajeApi(error, 'No fue posible registrar el reporte.'));
        if (error.status === 409) this.cargar();
      },
    });
  }

  protected sincronizarPrecios(): void {
    if (this.sincronizando() || !this.autenticacion.esAdministrador()) return;
    this.sincronizando.set(true);
    this.mensajeActualizacion.set('Consultando los precios publicados por Subacasanare…');
    this.api.crear<{ detalle: string }>('sincronizar-precios', {}, 90000)
      .pipe(finalize(() => this.sincronizando.set(false))).subscribe({
        next: ({ detalle }) => { this.mensajeActualizacion.set(detalle); this.cargar(); },
        error: (error) => this.mensajeActualizacion.set(mensajeApi(error, 'No fue posible sincronizar los precios.')),
      });
  }
}
