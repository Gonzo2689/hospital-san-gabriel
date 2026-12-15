export type PatientStatus = 'Activo' | 'En tratamiento' | 'Alta' | 'Baja Lógica';

export type Patient = {
  id: number;
  ci: string;
  name: string;
  email: string;
  phone: string;
  age: number;
  gender: string;
  blood: string;
  condition: string;
  status: PatientStatus;
  deleted: boolean;
  date: string;
  initials: string;
  color: string;
};

export type Appointment = {
  id: number;
  patient: string;
  ci: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  reason?: string;
  status: 'Confirmada' | 'Pendiente' | 'Cancelada';
  initials: string;
  doctorId?: number;
};

export type Doctor = {
  id: number;
  name: string;
  specialty: string;
  turno: string;
  email: string;
  phone: string;
  status: 'Disponible' | 'En consulta';
};

export type BedSlot = {
  bedNumber: number;
  patientName: string | null;
  admittedAt?: string;
};

export type Room = {
  id: number;
  number: string;
  area: string;
  floor: string;
  totalBeds: number;
  maintenance: boolean;
  beds: BedSlot[];
};

export type InventoryItem = {
  id: number;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  unit: string;
};

export type AccessLog = {
  id: number;
  user: string;
  role: string;
  ip: string;
  event: 'INGRESO' | 'SALIDA' | 'INTENTO FALLIDO' | 'BLOQUEO 3 INTENTOS' | 'CLAVE RESTABLECIDA';
  browser: string;
  timestamp: string;
};

export type ChatMessage = {
  id: number;
  sender: 'bot' | 'user';
  text: string;
  time: string;
};

export type Role = 'admin' | 'user';


export type SessionUser = {
  id: number;
  nombre: string;
  email: string;
  ci: string;
  rol: Role;
};

export type Stats = {
  hoy: string;
  totales: {
    pacientesVigentes: number;
    pacientesBaja: number;
    citas: number;
    citasPendientes: number;
    doctores: number;
    insumosCriticos: number;
  };
  camas: { total: number; ocupadas: number; libres: number; ocupacionPct: number };
  citasPorDia: { fecha: string; dia: string; total: number; esHoy: boolean }[];
  citasPorEspecialidad: { especialidad: string; total: number }[];
  pacientesPorEstado: { estado: string; total: number }[];
};

