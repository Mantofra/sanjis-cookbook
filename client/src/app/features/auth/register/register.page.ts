import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/auth.service';
import { errorMessage } from '../../../shared/error-message';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterModule],
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
})
export class RegisterPage implements OnInit {
  private _fb = inject(FormBuilder);
  private _destroyRef = inject(DestroyRef);
  private _authService = inject(AuthService);
  private router = inject(Router);

  protected form = this._fb.nonNullable.group({
    email: ['', { validators: [Validators.required, Validators.email] }],
    password: ['', { validators: [Validators.required, Validators.minLength(8)] }],
    displayName: ['', { validators: [Validators.required, Validators.maxLength(50)] }],
  });

  protected submitting = signal<boolean>(false);

  protected serverError = signal<string | null>(null);
  protected serverDetails = signal<string[]>([]);

  ngOnInit(): void {
    this.form.valueChanges.pipe(takeUntilDestroyed(this._destroyRef)).subscribe(() => {
      this.serverError.set(null);
      this.serverDetails.set([]);
    });
  }

  protected onSubmit(): void {
    if (this.form.valid) {
      this.submitting.set(true);
      const { email, password, displayName } = this.form.getRawValue();
      this._authService.register(email, password, displayName).subscribe({
        next: () => this.router.navigateByUrl('/recipes'),
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.serverError.set(errorMessage(err));
          if (err.status === 400) {
            this.serverDetails.set(
              Object.values(err.error?.error?.details ?? {}).flat() as string[],
            );
          }
        },
      });
    }
  }
}
