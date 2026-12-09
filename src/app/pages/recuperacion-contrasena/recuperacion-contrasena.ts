import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { RecuperacionContrasenaService } from '../../services/recuperacion-contrasena';
import { mensajeApi } from '../../services/modulos';
import { IconoComponent } from '../../shared/icono';

@Component({
  selector: 'app-recuperacion-contrasena',
  imports: [ReactiveFormsModule, RouterLink, IconoComponent],
  templateUrl: './recuperacion-contrasena.html',
  styleUrl: './recuperacion-contrasena.css',
})
export class RecuperacionContrasenaComponent {
  private readonly recuperacion = inject(RecuperacionContrasenaService);
  private readonly router = inject(Router);
  readonly formularioRecuperacion = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.email]] });
  readonly cargando = signal(false);
  readonly mensajeError = signal('');

  onSubmitEmail(): void {
    if (this.cargando()) return;
    if (this.formularioRecuperacion.invalid) { this.formularioRecuperacion.markAllAsTouched(); return; }
    this.cargando.set(true);
    this.mensajeError.set('');
    const correo = this.formularioRecuperacion.controls.email.value.trim();
    this.recuperacion.solicitarRecuperacion(correo)
      .pipe(finalize(() => this.cargando.set(false))).subscribe({
        next: () => void this.router.navigate(['/restablecer-contrasena'], { state: { correo } }),
        error: (error) => this.mensajeError.set(mensajeApi(error, 'No fue posible solicitar la recuperación.')),
      });
  }
}
