import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { EMPTY, catchError, finalize, switchMap, tap } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { SiteFooterComponent } from '../../shared/site-footer/site-footer';
import { SiteHeaderComponent } from '../../shared/site-header/site-header';
import { IconoComponent } from '../../shared/icono';
import { AutenticacionService, PerfilCuenta } from '../../services/autenticacion';
import { ImagenesService } from '../../services/imagenes';
import { mensajeApi } from '../../services/modulos';

@Component({
  selector: 'app-perfil',
  standalone: true,
  imports: [FormsModule, SiteHeaderComponent, SiteFooterComponent, IconoComponent],
  templateUrl: './perfil.html',
  styleUrl: './perfil.css',
})
export class PerfilComponent implements OnInit {
  private readonly auth = inject(AutenticacionService);
  private readonly imagenes = inject(ImagenesService);
  protected readonly error = signal('');
  protected readonly cargando = signal(true);
  protected readonly subiendo = signal(false);
  protected readonly guardando = signal(false);
  protected readonly guardado = signal(false);
  protected readonly perfil = signal<PerfilCuenta | null>(null);
  protected readonly edicion = signal<PerfilCuenta | null>(null);
  protected readonly ocupado = computed(() => this.subiendo() || this.guardando());
  protected readonly intereses = ['Maíz', 'Trigo', 'Ganado bovino', 'Irrigación', 'Agricultura sostenible', 'Plagas'];
  protected mostrarModalFoto = false;

  ngOnInit(): void {
    this.auth.obtenerPerfil().pipe(finalize(() => this.cargando.set(false))).subscribe({
      next: (perfil) => this.perfil.set(perfil),
      error: (error) => this.error.set(mensajeApi(error, 'No fue posible cargar tu perfil.')),
    });
  }

  protected iniciarEdicion(): void {
    const perfil = this.perfil();
    if (!perfil || this.ocupado()) return;
    this.error.set('');
    this.guardado.set(false);
    this.edicion.set({ ...perfil });
  }

  protected cancelarEdicion(): void {
    if (this.ocupado()) return;
    this.error.set('');
    this.edicion.set(null);
  }

  protected alternarInteres(borrador: PerfilCuenta, interes: string): void {
    borrador.intereses = borrador.intereses.includes(interes)
      ? borrador.intereses.filter((activo) => activo !== interes)
      : [...borrador.intereses, interes];
  }

  protected onFotoSeleccionada(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    const perfil = this.perfil();
    if (!archivo || !perfil || this.edicion() || this.ocupado()) return;
    this.subiendo.set(true);
    this.error.set('');
    this.guardado.set(false);
    this.imagenes.subir(archivo).pipe(
      switchMap((foto) => this.guardarPerfil({ ...perfil, foto })),
      finalize(() => this.subiendo.set(false)),
    ).subscribe({
      error: (error: Error) => this.error.set(error.message),
    });
  }

  protected guardar(): void {
    const borrador = this.edicion();
    if (!borrador || this.ocupado()) return;
    this.error.set('');
    this.guardarPerfil(borrador).subscribe();
  }

  private guardarPerfil(perfil: PerfilCuenta) {
    const { nombre, apellido, telefono, ubicacion, foto, intereses } = perfil;
    const datos = { nombre, apellido, telefono, ubicacion, foto: foto ?? '', intereses };
    this.guardando.set(true);
    return this.auth.guardarPerfil(datos).pipe(
      tap(() => {
        this.perfil.set({ ...perfil, ...datos });
        this.edicion.set(null);
        this.guardado.set(true);
      }),
      catchError((error) => {
        this.error.set(mensajeApi(error, 'No fue posible guardar el perfil.'));
        return EMPTY;
      }),
      finalize(() => this.guardando.set(false)),
    );
  }

  protected abrirModalFoto(): void {
    if (this.perfil()?.foto) {
      this.mostrarModalFoto = true;
    }
  }

  protected cerrarModalFoto(): void {
    this.mostrarModalFoto = false;
  }
}
