import { HttpErrorResponse } from '@angular/common/http';
import { ESTADO_RESERVA_ESTILOS } from '../models/reserva';
import {
  DIAS_SEMANA_OPCIONES,
  ESTADO_TRAYECTO_ESTILOS,
  MODALIDAD_OPCIONES,
} from '../models/trayecto';

const DIA_LABEL_A_CODIGO = new Map<string, string>(
  DIAS_SEMANA_OPCIONES.flatMap((d) => [
    [d.code.toLowerCase(), d.code],
    [d.label.toLowerCase(), d.code],
  ])
);

const CODIGO_A_DIA_LABEL = new Map<string, string>(
  DIAS_SEMANA_OPCIONES.map((d) => [d.code, d.label])
);

const MODALIDAD_LABELS = new Map<string, string>(
  MODALIDAD_OPCIONES.map((m) => [m.value.toLowerCase(), m.label])
);

const BIZUM_CONCEPTO_MAX_LENGTH = 35;

export function extractApiErrorMessage(
  error: unknown,
  fallback: string,
  notFoundMessage = 'No se ha encontrado el recurso solicitado.'
): string {
  if (error instanceof HttpErrorResponse) {
    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }
    if (error.error && typeof error.error === 'object') {
      const body = error.error as Record<string, unknown>;
      const directMsg = body['mensaje'] ?? body['detail'] ?? body['title'] ?? body['message'];
      if (typeof directMsg === 'string' && directMsg.trim()) {
        return directMsg;
      }
      const errors = body['errors'];
      if (errors && typeof errors === 'object') {
        for (const value of Object.values(errors as Record<string, unknown>)) {
          if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
            return value[0];
          }
        }
      }
    }
    if (error.status === 0) {
      return 'No se pudo conectar con el servidor. Comprueba que la API esté activa.';
    }
    if (error.status === 401) {
      return 'Tu sesión ha caducado o no es válida. Inicia sesión de nuevo.';
    }
    if (error.status === 403) {
      return 'No tienes permisos para realizar esta acción.';
    }
    if (error.status === 404) {
      return notFoundMessage;
    }
  }
  return fallback;
}

export function extractApiErrorCode(error: unknown): string | null {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    const code = (error.error as Record<string, unknown>)['code'];
    return typeof code === 'string' && code.trim() ? code.trim() : null;
  }
  return null;
}

export function formatFechaHoraEs(isoString: string | null | undefined): string {
  if (!isoString) {
    return 'Fecha por confirmar';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toLocalIsoSeconds(dateTimeLocal: string): string {
  const clean = dateTimeLocal.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(clean)) {
    return `${clean}:00`;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(clean)) {
    return clean;
  }
  return clean.replace(/Z$/i, '').slice(0, 19);
}

export function toDateTimeLocalInput(isoString: string | null | undefined): string {
  if (!isoString) {
    return '';
  }
  return isoString.replace(/Z$/i, '').slice(0, 16);
}

export function getNowDateTimeLocalMin(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getModalidadLabel(modalidad: string | null | undefined): string {
  if (!modalidad) {
    return 'Sin modalidad';
  }
  return MODALIDAD_LABELS.get(modalidad.toLowerCase()) ?? modalidad;
}

export function getTurnoLabel(turno: string | null | undefined): string {
  const value = turno?.trim() ?? '';
  if (!value) {
    return '';
  }
  const lower = value.toLowerCase();
  if (lower === 'manana' || lower === 'mañana') {
    return 'Mañana';
  }
  if (lower === 'tarde') {
    return 'Tarde';
  }
  return value;
}

export function getEstadoBadge(
  estado: string | null | undefined,
  plazasDisponibles?: number
): { label: string; classes: string } {
  const key = estado?.trim() || '';
  if (key && ESTADO_TRAYECTO_ESTILOS[key]) {
    return ESTADO_TRAYECTO_ESTILOS[key];
  }
  if (plazasDisponibles === 0) {
    return ESTADO_TRAYECTO_ESTILOS['Completo'];
  }
  return {
    label: key || 'Desconocido',
    classes: 'bg-slate-800/80 border-slate-700/80 text-slate-300',
  };
}

export function getReservaEstadoBadge(
  estado: string | null | undefined
): { label: string; classes: string } {
  const key = estado?.trim() || '';
  if (key && ESTADO_RESERVA_ESTILOS[key]) {
    return ESTADO_RESERVA_ESTILOS[key];
  }
  return {
    label: key || 'Desconocido',
    classes: 'bg-slate-800/80 border-slate-700/80 text-slate-300',
  };
}

export function parseDiasSemana(raw: string | null | undefined): string[] {
  if (!raw?.trim()) {
    return [];
  }
  const tokens = raw
    .split(',')
    .map((item) => DIA_LABEL_A_CODIGO.get(item.trim().toLowerCase()))
    .filter((code): code is string => Boolean(code));

  const selectedSet = new Set(tokens);
  return DIAS_SEMANA_OPCIONES.map((d) => d.code).filter((code) => selectedSet.has(code));
}

export function serializeDiasSemana(codes: readonly string[]): string | null {
  const selectedSet = new Set(codes);
  const ordered = DIAS_SEMANA_OPCIONES.map((d) => d.code).filter((code) => selectedSet.has(code));
  return ordered.length > 0 ? ordered.join(',') : null;
}

export function getDiasSemanaLabels(raw: string | null | undefined): string[] {
  if (!raw?.trim()) {
    return [];
  }
  return raw
    .split(',')
    .map((token) => {
      const trimmed = token.trim();
      const code = DIA_LABEL_A_CODIGO.get(trimmed.toLowerCase());
      return code ? (CODIGO_A_DIA_LABEL.get(code) ?? trimmed) : trimmed;
    })
    .filter(Boolean);
}

export function buildWhatsAppUrl(
  telefono: string | null | undefined,
  texto?: string
): string | null {
  if (!telefono?.trim()) {
    return null;
  }
  const digits = telefono.replace(/\D+/g, '');
  if (!digits) {
    return null;
  }
  const normalized = digits.length === 9 ? `34${digits}` : digits;
  const base = `https://wa.me/${normalized}`;
  return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
}

export function isoUtcToDateTimeLocalInput(isoString: string | null | undefined): string {
  if (!isoString) {
    return '';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function getEventoFechaBadge(
  isoString: string | null | undefined
): { dia: string; mes: string; horaLine: string } {
  if (!isoString) {
    return { dia: '--', mes: '---', horaLine: 'Fecha por confirmar' };
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { dia: '--', mes: '---', horaLine: 'Fecha por confirmar' };
  }
  const dia = new Intl.DateTimeFormat('es-ES', { day: '2-digit' }).format(date);
  const mes = new Intl.DateTimeFormat('es-ES', { month: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim()
    .toUpperCase();
  const weekdayRaw = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim();
  const weekday = weekdayRaw ? weekdayRaw.charAt(0).toUpperCase() + weekdayRaw.slice(1) : '';
  const hora = new Intl.DateTimeFormat('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);

  return { dia, mes, horaLine: weekday ? `${weekday}, ${hora}` : hora };
}

export function formatEurosEs(valor: number | null | undefined): string {
  const num = typeof valor === 'number' && Number.isFinite(valor) ? valor : 0;
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
  return `${formatted} €`;
}

export function formatImporteBizumCopia(valor: number | null | undefined): string {
  const num = typeof valor === 'number' && Number.isFinite(valor) ? valor : 0;
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(num);
}

export function normalizeTelefonoBizum(telefono: string | null | undefined): string {
  if (!telefono?.trim()) {
    return '';
  }
  return telefono.trim().replace(/\s+/g, '');
}

export function buildConceptoBizumCorto(
  conceptoRaw: string | null | undefined,
  destino?: string | null,
  fechaHoraSalida?: string | null
): string {
  const limpio = conceptoRaw?.trim().replace(/\s+/g, ' ') ?? '';
  if (limpio && limpio.length <= BIZUM_CONCEPTO_MAX_LENGTH) {
    return limpio;
  }

  let fechaCorta = '';
  if (fechaHoraSalida) {
    const date = new Date(fechaHoraSalida);
    if (!Number.isNaN(date.getTime())) {
      const dia = new Intl.DateTimeFormat('es-ES', { day: '2-digit' }).format(date);
      const mesRaw = new Intl.DateTimeFormat('es-ES', { month: 'short' })
        .format(date)
        .replace(/\./g, '')
        .trim();
      const mes = mesRaw ? mesRaw.charAt(0).toUpperCase() + mesRaw.slice(1).toLowerCase() : '';
      fechaCorta = `${dia}${mes}`;
    }
  }

  const lugarBase = (destino?.trim() || limpio.replace(/^TajamarApp\s*/i, '') || 'Tajamar')
    .replace(/\s+/g, ' ')
    .trim();

  const sufijoFecha = fechaCorta ? ` ${fechaCorta}` : '';
  const maxLugarLen = Math.max(6, BIZUM_CONCEPTO_MAX_LENGTH - 'T-Llevo '.length - sufijoFecha.length);
  const lugarAcotado = lugarBase.slice(0, maxLugarLen).trim();

  return `T-Llevo ${lugarAcotado}${sufijoFecha}`.slice(0, BIZUM_CONCEPTO_MAX_LENGTH).trim();
}

export async function copyTextToClipboard(texto: string): Promise<boolean> {
  if (!texto) {
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Continúa al fallback con textarea si el navegador bloquea Clipboard API
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = texto;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatNumeroEs(
  valor: number | null | undefined,
  decimales = 1
): string {
  const num = typeof valor === 'number' && Number.isFinite(valor) ? valor : 0;
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(num);
}