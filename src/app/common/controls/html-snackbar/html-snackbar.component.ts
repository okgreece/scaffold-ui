import { Component, Inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-html-snackbar',
  template: `
    <span [innerHTML]="safeHtml"></span>
    <button mat-button (click)="snackBarRef.dismiss()">Close</button>
  `,
  standalone: true,
  imports: [MatButtonModule]
})
export class HtmlSnackbarComponent {
  safeHtml: SafeHtml;

  constructor(
    @Inject(MAT_SNACK_BAR_DATA) public data: string,
    public snackBarRef: MatSnackBarRef<HtmlSnackbarComponent>,
    sanitizer: DomSanitizer
  ) {
    this.safeHtml = sanitizer.bypassSecurityTrustHtml(data);
  }
}
