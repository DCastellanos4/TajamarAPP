import { HttpErrorResponse } from '@angular/common/http';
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

export function extractApiErrorMessage(error: unknown, fallback: string): string {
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
      return 'No se ha encontrado el trayecto solicitado.';
    }
  }
  return fallback;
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
