import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-kardex-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './kardex-tab.component.html'
})
export class KardexTabComponent {
  readonly articuloId = signal<number>(0);
  readonly tipo = signal<string>('TODOS');
  readonly desde = signal<string>('');
  readonly hasta = signal<string>('');
  readonly ascendente = signal<boolean>(true);

  readonly kardexFiltrado = computed(() => {
    const artId = this.articuloId();
    const tipo = this.tipo();
    const desde = this.desde();
    const hasta = this.hasta();
    const asc = this.ascendente();

    const lista = this.store.kardex().filter((k) => {
      const okArt = !artId || k.articulo?.idArticulo === artId;
      const okTipo =
        tipo === 'TODOS' ||
        (k.tipoMovimiento || '').toUpperCase().includes(tipo.toUpperCase());
      const fechaSolo = (k.fechaMovimiento || '').slice(0, 10);
      const okDesde = !desde || fechaSolo >= desde;
      const okHasta = !hasta || fechaSolo <= hasta;
      return okArt && okTipo && okDesde && okHasta;
    });

    return [...lista].sort((a, b) => {
      const cmp = (a.fechaMovimiento || '').localeCompare(b.fechaMovimiento || '') || a.idKardex - b.idKardex;
      return asc ? cmp : -cmp;
    });
  });

  constructor(public store: StoreService) {}
}
