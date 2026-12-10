import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-lotes-tab',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lotes-tab.component.html'
})
export class LotesTabComponent {
  readonly lotesActivosCount = computed(
    () => this.store.lotes().filter((l) => Number(l.cantidadDisponible) > 0).length
  );

  constructor(public store: StoreService) {}
}
