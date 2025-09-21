import { Component, Inject } from '@angular/core';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-html-snackbar',
  template: `
    <div class="flex flex-col gap-3">
      <div [innerHTML]="safeHtml"></div>
      <button class="self-end" mat-button mat-raised-button (click)="snackBarRef.dismiss()">Close</button>

    </div>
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
