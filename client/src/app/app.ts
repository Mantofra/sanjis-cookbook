import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from './core/auth.service';
import { errorMessage } from './shared/error-message';

@Component({
  imports: [RouterOutlet, RouterLink],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal("Sanji's Cookbook");
  private _router = inject(Router);
  protected authSrv = inject(AuthService);
  protected logoutError = signal<string | null>(null);

  protected onLogout(): void {
    this.logoutError.set(null);
    this.authSrv.logout().subscribe({
      next: () => this._router.navigateByUrl('/login'),
      error: (err) => this.logoutError.set(errorMessage(err)),
    });
  }
}
