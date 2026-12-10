import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent implements OnInit {
  username = 'admin';
  password = 'Admin2026*';
  cargando = false;
  errorMsg: string | null = null;
  infoMsg: string | null = null;

  constructor(
    private auth: AuthService,
    private store: StoreService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const motivo = this.route.snapshot.queryParamMap.get('motivo');
    if (motivo === 'inactividad') {
      this.infoMsg = 'Tu sesión se cerró automáticamente por inactividad para proteger tu cuenta.';
    } else if (motivo === 'expirada') {
      this.infoMsg = 'Tu sesión ha expirado. Por favor, vuelve a iniciar sesión.';
    }
  }

  seleccionar(user: string, pass: string): void {
    this.username = user;
    this.password = pass;
    this.errorMsg = null;
  }

  iniciarSesion(): void {
    this.errorMsg = null;
    this.infoMsg = null;
    this.cargando = true;
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: (res) => {
        this.cargando = false;
        this.store.notificarExito(`Bienvenido a la Intranet, ${res.nombreCompleto}`);
        this.store.cargarDatos();
        this.router.navigate(['/resumen']);
      },
      error: (err) => {
        this.cargando = false;
        this.errorMsg = this.store.extraerError(
          err,
          'Credenciales incorrectas o servidor no disponible'
        );
      }
    });
  }
}
