import {
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { EventoOpcion } from '../../models/trayecto';
import { getEventoFechaBadge } from '../../utils/trayecto.helpers';

@Component({
  selector: 'app-evento-selector-component',
  standalone: false,
  templateUrl: './evento-selector-component.html',
})
export class EventoSelectorComponent {
  private static _nextId = 0;

  private readonly _eventos = signal<EventoOpcion[]>([]);
  private readonly _selectedId = signal<number | null>(null);

  @ViewChild('triggerButton', { static: false })
  private triggerButton?: ElementRef<HTMLButtonElement>;

  @ViewChild('searchInput', { static: false })
  private searchInput?: ElementRef<HTMLInputElement>;

  public readonly listboxId = `evento-selector-listbox-${++EventoSelectorComponent._nextId}`;

  @Input()
  public set eventos(value: EventoOpcion[]) {
    this._eventos.set(value ?? []);
  }
  public get eventos(): EventoOpcion[] {
    return this._eventos();
  }

  @Input()
  public set selectedId(value: number | null) {
    this._selectedId.set(value ?? null);
  }
  public get selectedId(): number | null {
    return this._selectedId();
  }

  @Input() public loading = false;
  @Input() public errorMessage = '';
  @Input() public disabled = false;

  @Output() public readonly selectedChange = new EventEmitter<EventoOpcion | null>();
  @Output() public readonly retry = new EventEmitter<void>();

  public readonly isOpen = signal(false);
  public readonly searchTerm = signal('');
  public readonly activeIndex = signal(-1);
  public readonly failedImages = signal<Set<number>>(new Set());

  public readonly showSearch = computed(() => this._eventos().length > 6);

  public readonly selectedEvento = computed<EventoOpcion | null>(() => {
    const id = this._selectedId();
    if (id === null) {
      return null;
    }
    return this._eventos().find((evento) => evento.id === id) ?? null;
  });

  public readonly filteredEventos = computed<EventoOpcion[]>(() => {
    const lista = this._eventos();
    if (!this.showSearch()) {
      return lista;
    }
    const term = this.normalizar(this.searchTerm());
    if (!term) {
      return lista;
    }
    return lista.filter(
      (evento) =>
        this.normalizar(evento.nombre).includes(term) ||
        this.normalizar(evento.lugar).includes(term)
    );
  });

  public readonly activeOptionId = computed<string | null>(() => {
    const idx = this.activeIndex();
    if (!this.isOpen() || idx < 0) {
      return null;
    }
    return `${this.listboxId}-opt-${idx}`;
  });

  @HostListener('document:keydown.escape', ['$event'])
  onEscape(event: Event): void {
    if (!this.isOpen()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.closeDropdown(true);
  }

  toggleDropdown(): void {
    if (this.disabled || this.loading) {
      return;
    }
    if (this.isOpen()) {
      this.closeDropdown();
    } else {
      this.openDropdown();
    }
  }

  openDropdown(): void {
    if (this.disabled || this.loading) {
      return;
    }
    this.isOpen.set(true);
    this.searchTerm.set('');

    const currentId = this._selectedId();
    const idx =
      currentId !== null
        ? this.filteredEventos().findIndex((evento) => evento.id === currentId)
        : -1;
    this.activeIndex.set(idx >= 0 ? idx + 1 : 0);

    if (this.showSearch()) {
      setTimeout(() => {
        this.searchInput?.nativeElement.focus();
      });
    }
    this.scrollActiveIntoView();
  }

  closeDropdown(restoreFocus = false): void {
    this.isOpen.set(false);
    this.activeIndex.set(-1);
    this.searchTerm.set('');
    if (restoreFocus) {
      this.triggerButton?.nativeElement.focus();
    }
  }

  onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchTerm.set(target.value);
    this.activeIndex.set(0);
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.disabled) {
      return;
    }

    const totalOpciones = this.filteredEventos().length + 1; // +1 por "Ninguno"

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.openDropdown();
        return;
      }
      const next = Math.min(totalOpciones - 1, this.activeIndex() + 1);
      this.activeIndex.set(next);
      this.scrollActiveIntoView();
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.isOpen()) {
        this.openDropdown();
        return;
      }
      const prev = Math.max(0, this.activeIndex() - 1);
      this.activeIndex.set(prev);
      this.scrollActiveIntoView();
      return;
    }

    if (event.key === 'Enter' && this.isOpen()) {
      event.preventDefault();
      const idx = this.activeIndex();
      if (idx === 0) {
        this.seleccionar(null);
      } else if (idx > 0 && idx <= this.filteredEventos().length) {
        this.seleccionar(this.filteredEventos()[idx - 1]);
      }
    }
  }

  seleccionar(evento: EventoOpcion | null): void {
    this.selectedChange.emit(evento);
    this.closeDropdown(true);
  }

  quitarSeleccion(event: Event): void {
    event.stopPropagation();
    if (this.disabled) {
      return;
    }
    this.selectedChange.emit(null);
    this.closeDropdown(false);
  }

  reintentar(): void {
    this.retry.emit();
  }

  marcarImagenFallida(eventoId: number): void {
    this.failedImages.update((prev) => {
      const next = new Set(prev);
      next.add(eventoId);
      return next;
    });
  }

  hasFailedImage(eventoId: number): boolean {
    return this.failedImages().has(eventoId);
  }

  getFechaBadge(isoString: string): { dia: string; mes: string; horaLine: string } {
    return getEventoFechaBadge(isoString);
  }

  private normalizar(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private scrollActiveIntoView(): void {
    const id = this.activeOptionId();
    if (!id) {
      return;
    }
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
    });
  }
}
