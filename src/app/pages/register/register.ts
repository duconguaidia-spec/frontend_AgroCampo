import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
  AbstractControl,
  ValidationErrors
} from '@angular/forms';
import { AutenticacionService, RolUsuario } from '../../services/autenticacion';
import { AccesoLayoutComponent } from '../../shared/acceso-layout/acceso-layout';
import { IconoComponent } from '../../shared/icono';
import { documentosLegales } from '../../shared/documentos-legales';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, AccesoLayoutComponent, IconoComponent],
  templateUrl: './register.html',
  styleUrl: '../../shared/acceso-layout/acceso-form.css',
})

export class RegisterComponent {
  private readonly cambios = inject(ChangeDetectorRef);
  protected readonly documentos = documentosLegales;
  registerForm: FormGroup;
  codigo = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.pattern(/^[0-9]{6}$/)] });
  correoVerificacion = '';
  mensajeCodigo = '';
  cargando = false;
  errorServidor: string | null = null;
  mostrarPassword = false;
  mostrarConfirmarPassword = false;
  tiposUsuario = ['Veterinario Registrado', 'Usuario General'];

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private autenticacion: AutenticacionService,
  ) {
    this.registerForm = this.fb.group({
      nombre: ['', [Validators.required,  Validators.minLength(3)]],
      apellido: ['', [Validators.required, Validators.minLength(3)]],
      tipoUsuario: ['', [Validators.required]],
      telefono: ['', [Validators.pattern('^[0-9]{10}$')]],
      correo: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*]).+$')
      ]],
      confirmarPassword: ['', [Validators.required]],
      aceptaTerminos: [false, Validators.requiredTrue],
      autorizaDatos: [false, Validators.requiredTrue],
    },{
      validators: this.passwordIguales
    });
  }
  passwordIguales(form: AbstractControl): ValidationErrors | null {
    const password = form.get('password')?.value;
    const confirmar = form.get('confirmarPassword')?.value;

    if (password === confirmar){
      return null;
    }
    return {
      passwordNoCoincide: true
    };
  }
  get nombre(){
    return this.registerForm.get('nombre');
  }

  get apellido() {
    return this.registerForm.get('apellido');
  }

  get tipoUsuario() {
  return this.registerForm.get('tipoUsuario');
  }

  get telefono() {
  return this.registerForm.get('telefono');
  }

  get correo() {
    return this.registerForm.get('correo');
  }

  get password() {
    return this.registerForm.get('password');
  }

  get confirmarPassword() {
    return this.registerForm.get('confirmarPassword');
  }

  registroUsuario(): void {
    if (this.cargando) return;

    // Validación: si el formulario es inválido, no se envía nada
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    if (!this.correoVerificacion) {
      this.solicitarCodigo();
      return;
    }
    if (this.codigo.invalid) {
      this.codigo.markAsTouched();
      return;
    }

    const datos = this.registerForm.getRawValue();
    const rol: RolUsuario = datos.tipoUsuario === 'Veterinario Registrado' ? 'veterinario' : 'usuario';
    this.cargando = true;
    this.errorServidor = null;
    this.autenticacion.registrarUsuario({
      nombre: datos.nombre?.trim() ?? '',
      apellido: datos.apellido?.trim() ?? '',
      telefono: datos.telefono ?? '',
      correo: this.correoVerificacion,
      contrasena: datos.password ?? '',
      codigo: this.codigo.value,
      rol,
      aceptaciones: {
        terminos: datos.aceptaTerminos,
        privacidad: datos.autorizaDatos,
        version_terminos: this.documentos.terminos.version,
        version_privacidad: this.documentos.privacidad.version,
      },
    }).subscribe({
      next: () => {
        this.registerForm.reset();
        this.codigo.reset();
        void this.router.navigate(['/login']);
      },
      error: (error) => {
        this.cargando = false;
        this.errorServidor = error.error?.message || 'No se pudo registrar la cuenta.';
        this.cambios.markForCheck();
      },
    });
  }

  solicitarCodigo(): void {
    if (this.cargando || this.correo?.invalid) return;
    const correo = this.correoVerificacion || this.correo?.value.trim();
    this.cargando = true;
    this.errorServidor = null;
    this.mensajeCodigo = '';
    this.autenticacion.solicitarCodigoRegistro(correo).subscribe({
      next: ({ message }) => {
        this.correoVerificacion = correo;
        this.mensajeCodigo = message;
        this.cargando = false;
        this.cambios.markForCheck();
      },
      error: (error) => {
        this.cargando = false;
        this.errorServidor = error.error?.message || 'No se pudo enviar el código.';
        this.cambios.markForCheck();
      },
    });
  }

  editarCorreo(): void {
    this.correoVerificacion = '';
    this.mensajeCodigo = '';
    this.errorServidor = null;
    this.codigo.reset();
  }
  inicioSesion(): void{
    this.router.navigate(['/login']);
  }
  register(): void{
    this.router.navigate(['/register']);
  }
}


