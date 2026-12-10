import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Articulo, Lote } from '../../models';
import { ArticuloService } from '../../services/articulo.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-articulos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './articulos.component.html'
})
export class ArticulosComponent {
  readonly busqueda = signal<string>('');
  readonly categoriaFiltro = signal<number>(0);
  readonly loteFiltro = signal<string>('');
  readonly soloBajoStock = signal<boolean>(false);

  readonly lotesPorArticuloMap = computed(() => {
    const mapa = new Map<number, Lote[]>();
    for (const l of this.store.lotes()) {
      const artId = l.articulo?.idArticulo ?? l.articuloId;
      if (!artId) continue;
      const lista = mapa.get(artId) ?? [];
      lista.push(l);
      mapa.set(artId, lista);
    }
    return mapa;
  });

  readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const catId = Number(this.categoriaFiltro() || 0);
    const loteQ = this.loteFiltro().trim().toLowerCase();
    const bajo = this.soloBajoStock();
    const mapaLotes = this.lotesPorArticuloMap();

    return this.store.articulos().filter((a) => {
      const lotesArt = a.idArticulo ? mapaLotes.get(a.idArticulo) ?? [] : [];
      const cumpleTexto =
        !q ||
        a.codigoInterno.toLowerCase().includes(q) ||
        a.descripcion.toLowerCase().includes(q) ||
        (a.categoria?.nombre?.toLowerCase().includes(q) ?? false) ||
        lotesArt.some((l) => l.codigoLote.toLowerCase().includes(q));
      const cumpleCat = !catId || a.categoria?.idCategoria === catId;
      const cumpleLote = !loteQ || lotesArt.some((l) => l.codigoLote.toLowerCase().includes(loteQ));
      const cumpleStock = !bajo || Number(a.stockActual) <= Number(a.stockMinimo);
      return cumpleTexto && cumpleCat && cumpleLote && cumpleStock;
    });
  });

  editandoId: number | null = null;
  form = {
    codigoInterno: '',
    descripcion: '',
    categoriaId: 0,
    unidadId: 0,
    ubicacionId: 0,
    stockMinimo: 10,
    stockActual: 0
  };

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private articuloApi: ArticuloService
  ) {
    effect(() => {
      const cats = this.store.categorias();
      const ums = this.store.unidades();
      const ubs = this.store.ubicaciones();
      if (!this.form.categoriaId && cats.length > 0) this.form.categoriaId = cats[0].idCategoria!;
      if (!this.form.unidadId && ums.length > 0) this.form.unidadId = (ums[0].idUnidad ?? ums[0].idUnidadMedida)!;
      if (!this.form.ubicacionId && ubs.length > 0) this.form.ubicacionId = ubs[0].id!;
    });
  }

  lotesDeArticulo(articuloId: number): Lote[] {
    return (this.lotesPorArticuloMap().get(articuloId) ?? []).filter((l) => l.cantidadDisponible > 0);
  }

  guardar(): void {
    this.store.limpiarMensajes();
    const payload: Partial<Articulo> = {
      codigoInterno: this.form.codigoInterno.trim(),
      descripcion: this.form.descripcion.trim(),
      categoria: { idCategoria: Number(this.form.categoriaId), nombre: '' },
      unidadMedida: { idUnidad: Number(this.form.unidadId), nombre: '', abreviatura: '' },
      ubicacion: this.form.ubicacionId
        ? { id: Number(this.form.ubicacionId), nombre: '', codigo: '', tipo: '' }
        : null,
      stockMinimo: Number(this.form.stockMinimo)
    };
    if (!this.editandoId) {
      payload.stockActual = Number(this.form.stockActual);
    }

    const obs = this.editandoId
      ? this.articuloApi.actualizar(this.editandoId, payload)
      : this.articuloApi.crear(payload);

    obs.subscribe({
      next: () => {
        this.store.notificarExito(
          this.editandoId ? 'Artículo actualizado correctamente.' : 'Nuevo artículo registrado exitosamente.'
        );
        this.cancelarEdicion();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar el artículo'))
    });
  }

  prepararEdicion(art: Articulo): void {
    this.editandoId = art.idArticulo!;
    this.form = {
      codigoInterno: art.codigoInterno,
      descripcion: art.descripcion,
      categoriaId: art.categoria?.idCategoria ?? 0,
      unidadId: art.unidadMedida?.idUnidad ?? art.unidadMedida?.idUnidadMedida ?? 0,
      ubicacionId: art.ubicacion?.id ?? 0,
      stockMinimo: art.stockMinimo,
      stockActual: art.stockActual
    };
  }

  cancelarEdicion(): void {
    this.editandoId = null;
    this.form = {
      codigoInterno: '',
      descripcion: '',
      categoriaId: this.store.categorias()[0]?.idCategoria ?? 0,
      unidadId: this.store.unidades()[0]?.idUnidad ?? this.store.unidades()[0]?.idUnidadMedida ?? 0,
      ubicacionId: this.store.ubicaciones()[0]?.id ?? 0,
      stockMinimo: 10,
      stockActual: 0
    };
  }

  eliminar(art: Articulo): void {
    if (!this.store.confirmarEliminacion(`el artículo "${art.codigoInterno} — ${art.descripcion}"`)) return;
    this.store.limpiarMensajes();
    this.articuloApi.eliminar(art.idArticulo!).subscribe({
      next: () => {
        this.store.notificarExito('Artículo eliminado correctamente.');
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar un artículo con lotes o historial de Kardex asociado.')
        )
    });
  }
}
