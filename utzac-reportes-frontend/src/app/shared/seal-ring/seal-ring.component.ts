import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

/**
 * Anillo-sello: el avance (resueltos / total) dibujado como el
 * anillo verde del sello UTZAC, con la cifra al centro.
 */
@Component({
  selector: 'app-seal-ring',
  templateUrl: './seal-ring.component.html',
  styleUrls: ['./seal-ring.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class SealRingComponent {
  @Input() value = 0;
  @Input() total = 0;
  @Input() size = 112;

  readonly r = 44;
  readonly c = 2 * Math.PI * 44;

  get pct(): number {
    if (!this.total) return 0;
    return Math.max(0, Math.min(1, this.value / this.total));
  }

  get offset(): number {
    return this.c * (1 - this.pct);
  }

  get pctLabel(): string {
    return `${Math.round(this.pct * 100)}%`;
  }
}
