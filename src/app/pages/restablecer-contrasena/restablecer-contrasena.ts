import { Location } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { RecuperacionContrasenaService } from '../../services/recuperacion-contrasena';
import { mensajeApi } from '../../services/modulos';
import { IconoComponent } from '../../shared/icono';

@Component({
  selector: 'app-restablecer-contrasena',
  imports: [ReactiveFormsModule, RouterLink, IconoComponent],
  templateUrl: './restablecer-contrasena.html',
  styleUrl: './restablecer-contrasena.css',
})
export class RestablecerContrasenaComponent {
  private readonly recuperacion = inject(RecuperacionContrasenaService);
  private readonly estado = inject(Location).getState() as { correo?: string } | null;
  readonly token = inject(ActivatedRoute).snapshot.paramMap.get('token') ?? '';
  readonly formularioReset = inject(FormBuilder).nonNullable.group({
    correo: [this.estado?.correo ?? '', this.token ? [] : [Validators.required, Validators.email]],
    codigo: ['', this.token ? [] : [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
    nuevaContrasena: ['', [Validators.required, Validators.minLength(8)]],
    confirmarContrasena: ['', Validators.required],
  });
  readonly cargando = signal(false);
  readonly mensajeExito = signal('');
  readonly mensajeError = signal('');

  onSubmitPassword(): void {
    if (this.cargando()) return;
    const { correo, codigo, nuevaContrasena, confirmarContrasena } = this.formularioReset.getRawValue();
    this.formularioReset.markAllAsTouched();
    this.mensajeError.set('');
    if (nuevaContrasena.length < 8 || nuevaContrasena !== confirmarContrasena) {
      this.mensajeError.set('Ingresa y confirma la misma contraseña de al menos 8 caracteres.');
      return;
    }
    if (this.formularioReset.invalid) return;
    this.cargando.set(true);
    const solicitud = this.token
      ? this.recuperacion.restablecerContrasena(this.token, nuevaContrasena)
      : this.recuperacion.restablecerConCodigo(correo.trim(), codigo, nuevaContrasena);
    solicitud.pipe(
      finalize(() => this.cargando.set(false)),
    ).subscribe({
      next: (res) => { this.mensajeExito.set(res.message); this.formularioReset.reset(); },
      error: (error) => this.mensajeError.set(mensajeApi(error, 'No fue posible restablecer la contraseña.')),
    });
  }
}
