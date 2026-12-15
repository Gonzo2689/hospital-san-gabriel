import axios, { AxiosError } from 'axios';
import type {
  AccessLog, Appointment, Doctor, InventoryItem, Patient, PatientStatus,
  Room, SessionUser, Stats
} from './types';

/** URL del backend NestJS. Se puede cambiar con VITE_API_URL en el archivo .env */
export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api';

const TOKEN_KEY = 'hsg-token';
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => sessionStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY);

export const http = axios.create({ baseURL: API_URL, timeout: 15000 });

http.interceptors.request.use(cfg => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

let onSessionExpired: (() => void) | null = null;
export const setSessionExpiredHandler = (fn: () => void) => { onSessionExpired = fn; };

http.interceptors.response.use(
  r => r,
  (err: AxiosError) => {
    const url = err.config?.url ?? '';
    if (err.response?.status === 401 && getToken() && !url.startsWith('/auth/login')) {
      clearToken();
      onSessionExpired?.();
    }
    return Promise.reject(err);
  }
);

/** Convierte cualquier error de Axios en un mensaje legible en español. */
export function mensajeError(err: unknown): string {
  const e = err as AxiosError<{ message?: string | string[] }>;
  if (!e.response) return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
  const m = e.response.data?.message;
  if (Array.isArray(m)) return m.join(' · ');
  return m || `Error ${e.response.status} del servidor.`;
}

export const errorData = (err: unknown) =>
  ((err as AxiosError).response?.data ?? {}) as {
    codigo?: string; segundosRestantes?: number; intentosRestantes?: number; message?: string | string[];
  };
export const errorStatus = (err: unknown) => (err as AxiosError).response?.status;

// ---------- Utilidades de formato ----------
const COLORS = ['teal', 'blue', 'amber', 'indigo', 'rose'];
const initialsOf = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const pad = (n: number) => String(n).padStart(2, '0');
const fmtDate = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};
const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${fmtDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

// ---------- Adaptadores API (español) -> tipos de la interfaz ----------
/* eslint-disable @typescript-eslint/no-explicit-any */
const toPatient = (p: any): Patient => ({
  id: p.id, ci: p.ci, name: p.nombre, email: p.email, phone: p.celular, age: p.edad,
  gender: p.genero, blood: p.grupoSanguineo, condition: p.diagnostico,
  status: p.estado as PatientStatus, deleted: p.eliminado, date: fmtDate(p.creadoEn),
  initials: initialsOf(p.nombre), color: p.eliminado ? 'slate' : COLORS[p.id % COLORS.length]
});
const toDoctor = (d: any): Doctor => ({
  id: d.id, name: d.nombre, specialty: d.especialidad, turno: d.turno,
  email: d.email, phone: d.celular, status: d.estado
});
const toAppointment = (c: any): Appointment => ({
  id: c.id, patient: c.pacienteNombre, ci: c.pacienteCi, doctor: `Dr(a). ${c.doctor.nombre}`,
  specialty: c.doctor.especialidad, date: c.fecha, time: c.hora, reason: c.motivo,
  status: c.estado, initials: initialsOf(c.pacienteNombre), doctorId: c.doctor.id
});
const toRoom = (h: any): Room => ({
  id: h.id, number: h.numero, area: h.area, floor: h.piso, totalBeds: h.totalCamas,
  maintenance: h.mantenimiento,
  beds: [...h.camas].sort((a: any, b: any) => a.numero - b.numero).map((c: any) => ({
    bedNumber: c.numero, patientName: c.pacienteNombre,
    admittedAt: c.ingresadoEn ? fmtDate(c.ingresadoEn) : undefined
  }))
});
const toItem = (i: any): InventoryItem => ({
  id: i.id, name: i.nombre, category: i.categoria, stock: i.stock, minStock: i.stockMinimo, unit: i.unidad
});
const toLog = (l: any): AccessLog => ({
  id: l.id, user: l.usuario, role: l.rol, ip: l.ip, event: l.evento, browser: l.navegador,
  timestamp: fmtDateTime(l.fecha)
});

export type PatientForm = {
  ci: string; name: string; email: string; phone: string; age: number;
  gender: string; blood: string; condition: string; status?: PatientStatus;
};
const patientDto = (f: PatientForm) => ({
  ci: f.ci, nombre: f.name, email: f.email, celular: f.phone, edad: f.age,
  genero: f.gender, grupoSanguineo: f.blood, diagnostico: f.condition, estado: f.status
});

export type LoginResult = { token: string; usuario: SessionUser };

// ---------- Endpoints ----------
export const api = {
  auth: {
    captcha: async () => (await http.get<{ captchaId: string; imagen: string }>('/auth/captcha')).data,
    login: async (email: string, password: string, captchaId: string, captchaTexto: string) =>
      (await http.post<LoginResult>('/auth/login', { email, password, captchaId, captchaTexto })).data,
    registro: async (nombre: string, ci: string, email: string, password: string) =>
      (await http.post<LoginResult>('/auth/registro', { nombre, ci, email, password })).data,
    recuperar: async (email: string) =>
      (await http.post<{ mensaje: string; codigoDemo?: string }>('/auth/recuperar', { email })).data,
    restablecer: async (email: string, codigo: string, nuevaPassword: string) =>
      (await http.post<{ mensaje: string }>('/auth/restablecer', { email, codigo, nuevaPassword })).data,
    logout: async () => { await http.post('/auth/logout'); },
    perfil: async () => (await http.get<SessionUser>('/auth/perfil')).data
  },
  pacientes: {
    list: async () => (await http.get('/pacientes')).data.map(toPatient) as Patient[],
    create: async (f: PatientForm) => toPatient((await http.post('/pacientes', patientDto(f))).data),
    update: async (id: number, f: PatientForm) => toPatient((await http.patch(`/pacientes/${id}`, patientDto(f))).data),
    baja: async (id: number) => { await http.delete(`/pacientes/${id}`); },
    restaurar: async (id: number) => toPatient((await http.patch(`/pacientes/${id}/restaurar`)).data)
  },
  doctores: {
    list: async () => (await http.get('/doctores')).data.map(toDoctor) as Doctor[],
    create: async (d: { name: string; specialty: string; turno: string; email: string; phone: string }) =>
      toDoctor((await http.post('/doctores', {
        nombre: d.name, especialidad: d.specialty, turno: d.turno, email: d.email, celular: d.phone
      })).data)
  },
  citas: {
    list: async () => (await http.get('/citas')).data.map(toAppointment) as Appointment[],
    ocupadas: async (doctorId: number, fecha: string) =>
      (await http.get<string[]>('/citas/ocupadas', { params: { doctorId, fecha } })).data,
    create: async (c: { doctorId: number; fecha: string; hora: string; motivo?: string; pacienteNombre?: string; pacienteCi?: string }) =>
      toAppointment((await http.post('/citas', c)).data),
    update: async (id: number, c: { hora?: string; estado?: string }) =>
      toAppointment((await http.patch(`/citas/${id}`, c)).data)
  },
  habitaciones: {
    list: async () => (await http.get('/habitaciones')).data.map(toRoom) as Room[],
    create: async (r: { numero: string; area: string; piso: string; totalCamas: number }) =>
      toRoom((await http.post('/habitaciones', r)).data),
    mantenimiento: async (id: number) => toRoom((await http.patch(`/habitaciones/${id}/mantenimiento`)).data),
    asignar: async (id: number, cama: number, pacienteNombre: string) =>
      toRoom((await http.post(`/habitaciones/${id}/camas/${cama}/asignar`, { pacienteNombre })).data),
    liberar: async (id: number, cama: number) =>
      toRoom((await http.post(`/habitaciones/${id}/camas/${cama}/liberar`)).data)
  },
  inventario: {
    list: async () => (await http.get('/inventario')).data.map(toItem) as InventoryItem[],
    create: async (i: { name: string; category: string; stock: number; minStock: number; unit: string }) =>
      toItem((await http.post('/inventario', {
        nombre: i.name, categoria: i.category, stock: i.stock, stockMinimo: i.minStock, unidad: i.unit
      })).data),
    ajustar: async (id: number, delta: number) => toItem((await http.patch(`/inventario/${id}/stock`, { delta })).data)
  },
  logs: { list: async () => (await http.get('/logs')).data.map(toLog) as AccessLog[] },
  estadisticas: { resumen: async () => (await http.get<Stats>('/estadisticas/resumen')).data },
  asistente: async (mensajes: { rol: 'user' | 'assistant'; texto: string }[]) =>
    (await http.post<{ respuesta: string }>('/asistente', { mensajes }, { timeout: 30000 })).data.respuesta,
  salud: async () => (await http.get<{ estado: string; baseDeDatos: string; version: string; uptimeSegundos: number }>('/salud')).data,
  reportePdf: async () => {
    const r = await http.get('/reportes/pacientes', { responseType: 'blob' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(r.data);
    a.download = 'reporte-pacientes-hospital-san-gabriel.pdf';
    a.click();
    URL.revokeObjectURL(a.href);
  }
};
