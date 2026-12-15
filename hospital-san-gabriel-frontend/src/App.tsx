import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertCircle, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown,
  ChevronLeft, ChevronRight, Clock3, Download, FileText, Filter, HeartPulse,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Search, Settings,
  ShieldCheck, Stethoscope, Users, X, Package, UserRound, CalendarCheck,
  BedDouble, Lock, Eye, EyeOff, RefreshCw, KeyRound, History, Server,
  ExternalLink, Printer, RotateCcw, Sparkles, Send, Bot, CheckCircle2,
  AlertTriangle, ShieldAlert, Cpu, Globe, Code2, Container, Minus, Wrench
} from 'lucide-react';

import { api, clearToken, errorData, errorStatus, getToken, mensajeError, setSessionExpiredHandler, setToken, API_URL } from './api';
import type { AccessLog, Appointment, ChatMessage, Doctor, InventoryItem, Patient, PatientStatus, Role, Room, SessionUser, Stats } from './types';


// --- HORARIOS DISPONIBLES DE CONSULTA ---
const TIME_SLOTS = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00',
  '10:30', '11:00', '11:30', '14:00', '14:30', '15:00',
  '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
];

const navAdmin = [
  {
    label: 'ATENCIÓN CLÍNICA',
    items: [
      ['Panel principal', LayoutDashboard],
      ['Pacientes (CRUD)', Users],
      ['Citas médicas', CalendarDays],
      ['Personal médico', Stethoscope]
    ]
  },
  {
    label: 'ADMINISTRACIÓN Y AUDITORÍA',
    items: [
      ['Habitaciones', BedDouble],
      ['Farmacia e Insumos', Package],
      ['Reportes PDF y Estadísticas', FileText],
      ['Logs de Acceso', History]
    ]
  },
  {
    label: 'ARQUITECTURA Y ENLACES',
    items: [
      ['API Swagger & Despliegue', Server],
      ['Configuración', Settings]
    ]
  }
];

function getRoomAvailability(room: Room): {
  freeBeds: number;
  occupiedBeds: number;
  label: string;
  badgeClass: 'confirmed' | 'pending' | 'cancelled' | 'neutral';
} {
  if (room.maintenance) {
    return { freeBeds: 0, occupiedBeds: 0, label: 'En mantenimiento', badgeClass: 'neutral' };
  }
  const occupiedBeds = room.beds.filter(b => b.patientName !== null).length;
  const freeBeds = room.totalBeds - occupiedBeds;

  if (freeBeds === 0) {
    return { freeBeds: 0, occupiedBeds, label: 'Ocupado', badgeClass: 'cancelled' };
  }
  if (freeBeds === room.totalBeds) {
    return { freeBeds, occupiedBeds, label: room.totalBeds === 1 ? 'Disponible (1 cama)' : `Disponible (${freeBeds} camas)`, badgeClass: 'confirmed' };
  }
  return { freeBeds, occupiedBeds, label: freeBeds === 1 ? '1 cama disponible' : `${freeBeds} camas disponibles`, badgeClass: 'pending' };
}

function getInventoryStatus(item: InventoryItem): {
  label: 'Disponible' | 'Stock bajo' | 'Agotado';
  badgeClass: 'confirmed' | 'pending' | 'cancelled';
} {
  if (item.stock <= 0) return { label: 'Agotado', badgeClass: 'cancelled' };
  if (item.stock <= item.minStock) return { label: 'Stock bajo', badgeClass: 'pending' };
  return { label: 'Disponible', badgeClass: 'confirmed' };
}

function formatDateDisplay(isoDate: string): string {
  if (!isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function GabrielBotIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="botGrad" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
        <linearGradient id="visorGrad" x1="16" y1="24" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
      </defs>
      <line x1="32" y1="6" x2="32" y2="14" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="32" cy="5" r="4" fill="#38bdf8" />
      <rect x="6" y="25" width="6" height="14" rx="3" fill="#0284c7" />
      <rect x="52" y="25" width="6" height="14" rx="3" fill="#0284c7" />
      <rect x="12" y="14" width="40" height="36" rx="12" fill="url(#botGrad)" stroke="#bae6fd" strokeWidth="2" />
      <rect x="30" y="17" width="4" height="8" rx="1" fill="#ffffff" />
      <rect x="28" y="19" width="8" height="4" rx="1" fill="#ffffff" />
      <rect x="17" y="27" width="30" height="16" rx="7" fill="url(#visorGrad)" />
      <circle cx="25" cy="35" r="3.2" fill="#38bdf8" />
      <circle cx="39" cy="35" r="3.2" fill="#38bdf8" />
      <circle cx="26" cy="34" r="1" fill="#ffffff" />
      <circle cx="40" cy="34" r="1" fill="#ffffff" />
      <path d="M29 38.5C30.2 40 33.8 40 35 38.5" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M23 50H41L38 56H26L23 50Z" fill="#0f766e" />
    </svg>
  );
}

function evaluatePasswordStrength(pwd: string): {
  level: 'Vacía' | 'Débil' | 'Intermedia' | 'Fuerte';
  score: number;
  color: string;
  hint: string;
} {
  if (!pwd) return { level: 'Vacía', score: 0, color: '#cbd5e1', hint: 'Ingresa una contraseña para evaluar su seguridad.' };
  let score = 0;
  if (pwd.length >= 8) score += 1;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score += 1;
  if (/[0-9]/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

  if (score <= 1 || pwd.length < 6) {
    return { level: 'Débil', score: 33, color: '#ef4444', hint: 'Débil: Usa al menos 8 caracteres, mayúsculas, números y símbolos.' };
  }
  if (score === 2 || score === 3) {
    return { level: 'Intermedia', score: 66, color: '#f59e0b', hint: 'Intermedia: Añade un carácter especial (!@#$%) para máxima seguridad.' };
  }
  return { level: 'Fuerte', score: 100, color: '#10b981', hint: 'Fuerte: Lista para cifrado con bcrypt/Argon2 en NestJS.' };
}

function todayLabel(): string {
  const t = new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/La_Paz' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function monthLabel(): string {
  const t = new Date().toLocaleDateString('es-BO', { month: 'long', year: 'numeric', timeZone: 'America/La_Paz' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function todayISO(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/La_Paz' });
}

function getBrowserName(): string {
  const ua = navigator.userAgent;
  if (ua.includes('Edg')) return 'Microsoft Edge';
  if (ua.includes('Chrome')) return 'Google Chrome';
  if (ua.includes('Firefox')) return 'Mozilla Firefox';
  if (ua.includes('Safari')) return 'Apple Safari';
  return 'Navegador Web';
}

function App() {
  const [role, setRole] = useState<Role | null>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const currentUserEmail = currentUser?.email ?? '';
  const [booting, setBooting] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [apiError, setApiError] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [apiHealth, setApiHealth] = useState<{ estado: string; baseDeDatos: string; version: string; uptimeSegundos: number } | null>(null);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'recover'>('login');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [captchaId, setCaptchaId] = useState('');
  const [captchaImg, setCaptchaImg] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');

  const [lockSeconds, setLockSeconds] = useState(0);
  const [authError, setAuthError] = useState('');

  const [regName, setRegName] = useState('');
  const [regCi, setRegCi] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [recoverEmail, setRecoverEmail] = useState('');
  const [recoverStep, setRecoverStep] = useState<1 | 2>(1);
  const [recoverCode, setRecoverCode] = useState('');
  const [recoverNewPwd, setRecoverNewPwd] = useState('');
  const [recoverDemoCode, setRecoverDemoCode] = useState('');

  const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);

  const [page, setPage] = useState('Panel principal');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [patients, setPatients] = useState<Patient[]>([]);

  const [appointments, setAppointments] = useState<Appointment[]>([]);

  const [doctors, setDoctors] = useState<Doctor[]>([]);

  const [rooms, setRooms] = useState<Room[]>([]);

  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  const [query, setQuery] = useState('');
  const [patientFilter, setPatientFilter] = useState('Activos');
  const [modal, setModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [notice, setNotice] = useState('');

  const [patientCi, setPatientCi] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientCondition, setPatientCondition] = useState('');
  const [patientGender, setPatientGender] = useState('Femenino');
  const [patientBlood, setPatientBlood] = useState('O+');
  const [patientStatus, setPatientStatus] = useState<PatientStatus>('Activo');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [doctorModal, setDoctorModal] = useState(false);
  const [doctorName, setDoctorName] = useState('');
  const [doctorSpecialty, setDoctorSpecialty] = useState('');
  const [doctorTurno, setDoctorTurno] = useState('Mañana (08:00 - 14:00)');
  const [doctorEmail, setDoctorEmail] = useState('');
  const [doctorPhone, setDoctorPhone] = useState('');

  const [appointmentModal, setAppointmentModal] = useState(false);
  const [appPatientName, setAppPatientName] = useState('');
  const [appPatientCi, setAppPatientCi] = useState('');
  const [appDoctorId, setAppDoctorId] = useState<number>(0);
  const [appDate, setAppDate] = useState(todayISO());
  const [appTime, setAppTime] = useState('09:00');
  const [appReason, setAppReason] = useState('');
  const [appDateFilter, setAppDateFilter] = useState('');
  const [busyTimes, setBusyTimes] = useState<string[]>([]);

  const [assignRoomModal, setAssignRoomModal] = useState<{ room: Room; bedNumber: number } | null>(null);
  const [bedPatientInput, setBedPatientInput] = useState('');

  const [newRoomModal, setNewRoomModal] = useState(false);
  const [newRoomNumber, setNewRoomNumber] = useState('');
  const [newRoomArea, setNewRoomArea] = useState('Medicina Interna');
  const [newRoomFloor, setNewRoomFloor] = useState('Piso 1');
  const [newRoomBeds, setNewRoomBeds] = useState(2);
  const [roomFilter, setRoomFilter] = useState<'Todas' | 'Con camas libres' | 'Ocupadas'>('Todas');

  const [inventoryModal, setInventoryModal] = useState(false);
  const [invName, setInvName] = useState('');
  const [invCategory, setInvCategory] = useState('Insumos');
  const [invStock, setInvStock] = useState('50');
  const [invMinStock, setInvMinStock] = useState('20');
  const [invUnit, setInvUnit] = useState('unidades');
  const [invFilter, setInvFilter] = useState<'Todos' | 'Stock bajo' | 'Agotado'>('Todos');

  const [pdfModal, setPdfModal] = useState(false);

  const [botOpen, setBotOpen] = useState(false);
  const [botInput, setBotInput] = useState('');
  const [botTyping, setBotTyping] = useState(false);
  const botScrollRef = useRef<HTMLDivElement>(null);
  const [botMessages, setBotMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'bot',
      text: '¡Hola! Soy GabrielBot, el asistente inteligente del Hospital San Gabriel (La Paz). Puedo informarte en tiempo real sobre horarios de citas disponibles, camas libres por sala, stock de farmacia o especialistas de turno.',
      time: '09:45'
    }
  ]);


  const bedStats = useMemo(() => {
    const activeRooms = rooms.filter(r => !r.maintenance);
    const totalBeds = activeRooms.reduce((acc, r) => acc + r.totalBeds, 0);
    const occupiedBeds = activeRooms.reduce(
      (acc, r) => acc + r.beds.filter(b => b.patientName !== null).length,
      0
    );
    const freeBeds = totalBeds - occupiedBeds;
    const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    return { totalBeds, occupiedBeds, freeBeds, occupancyPct };
  }, [rooms]);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds(prev => {
        if (prev <= 1) {
          setAuthError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  useEffect(() => {
    botScrollRef.current?.scrollTo({ top: botScrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [botMessages, botTyping, botOpen]);

  const noticeTimer = useRef<number | undefined>(undefined);
  const showNotice = (msg: string) => {
    setNotice(msg);
    window.clearTimeout(noticeTimer.current); // evita que un aviso anterior borre el nuevo
    noticeTimer.current = window.setTimeout(() => setNotice(''), 4200);
  };

  const resetSession = () => {
    clearToken();
    setRole(null);
    setCurrentUser(null);
    setPatients([]); setAppointments([]); setDoctors([]); setRooms([]); setInventory([]);
    setAccessLogs([]); setStats(null); setApiError('');
  };

  const refreshCaptcha = async () => {
    setCaptchaInput('');
    try {
      const c = await api.auth.captcha();
      setCaptchaId(c.captchaId);
      setCaptchaImg(c.imagen);
    } catch {
      setCaptchaId('');
      setCaptchaImg('');
    }
  };

  const loadAll = async (rol: Role) => {
    setLoadingData(true);
    setApiError('');
    try {
      if (rol === 'admin') {
        const [pac, doc, cit, hab, inv] = await Promise.all([
          api.pacientes.list(), api.doctores.list(), api.citas.list(), api.habitaciones.list(), api.inventario.list()
        ]);
        setPatients(pac); setDoctors(doc); setAppointments(cit); setRooms(hab); setInventory(inv);
      } else {
        const [doc, cit, hab] = await Promise.all([api.doctores.list(), api.citas.list(), api.habitaciones.list()]);
        setDoctors(doc); setAppointments(cit); setRooms(hab);
      }
    } catch (err) {
      setApiError(mensajeError(err));
    } finally {
      setLoadingData(false);
    }
  };

  const enterSession = (user: SessionUser) => {
    setCurrentUser(user);
    setRole(user.rol);
    setPage(user.rol === 'admin' ? 'Panel principal' : 'Mi portal');
    loadAll(user.rol);
  };

  // Al abrir la app: restaura la sesión si hay token vigente y prepara el CAPTCHA
  useEffect(() => {
    setSessionExpiredHandler(() => {
      resetSession();
      setAuthError('Tu sesión expiró. Vuelve a iniciar sesión.');
      refreshCaptcha();
    });
    (async () => {
      if (getToken()) {
        try {
          enterSession(await api.auth.perfil());
        } catch {
          clearToken();
        }
      }
      setBooting(false);
      refreshCaptcha();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Estadísticas reales: se recalculan en el servidor cuando cambian los datos
  useEffect(() => {
    if (role !== 'admin' || loadingData) return;
    api.estadisticas.resumen().then(setStats).catch(() => undefined);
  }, [role, loadingData, patients, appointments, rooms, inventory, doctors]);

  const fetchLogs = async () => {
    try {
      setAccessLogs(await api.logs.list());
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  useEffect(() => {
    if (role === 'admin' && (page === 'Logs de Acceso' || page === 'API Swagger & Despliegue' || page === 'Panel principal')) {
      fetchLogs();
    }
    if (role === 'admin' && page === 'API Swagger & Despliegue') {
      api.salud().then(setApiHealth).catch(() => setApiHealth(null));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, page]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockSeconds > 0) return;
    if (!captchaId) {
      setAuthError('No se pudo cargar el CAPTCHA. Revisa la conexión con el servidor.');
      refreshCaptcha();
      return;
    }
    try {
      const res = await api.auth.login(loginEmail.trim(), loginPassword, captchaId, captchaInput.trim());
      setToken(res.token);
      setAuthError('');
      setLoginPassword('');
      enterSession(res.usuario);
      showNotice(`Bienvenido al sistema del Hospital San Gabriel (${res.usuario.rol === 'admin' ? 'Administrador' : 'Paciente'}).`);
    } catch (err) {
      const d = errorData(err);
      if (errorStatus(err) === 423) {
        setLockSeconds(d.segundosRestantes ?? 30);
        setAuthError('Cuenta bloqueada temporalmente por 3 intentos fallidos.');
      } else {
        setAuthError(mensajeError(err));
      }
      refreshCaptcha();
    }
  };

  const handleLogout = async () => {
    try { await api.auth.logout(); } catch { /* si falla igual cerramos la sesión local */ }
    resetSession();
    setAuthTab('login');
    setLoginEmail('');
    setLoginPassword('');
    refreshCaptcha();
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const strength = evaluatePasswordStrength(regPassword);
    if (strength.level === 'Débil' || strength.level === 'Vacía') {
      showNotice('La contraseña es muy débil. Debe ser Intermedia o Fuerte.');
      return;
    }
    try {
      const res = await api.auth.registro(regName.trim(), regCi.trim(), regEmail.trim(), regPassword);
      setToken(res.token);
      setRegPassword('');
      enterSession(res.usuario);
      showNotice(`Cuenta creada con contraseña ${strength.level}. ¡Bienvenido!`);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (recoverStep === 1) {
      try {
        const res = await api.auth.recuperar(recoverEmail.trim());
        setRecoverDemoCode(res.codigoDemo ?? '');
        setRecoverStep(2);
        showNotice(res.mensaje);
      } catch (err) {
        showNotice(mensajeError(err));
      }
    } else {
      const strength = evaluatePasswordStrength(recoverNewPwd);
      if (strength.level === 'Débil' || strength.level === 'Vacía') {
        showNotice('Usa una contraseña Intermedia o Fuerte.');
        return;
      }
      try {
        const res = await api.auth.restablecer(recoverEmail.trim(), recoverCode.trim(), recoverNewPwd);
        setRecoverStep(1);
        setRecoverCode('');
        setRecoverNewPwd('');
        setRecoverDemoCode('');
        setAuthTab('login');
        showNotice(res.mensaje);
      } catch (err) {
        showNotice(mensajeError(err));
      }
    }
  };

  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      const matchesSearch = (p.name + ' ' + p.ci + ' ' + p.email + ' ' + p.condition)
        .toLowerCase()
        .includes(query.toLowerCase());
      if (!matchesSearch) return false;
      if (patientFilter === 'Activos') return !p.deleted;
      if (patientFilter === 'Baja Lógica') return p.deleted;
      if (patientFilter === 'Todos') return true;
      return !p.deleted && p.status === patientFilter;
    });
  }, [patients, query, patientFilter]);

  const openNewPatientModal = () => {
    setEditingPatient(null);
    setPatientCi('');
    setPatientName('');
    setPatientEmail('');
    setPatientPhone('');
    setPatientAge('');
    setPatientCondition('');
    setPatientGender('Femenino');
    setPatientBlood('O+');
    setPatientStatus('Activo');
    setFormErrors({});
    setModal(true);
  };

  const openEditPatientModal = (p: Patient) => {
    setEditingPatient(p);
    setPatientCi(p.ci);
    setPatientName(p.name);
    setPatientEmail(p.email);
    setPatientPhone(p.phone);
    setPatientAge(String(p.age));
    setPatientCondition(p.condition);
    setPatientGender(p.gender);
    setPatientBlood(p.blood);
    setPatientStatus(p.status);
    setFormErrors({});
    setModal(true);
  };

  const validatePatientForm = () => {
    const errs: Record<string, string> = {};
    if (!/^[0-9]{5,10}(\s?[A-Z]{2})?$/i.test(patientCi.trim())) {
      errs.ci = 'CI inválido. Ej: 6849201 LP.';
    }
    if (patientName.trim().length < 4) {
      errs.name = 'Ingresa el nombre completo (mínimo 4 caracteres).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(patientEmail.trim())) {
      errs.email = 'Correo electrónico inválido.';
    }
    if (!/^[67][0-9]{7}$/.test(patientPhone.replace(/\s+/g, ''))) {
      errs.phone = 'Celular boliviano inválido (8 dígitos iniciando en 6 o 7).';
    }
    const ageNum = Number(patientAge);
    if (!patientAge || isNaN(ageNum) || ageNum < 0 || ageNum > 115) {
      errs.age = 'Edad debe estar entre 0 y 115 años.';
    }
    if (!patientCondition.trim()) {
      errs.condition = 'Especifica el diagnóstico o motivo.';
    }
    setFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const savePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePatientForm()) {
      showNotice('Corrige los errores marcados en el formulario.');
      return;
    }
    const form = {
      ci: patientCi.trim().toUpperCase(),
      name: patientName.trim(),
      email: patientEmail.trim(),
      phone: patientPhone.replace(/\s+/g, ''),
      age: Number(patientAge),
      gender: patientGender,
      blood: patientBlood,
      condition: patientCondition.trim(),
      status: editingPatient ? patientStatus : undefined
    };
    try {
      if (editingPatient) {
        const saved = await api.pacientes.update(editingPatient.id, form);
        setPatients(prev => prev.map(p => (p.id === saved.id ? saved : p)));
        showNotice('Historia clínica actualizada.');
      } else {
        const saved = await api.pacientes.create(form);
        setPatients(prev => [saved, ...prev]);
        showNotice('Paciente registrado correctamente.');
      }
      setModal(false);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const logicalDeletePatient = async (id: number) => {
    try {
      await api.pacientes.baja(id);
      setPatients(prev => prev.map(p => (p.id === id ? { ...p, deleted: true, status: 'Baja Lógica', color: 'slate' } : p)));
      showNotice('Baja lógica aplicada (el registro se conserva).');
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const restorePatient = async (id: number) => {
    try {
      const saved = await api.pacientes.restaurar(id);
      setPatients(prev => prev.map(p => (p.id === id ? saved : p)));
      showNotice('Paciente reactivado.');
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const exportCsv = () => {
    const csv = [
      'ID,CI_SEGIP,Nombre,Correo,Celular_BO,Edad,Diagnostico,Estado,Eliminado_Logico',
      ...patients.map(
        p => `${p.id},"${p.ci}","${p.name}",${p.email},${p.phone},${p.age},"${p.condition}",${p.status},${p.deleted ? 'SI' : 'NO'}`
      )
    ].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'pacientes-hospital-san-gabriel-lapaz.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    showNotice('Archivo CSV exportado correctamente.');
  };

  const openAppointmentModal = (preselectedDoctor?: Doctor) => {
    const doc = preselectedDoctor || doctors[0];
    if (!doc) {
      showNotice('Aún no hay médicos disponibles para agendar.');
      return;
    }
    setAppDoctorId(doc.id);
    setAppPatientName(role === 'user' ? currentUser?.nombre ?? '' : '');
    setAppPatientCi(role === 'user' ? currentUser?.ci ?? '' : '');
    setAppDate(todayISO());
    setAppReason('');
    setAppointmentModal(true);
  };

  // Horas ocupadas del médico y fecha elegidos (consulta al servidor)
  useEffect(() => {
    if (!appointmentModal || !appDoctorId || !appDate) return;
    let cancelado = false;
    api.citas.ocupadas(Number(appDoctorId), appDate)
      .then(horas => {
        if (cancelado) return;
        setBusyTimes(horas);
        setAppTime(prev => (horas.includes(prev) ? TIME_SLOTS.find(t => !horas.includes(t)) ?? prev : prev));
      })
      .catch(() => { if (!cancelado) setBusyTimes([]); });
    return () => { cancelado = true; };
  }, [appointmentModal, appDoctorId, appDate]);

  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedDoc = doctors.find(d => d.id === Number(appDoctorId));
    if (!selectedDoc) return;
    if (!appPatientName.trim() || !appPatientCi.trim()) {
      showNotice('Ingresa el nombre y CI del paciente.');
      return;
    }
    try {
      const saved = await api.citas.create({
        doctorId: selectedDoc.id,
        fecha: appDate,
        hora: appTime,
        motivo: appReason.trim() || undefined,
        pacienteNombre: role === 'admin' ? appPatientName.trim() : undefined,
        pacienteCi: role === 'admin' ? appPatientCi.trim() : undefined
      });
      setAppointments(prev =>
        [...prev, saved].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      );
      setAppointmentModal(false);
      showNotice(`Cita agendada para el ${formatDateDisplay(appDate)} a las ${appTime} hrs.`);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const patchAppointment = async (id: number, cambios: { hora?: string; estado?: string }, mensaje: string) => {
    try {
      const saved = await api.citas.update(id, cambios);
      setAppointments(prev =>
        prev.map(a => (a.id === id ? saved : a)).sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      );
      showNotice(mensaje);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const updateAppointmentTime = (id: number, newTime: string) =>
    patchAppointment(id, { hora: newTime }, `Hora de cita reprogramada a las ${newTime} hrs.`);

  const replaceRoom = (saved: Room) => setRooms(prev => prev.map(r => (r.id === saved.id ? saved : r)));

  const handleAssignBed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignRoomModal || !bedPatientInput.trim()) return;
    const { room, bedNumber } = assignRoomModal;
    try {
      replaceRoom(await api.habitaciones.asignar(room.id, bedNumber, bedPatientInput.trim()));
      showNotice(`Cama ${bedNumber} de ${room.number} asignada a ${bedPatientInput.trim()}.`);
      setAssignRoomModal(null);
      setBedPatientInput('');
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const releaseBed = async (roomId: number, bedNumber: number) => {
    try {
      replaceRoom(await api.habitaciones.liberar(roomId, bedNumber));
      showNotice(`Alta médica registrada: Cama ${bedNumber} liberada.`);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const toggleRoomMaintenance = async (roomId: number) => {
    try {
      replaceRoom(await api.habitaciones.mantenimiento(roomId));
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const handleAddRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomNumber.trim()) return;
    try {
      const created = await api.habitaciones.create({
        numero: newRoomNumber.trim(), area: newRoomArea, piso: newRoomFloor, totalCamas: Number(newRoomBeds)
      });
      setRooms(prev => [...prev, created]);
      setNewRoomModal(false);
      setNewRoomNumber('');
      showNotice(`${created.number} creada con ${created.totalBeds} cama(s).`);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const adjustStock = async (id: number, delta: number) => {
    try {
      const saved = await api.inventario.ajustar(id, delta);
      setInventory(prev => prev.map(i => (i.id === id ? saved : i)));
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const handleAddInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim()) return;
    try {
      const created = await api.inventario.create({
        name: invName.trim(),
        category: invCategory,
        stock: Math.max(0, Number(invStock) || 0),
        minStock: Math.max(1, Number(invMinStock) || 10),
        unit: invUnit.trim() || 'unidades'
      });
      setInventory(prev => [created, ...prev]);
      setInventoryModal(false);
      setInvName('');
      showNotice(`Insumo "${created.name}" añadido al inventario.`);
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const addDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorName.trim() || !doctorSpecialty.trim() || !doctorEmail.includes('@') || !/^[67][0-9]{7}$/.test(doctorPhone.replace(/\s+/g, ''))) {
      showNotice('Verifica los datos del médico (celular boliviano de 8 dígitos).');
      return;
    }
    try {
      const created = await api.doctores.create({
        name: doctorName.trim(),
        specialty: doctorSpecialty.trim(),
        turno: doctorTurno,
        email: doctorEmail.trim(),
        phone: doctorPhone.replace(/\s+/g, '')
      });
      setDoctors(ds => [...ds, created]);
      setDoctorModal(false);
      setDoctorName('');
      setDoctorSpecialty('');
      setDoctorEmail('');
      setDoctorPhone('');
      showNotice('Especialista médico añadido al plantel.');
    } catch (err) {
      showNotice(mensajeError(err));
    }
  };

  const handleSendBotMessage = async (customPrompt?: string) => {
    if (botTyping) return;
    const textToSend = (customPrompt ?? botInput).trim();
    if (!textToSend) return;

    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const userMsg: ChatMessage = { id: Date.now(), sender: 'user', text: textToSend, time: timeStr };

    const q = textToSend.toLowerCase();
    let reply =
      'Puedo asistirte con información en tiempo real del Hospital San Gabriel (Villa Copacabana, La Paz): disponibilidad de camas por habitación, horarios de citas médicas, stock de farmacia o especialistas de turno.';

    if (q.includes('horario') || q.includes('ubicacion') || q.includes('direccion') || q.includes('donde')) {
      reply =
        'El Hospital San Gabriel está ubicado en Av. Tito Yupanqui N° 2201, zona Villa Copacabana, La Paz - Bolivia. Emergencias atiende 24/7 y Consulta Externa de lunes a sábado de 07:30 a 18:30.';
    } else if (q.includes('cita') || q.includes('turno') || q.includes('hora')) {
      const todayApps = appointments.filter(a => a.status !== 'Cancelada');
      const nextThree = todayApps
        .slice(0, 3)
        .map(a => `${formatDateDisplay(a.date)} ${a.time} (${a.patient} con ${a.doctor})`)
        .join('; ');
      reply = `Hay ${todayApps.length} citas activas registradas. Próximos turnos: ${nextThree || 'Sin citas programadas'}. Puedes agendar o cambiar la hora desde "Citas médicas".`;
    } else if (q.includes('medico') || q.includes('especialidad') || q.includes('doctor')) {
      const avail = doctors.filter(d => d.status === 'Disponible').map(d => `Dr(a). ${d.name} (${d.specialty})`).join(', ');
      reply = `Actualmente tenemos ${doctors.filter(d => d.status === 'Disponible').length} médicos disponibles: ${avail || 'Todos en consulta actualmente'}.`;
    } else if (q.includes('cama') || q.includes('habitacion') || q.includes('ocupacion') || q.includes('sala')) {
      const roomsWithSpace = rooms
        .filter(r => !r.maintenance && getRoomAvailability(r).freeBeds > 0)
        .map(r => `${r.number} (${r.area}: ${getRoomAvailability(r).label})`)
        .join(', ');
      reply = `Ocupación actual: ${bedStats.occupancyPct}% (${bedStats.occupiedBeds}/${bedStats.totalBeds} camas ocupadas, ${bedStats.freeBeds} libres). Salas con espacio: ${roomsWithSpace || 'Todas las salas ocupadas'}.`;
    } else if ((q.includes('insumo') || q.includes('farmacia') || q.includes('medicamento') || q.includes('stock')) && role !== 'admin') {
      reply = 'La información de farmacia e insumos es de acceso exclusivo para el personal autorizado.';
    } else if (q.includes('insumo') || q.includes('farmacia') || q.includes('medicamento') || q.includes('stock')) {
      const lowOrOut = inventory.filter(i => i.stock <= i.minStock);
      reply =
        lowOrOut.length > 0
          ? `Alerta de Farmacia: ${lowOrOut.map(i => `${i.name} (${i.stock} ${i.unit})`).join(', ')} requieren reposición.`
          : 'Todo el inventario de farmacia e insumos cuenta con stock óptimo.';
    } else if (q.includes('baja') || q.includes('eliminar') || q.includes('crud')) {
      reply =
        'En el módulo "Pacientes (CRUD)", al pulsar "Baja Lógica" el registro cambia a estado "Baja Lógica" sin borrarse físicamente, cumpliendo normas de auditoría clínica.';
    }

    setBotMessages(prev => [...prev, userMsg]);
    if (!customPrompt) setBotInput('');
    setBotTyping(true);

    // 1) Intenta con la IA (Claude, vía el backend). 2) Si no está disponible, usa las respuestas por reglas.
    let finalReply = reply;
    try {
      const historial = [...botMessages, userMsg]
        .filter(m => m.id !== 1)
        .slice(-10)
        .map(m => ({ rol: m.sender === 'user' ? ('user' as const) : ('assistant' as const), texto: m.text }));
      finalReply = await api.asistente(historial);
    } catch {
      /* respaldo: respuesta por reglas calculada arriba */
    }
    setBotTyping(false);
    const botMsg: ChatMessage = { id: Date.now() + 1, sender: 'bot', text: finalReply, time: timeStr };
    setBotMessages(prev => [...prev, botMsg]);
  };

  const selectPage = (p: string) => {
    setPage(p);
    setMobileOpen(false);
    setQuery('');
  };

  if (booting) {
    return (
      <div className="splash">
        <div className="brand-mark"><HeartPulse size={28} /></div>
        <b>Hospital San Gabriel</b>
        <span>Conectando con el servidor…</span>
      </div>
    );
  }

  if (!role) {
    const pwdStrength = evaluatePasswordStrength(regPassword);
    const recoverStrength = evaluatePasswordStrength(recoverNewPwd);

    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="brand login-brand">
            <div className="brand-mark">
              <HeartPulse size={25} />
            </div>
            <div>
              <b>
                Hospital <span>San Gabriel</span>
              </b>
              <small>LA PAZ · BOLIVIA · SISTEMA CLÍNICO</small>
            </div>
          </div>

          <div className="auth-tabs">
            <button className={authTab === 'login' ? 'active' : ''} onClick={() => setAuthTab('login')}>
              Iniciar Sesión
            </button>
            <button className={authTab === 'register' ? 'active' : ''} onClick={() => setAuthTab('register')}>
              Registrar Usuario
            </button>
            <button className={authTab === 'recover' ? 'active' : ''} onClick={() => setAuthTab('recover')}>
              Recuperar Clave
            </button>
          </div>

          {authTab === 'login' && (
            <form className="auth-form" onSubmit={handleLoginSubmit}>
              <div className="login-welcome">
                <div className="eyebrow">ACCESO SEGURO CON AUDITORÍA</div>
                <h1>Ingreso al Sistema</h1>
                <p>Autenticación protegida con CAPTCHA, control de intentos y registro de bitácora.</p>
              </div>

              {lockSeconds > 0 && (
                <div className="alert-box danger">
                  <ShieldAlert size={20} />
                  <div>
                    <b>Sistema bloqueado por seguridad (3 intentos fallidos)</b>
                    <span>Podrás volver a intentar en 00:{String(lockSeconds).padStart(2, '0')} segundos.</span>
                  </div>
                </div>
              )}

              {authError && lockSeconds === 0 && (
                <div className="alert-box warning">
                  <AlertTriangle size={18} />
                  <span>{authError}</span>
                </div>
              )}

              <label>
                Correo Institucional
                <input
                  type="email"
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                  placeholder="usuario@hospitalsangabriel.bo"
                  disabled={lockSeconds > 0}
                  required
                />
              </label>

              <label>
                Contraseña
                <div className="pwd-input-wrap">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={loginPassword}
                    onChange={e => setLoginPassword(e.target.value)}
                    placeholder="••••••••••••"
                    disabled={lockSeconds > 0}
                    required
                  />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} tabIndex={-1}>
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              <div className="captcha-box">
                <div className="captcha-top">
                  <span className="captcha-title"><ShieldCheck size={15} /> Verificación de seguridad</span>
                  <div className="captcha-badge"><small>SG-CAPTCHA</small></div>
                </div>
                <div className="captcha-challenge">
                  <div className="captcha-img" title="Código de seguridad">
                    {captchaImg ? <img src={captchaImg} alt="Código CAPTCHA" /> : <span>Cargando…</span>}
                  </div>
                  <button type="button" className="icon-button" onClick={refreshCaptcha} title="Generar nuevo código">
                    <RefreshCw size={15} />
                  </button>
                  <input
                    type="text"
                    placeholder="Escribe el código"
                    value={captchaInput}
                    onChange={e => setCaptchaInput(e.target.value)}
                    disabled={lockSeconds > 0}
                    maxLength={6}
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="primary-btn full-btn" disabled={lockSeconds > 0}>
                <Lock size={16} />
                {lockSeconds > 0 ? `Bloqueado (${lockSeconds}s)` : 'Ingresar al Sistema'}
              </button>

              <div className="demo-credentials">
                <b>Cuentas de demostración (el CAPTCHA se escribe a mano):</b>
                <div className="demo-btns">
                  <button type="button" onClick={() => { setLoginEmail('admin@hospitalsangabriel.bo'); setLoginPassword('SanGabriel2026!'); }}>
                    Cargar Admin
                  </button>
                  <button type="button" onClick={() => { setLoginEmail('paciente@hospitalsangabriel.bo'); setLoginPassword('Paciente2026!'); }}>
                    Cargar Paciente
                  </button>
                  <button type="button" className="fail-sim" onClick={() => setLoginPassword('clave_incorrecta')}>
                    Simular Error
                  </button>
                </div>
              </div>
            </form>
          )}

          {authTab === 'register' && (
            <form className="auth-form" onSubmit={handleRegisterSubmit}>
              <div className="login-welcome">
                <div className="eyebrow">ALTA DE CUENTA Y CIFRADO</div>
                <h1>Registro de Usuario</h1>
                <p>Validación dinámica de robustez de contraseña (Débil, Intermedia o Fuerte).</p>
              </div>

              <div className="form-row">
                <label>
                  Nombre Completo
                  <input value={regName} onChange={e => setRegName(e.target.value)} placeholder="Ej. Dr. Juan Pérez" required />
                </label>
                <label>
                  Carnet de Identidad (SEGIP)
                  <input value={regCi} onChange={e => setRegCi(e.target.value)} placeholder="Ej. 6849201 LP" required />
                </label>
              </div>

              <label>
                Correo Electrónico
                <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="usuario@correo.com" required />
              </label>

              <label>
                Contraseña
                <input
                  type="password"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  placeholder="Mín. 8 caracteres, mayúsculas, números y símbolos"
                  required
                />
              </label>

              <div className="strength-meter">
                <div className="strength-head">
                  <span>Nivel de seguridad:</span>
                  <b style={{ color: pwdStrength.color }}>{pwdStrength.level}</b>
                </div>
                <div className="strength-bar">
                  <i style={{ width: `${pwdStrength.score}%`, backgroundColor: pwdStrength.color }} />
                </div>
                <small>{pwdStrength.hint}</small>
              </div>

              <button type="submit" className="primary-btn full-btn">
                <ShieldCheck size={16} /> Crear Cuenta Segura
              </button>
            </form>
          )}

          {authTab === 'recover' && (
            <form className="auth-form" onSubmit={handleRecoverSubmit}>
              <div className="login-welcome">
                <div className="eyebrow">PROTOCOLO DE RECUPERACIÓN</div>
                <h1>¿Olvidaste tu contraseña?</h1>
                <p>Flujo de recuperación mediante token temporal enviado al correo registrado.</p>
              </div>

              {recoverStep === 1 ? (
                <>
                  <label>
                    Correo Electrónico Registrado
                    <input
                      type="email"
                      value={recoverEmail}
                      onChange={e => setRecoverEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                      required
                    />
                  </label>
                  <button type="submit" className="primary-btn full-btn">
                    <KeyRound size={16} /> Enviar Token de Recuperación
                  </button>
                </>
              ) : (
                <>
                  <div className="alert-box info">
                    <CheckCircle2 size={18} />
                    <span>
                      Si <b>{recoverEmail}</b> está registrado, se generó un código de 6 dígitos válido por 10 minutos.
                      {recoverDemoCode && <> <br />Modo demostración, tu código es: <b>{recoverDemoCode}</b></>}
                    </span>
                  </div>
                  <label>
                    Código OTP recibido
                    <input value={recoverCode} onChange={e => setRecoverCode(e.target.value)} placeholder="000000" maxLength={6} inputMode="numeric" required />
                  </label>
                  <label>
                    Nueva Contraseña
                    <input
                      type="password"
                      value={recoverNewPwd}
                      onChange={e => setRecoverNewPwd(e.target.value)}
                      placeholder="Nueva contraseña segura"
                      required
                    />
                  </label>
                  <div className="strength-meter">
                    <div className="strength-head">
                      <span>Fortaleza nueva clave:</span>
                      <b style={{ color: recoverStrength.color }}>{recoverStrength.level}</b>
                    </div>
                    <div className="strength-bar">
                      <i style={{ width: `${recoverStrength.score}%`, backgroundColor: recoverStrength.color }} />
                    </div>
                  </div>
                  <button type="submit" className="primary-btn full-btn">
                    <Check size={16} /> Restablecer Contraseña
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        <div className="login-side-art">
          <div className="art-circle">
            <HeartPulse size={84} />
          </div>
          <div className="hospital-tag">LA PAZ · BOLIVIA · DESDE 1986</div>
          <h2>Hospital San Gabriel</h2>
          <p>
            Plataforma integral de gestión clínica, historias médicas digitales, auditoría de accesos y asistencia inteligente para la población paceña.
          </p>
          <div className="art-pills">
            <span>Emergencias 24/7</span>
            <span>SEGIP Validado</span>
            <span>Auditoria JWT</span>
            <span>Asistente IA</span>
          </div>
        </div>

        {notice && <div className="toast"><Check size={17} />{notice}</div>}
      </div>
    );
  }

  const activePatientsCount = patients.filter(p => !p.deleted).length;
  const logicalDeletedCount = patients.filter(p => p.deleted).length;

  const filteredAppointments = appointments.filter(a => {
    const matchesSearch = (a.patient + ' ' + a.ci + ' ' + a.doctor + ' ' + a.specialty + ' ' + a.time)
      .toLowerCase()
      .includes(query.toLowerCase());
    if (!matchesSearch) return false;
    if (appDateFilter && a.date !== appDateFilter) return false;
    return true;
  });

  const filteredRooms = rooms.filter(r => {
    const avail = getRoomAvailability(r);
    if (roomFilter === 'Con camas libres') return !r.maintenance && avail.freeBeds > 0;
    if (roomFilter === 'Ocupadas') return !r.maintenance && avail.freeBeds === 0;
    return true;
  });

  const filteredInventory = inventory.filter(item => {
    const st = getInventoryStatus(item);
    const matchesSearch = (item.name + ' ' + item.category).toLowerCase().includes(query.toLowerCase());
    if (!matchesSearch) return false;
    if (invFilter === 'Stock bajo') return st.label === 'Stock bajo';
    if (invFilter === 'Agotado') return st.label === 'Agotado';
    return true;
  });

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <HeartPulse size={23} />
          </div>
          <div>
            <b>
              San <span>Gabriel</span>
            </b>
            <small>HOSPITAL · LA PAZ, BO</small>
          </div>
          <button className="close-side" onClick={() => setMobileOpen(false)}>
            <X size={19} />
          </button>
        </div>

        <div className="side-scroll">
          {(role === 'admin'
            ? navAdmin
            : [
                {
                  label: 'PORTAL DEL PACIENTE',
                  items: [
                    ['Mi portal', LayoutDashboard],
                    ['Mis citas', CalendarDays],
                    ['Directorio médico', Stethoscope]
                  ]
                }
              ]
          ).map(group => (
            <div className="nav-group" key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map(([label, Icon]) => {
                const I = Icon as React.ElementType;
                return (
                  <button
                    key={label as string}
                    className={`nav-item ${page === label ? 'active' : ''}`}
                    onClick={() => selectPage(label as string)}
                  >
                    <I size={18} />
                    <span>{label as string}</span>
                    {label === 'Citas médicas' && <em>{appointments.length}</em>}
                    {label === 'Habitaciones' && <em>{bedStats.freeBeds} libres</em>}
                    {label === 'Logs de Acceso' && <em>{accessLogs.length}</em>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <div className="help-card" onClick={() => setBotOpen(true)} style={{ cursor: 'pointer' }}>
            <div className="help-icon">
              <GabrielBotIcon size={24} />
            </div>
            <b>Asistente GabrielBot IA</b>
            <p>Consulta horarios de citas, camas disponibles o stock al instante.</p>
            <button type="button">
              Abrir chat inteligente <ChevronRight size={14} />
            </button>
          </div>

          <div className="profile-mini">
            <div className="avatar avatar-teal">{(currentUser?.nombre ?? '').split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase() || (role === 'admin' ? 'SG' : 'PA')}</div>
            <div className="profile-info">
              <b>{currentUser?.nombre ?? (role === 'admin' ? 'Dirección Médica' : 'Paciente')}</b>
              <small>{currentUserEmail}</small>
            </div>
            <button title="Cerrar sesión y registrar salida" onClick={handleLogout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && <div className="overlay" onClick={() => setMobileOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Abrir menú">
            <Menu />
          </button>
          <div className="breadcrumb">
            Hospital San Gabriel (La Paz) <span>/</span> <b>{page}</b>
          </div>
          <div className="top-actions">
            <div className="date-chip">
              <CalendarDays size={16} /> {todayLabel()} · La Paz
            </div>
            <button className="icon-button notification" onClick={() => showNotice('Sistema conectado · Sin alertas críticas pendientes.')}>
              <Bell size={19} />
              <i />
            </button>
            <div className="top-user">
              <div className="avatar avatar-teal">{(currentUser?.nombre ?? '').split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase() || (role === 'admin' ? 'SG' : 'PA')}</div>
              <div>
                <b>{currentUser?.nombre ?? 'Usuario'}</b>
                <small>{role === 'admin' ? 'Rol: Administrador' : 'Rol: Usuario'}</small>
              </div>
            </div>
          </div>
        </header>

        <div className="content">
          {apiError && (
            <div className="alert-box danger api-alert">
              <ShieldAlert size={20} />
              <div>
                <b>Sin conexión con el servidor</b>
                <span>{apiError}</span>
              </div>
              <button className="outline-btn" onClick={() => role && loadAll(role)}>
                <RefreshCw size={14} /> Reintentar
              </button>
            </div>
          )}
          {loadingData && <div className="loading-bar" />}
          {role === 'user' && page === 'Mi portal' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PORTAL DEL PACIENTE · HOSPITAL SAN GABRIEL</div>
                  <h1>Bienvenido a tu Portal de Salud</h1>
                  <p>Villa Copacabana, La Paz · Consulta especialidades y reserva tus fichas con fecha y hora.</p>
                </div>
                <button className="primary-btn" onClick={() => openAppointmentModal()}>
                  <Plus size={16} /> Reservar Cita con Hora
                </button>
              </div>

              <section className="stats-grid">
                <Stat icon={<CalendarCheck />} label="Citas programadas" value={String(appointments.length)} trend="Activo" note="en agenda" color="teal" />
                <Stat icon={<Stethoscope />} label="Especialistas disponibles" value={String(doctors.filter(d => d.status === 'Disponible').length)} trend="Hoy" note="turno mañana/tarde" color="blue" />
                <Stat icon={<HeartPulse />} label="Emergencias" value="24/7" trend="Abierto" note="Av. Tito Yupanqui" color="green" />
                <Stat icon={<BedDouble />} label="Camas disponibles" value={String(bedStats.freeBeds)} trend={`${bedStats.totalBeds} total`} note="internación" color="amber" />
              </section>

              <div className="panel full-panel">
                <div className="panel-head">
                  <div>
                    <h3>Especialidades Médicas Destacadas</h3>
                    <p>Selecciona un especialista y elige la hora exacta de tu consulta.</p>
                  </div>
                  <button className="outline-btn" onClick={() => selectPage('Directorio médico')}>
                    Ver directorio completo <ArrowUpRight size={15} />
                  </button>
                </div>
                <div className="doctor-grid" style={{ marginTop: 14 }}>
                  {doctors.slice(0, 3).map(d => (
                    <div className="panel doctor-card" key={d.id}>
                      <div className="doctor-avatar avatar-teal">
                        {d.name.split(' ').map(x => x[0]).slice(0, 2).join('')}
                      </div>
                      <span className={`status ${d.status === 'Disponible' ? 'confirmed' : 'pending'}`}>{d.status}</span>
                      <h3>Dr(a). {d.name}</h3>
                      <p>{d.specialty}</p>
                      <small style={{ color: '#64748b', display: 'block', marginBottom: 10 }}>{d.turno}</small>
                      <button
                        className="outline-btn"
                        disabled={d.status !== 'Disponible'}
                        onClick={() => openAppointmentModal(d)}
                      >
                        Elegir fecha y hora
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {role === 'user' && page === 'Mis citas' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">MIS CONSULTAS</div>
                  <h1>Mis Citas Médicas</h1>
                  <p>Historial y seguimiento de fichas reservadas con fecha y hora exacta.</p>
                </div>
                <button className="primary-btn" onClick={() => openAppointmentModal()}>
                  <Plus size={16} /> Agendar nueva cita
                </button>
              </div>
              <div className="panel full-panel">
                <div className="appointment-list large">
                  {appointments.map(a => (
                    <div className="appointment-row" key={a.id}>
                      <div className="time-col">
                        <b>{a.time}</b>
                        <small style={{ fontSize: 10, color: '#64748b' }}>{formatDateDisplay(a.date)}</small>
                      </div>
                      <div className="appointment-person">
                        <div className="avatar avatar-teal">{a.initials}</div>
                        <div>
                          <b>{a.doctor} · {a.specialty}</b>
                          <small>Paciente: {a.patient} · Motivo: {a.reason || 'Consulta externa'}</small>
                        </div>
                      </div>
                      <span className={`status ${a.status === 'Confirmada' ? 'confirmed' : a.status === 'Pendiente' ? 'pending' : 'cancelled'}`}>
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {role === 'user' && page === 'Directorio médico' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">PLANTEL MÉDICO · LA PAZ</div>
                  <h1>Directorio de Especialistas</h1>
                  <p>Reserva una ficha de atención eligiendo fecha y hora disponible.</p>
                </div>
              </div>
              <div className="doctor-grid">
                {doctors.map(d => (
                  <div className="panel doctor-card" key={d.id}>
                    <div className="doctor-avatar avatar-teal">
                      {d.name.split(' ').map(x => x[0]).slice(0, 2).join('')}
                    </div>
                    <span className={`status ${d.status === 'Disponible' ? 'confirmed' : 'pending'}`}>{d.status}</span>
                    <h3>Dr(a). {d.name}</h3>
                    <p>{d.specialty}</p>
                    <small style={{ display: 'block', color: '#64748b', marginBottom: 12 }}>{d.turno}</small>
                    <div className="doctor-meta">
                      <span>Tel: {d.phone}</span>
                      <button
                        disabled={d.status !== 'Disponible'}
                        onClick={() => openAppointmentModal(d)}
                      >
                        Reservar hora <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {role === 'admin' && page === 'Panel principal' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">HOSPITAL SAN GABRIEL · VILLA COPACABANA, LA PAZ</div>
                  <h1>Panel de Control Clínico</h1>
                  <p>Resumen operativo en tiempo real, estadísticas de atención y disponibilidad de camas.</p>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button className="outline-btn" onClick={() => openAppointmentModal()}>
                    <Clock3 size={16} /> Agendar Cita
                  </button>
                  <button className="outline-btn" onClick={() => setPdfModal(true)}>
                    <Printer size={16} /> Reporte PDF
                  </button>
                  <button className="primary-btn" onClick={openNewPatientModal}>
                    <Plus size={17} /> Nuevo Paciente
                  </button>
                </div>
              </div>

              <section className="stats-grid">
                <Stat icon={<Users />} label="Pacientes activos" value={String(activePatientsCount)} trend={`${patients.filter(p => !p.deleted && p.status === 'En tratamiento').length} en tratamiento`} note="padrón vigente" color="teal" />
                <Stat icon={<CalendarCheck />} label="Citas agendadas" value={String(appointments.filter(a => a.status !== 'Cancelada').length)} trend={`${appointments.filter(a => a.status === 'Pendiente').length} pendientes`} note="por confirmar" color="blue" />
                <Stat icon={<Stethoscope />} label="Médicos de turno" value={String(doctors.length)} trend={`${doctors.filter(d => d.status === 'Disponible').length} libres`} note="médicos disponibles ahora" color="green" />
                <Stat
                  icon={<BedDouble />}
                  label="Ocupación de camas"
                  value={`${bedStats.occupancyPct}%`}
                  trend={`${bedStats.freeBeds} libres`}
                  note={`${bedStats.occupiedBeds}/${bedStats.totalBeds} ocupadas`}
                  color="amber"
                />
              </section>

              <section className="dashboard-grid">
                <div className="panel activity-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Citas por día</h3>
                      <p>Datos reales de la agenda: 3 días antes y después de hoy</p>
                    </div>
                    <span className="tag">{monthLabel()}</span>
                  </div>
                  <div className="chart-legend">
                    <span><i className="dot teal-dot" /> Citas agendadas (no canceladas)</span>
                  </div>
                  <ActivityChart data={stats?.citasPorDia ?? []} />
                </div>

                <div className="panel appointments-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Agenda de Consultas</h3>
                      <p>Turnos con fecha y hora</p>
                    </div>
                    <button className="text-link" onClick={() => selectPage('Citas médicas')}>
                      Ver todas <ChevronRight size={15} />
                    </button>
                  </div>
                  <div className="appointment-list">
                    {appointments.slice(0, 4).map(a => (
                      <div className="appointment-row" key={a.id}>
                        <div className="time-col">
                          <b>{a.time}</b>
                          <small style={{ fontSize: 10, color: '#64748b' }}>{formatDateDisplay(a.date).slice(0, 5)}</small>
                        </div>
                        <div className="appointment-person">
                          <div className="avatar avatar-teal">{a.initials}</div>
                          <div>
                            <b>{a.patient}</b>
                            <small>{a.specialty} · {a.doctor}</small>
                          </div>
                        </div>
                        <span className={`status ${a.status === 'Confirmada' ? 'confirmed' : a.status === 'Pendiente' ? 'pending' : 'cancelled'}`}>
                          {a.status}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button className="bottom-link" onClick={() => selectPage('Citas médicas')}>
                    Gestionar horarios y citas <ArrowUpRight size={15} />
                  </button>
                </div>
              </section>

              <section className="bottom-grid">
                <div className="panel patients-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Padrón Reciente de Pacientes</h3>
                      <p>Incluye control de eliminación lógica</p>
                    </div>
                    <button className="text-link" onClick={() => selectPage('Pacientes (CRUD)')}>
                      Ir al CRUD completo <ChevronRight size={15} />
                    </button>
                  </div>
                  <PatientTable
                    patients={patients.filter(p => !p.deleted).slice(0, 4)}
                    onEdit={openEditPatientModal}
                    onLogicalDelete={logicalDeletePatient}
                    onRestore={restorePatient}
                  />
                </div>

                <div className="panel department-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Estado Rápido de Salas</h3>
                      <p>Disponibilidad en tiempo real</p>
                    </div>
                    <button className="text-link" onClick={() => selectPage('Habitaciones')}>
                      Gestionar <ChevronRight size={15} />
                    </button>
                  </div>
                  {rooms.slice(0, 5).map(r => {
                    const avail = getRoomAvailability(r);
                    const pct = r.maintenance ? 0 : Math.round((avail.occupiedBeds / r.totalBeds) * 100);
                    return (
                      <div className="occupancy" key={r.id}>
                        <div>
                          <span><b>{r.number}</b> · {r.area}</span>
                          <b>{avail.label}</b>
                        </div>
                        <div className="progress">
                          <i style={{ width: `${pct}%`, background: avail.freeBeds === 0 ? '#ef4444' : '#0f766e' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {role === 'admin' && page === 'Pacientes (CRUD)' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CRUD CON ELIMINACIÓN LÓGICA Y VALIDACIÓN SEGIP</div>
                  <h1>Gestión de Pacientes</h1>
                  <p>Los registros eliminados pasan a "Baja Lógica" sin perderse de la base de datos.</p>
                </div>
                <button className="primary-btn" onClick={openNewPatientModal}>
                  <Plus size={17} /> Registrar Paciente
                </button>
              </div>

              <div className="stats-strip">
                <div><span>Total en Base de Datos</span><b>{patients.length}</b></div>
                <div><span>Pacientes Activos</span><b style={{ color: '#0f766e' }}>{activePatientsCount}</b></div>
                <div><span>En Tratamiento</span><b>{patients.filter(p => !p.deleted && p.status === 'En tratamiento').length}</b></div>
                <div><span>Eliminados (Baja Lógica)</span><b className="warning-text">{logicalDeletedCount}</b></div>
              </div>

              <div className="panel full-panel">
                <div className="table-toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      placeholder="Buscar por CI (SEGIP), nombre completo o diagnóstico..."
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                    />
                    {query && <button onClick={() => setQuery('')}><X size={14} /></button>}
                  </div>
                  <div className="toolbar-right">
                    <select value={patientFilter} onChange={e => setPatientFilter(e.target.value)}>
                      <option value="Activos">Solo Activos (No eliminados)</option>
                      <option value="Baja Lógica">Ver Eliminados (Baja Lógica)</option>
                      <option value="Todos">Todos los registros</option>
                      <option value="En tratamiento">En tratamiento</option>
                      <option value="Alta">Dados de alta</option>
                    </select>
                    <button className="outline-btn" onClick={exportCsv}>
                      <Download size={16} /> Exportar CSV
                    </button>
                    <button className="outline-btn" onClick={() => setPdfModal(true)}>
                      <Printer size={16} /> Vista PDF
                    </button>
                  </div>
                </div>

                <PatientTable
                  patients={filteredPatients}
                  onEdit={openEditPatientModal}
                  onLogicalDelete={logicalDeletePatient}
                  onRestore={restorePatient}
                />

                <div className="table-footer">
                  Mostrando <b>{filteredPatients.length}</b> de <b>{patients.length}</b> registros
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'Citas médicas' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CONSULTA EXTERNA · CONTROL HORARIO</div>
                  <h1>Agenda de Citas Médicas</h1>
                  <p>Asigna fecha y hora exacta, evita cruces de horario y reprograma fichas al instante.</p>
                </div>
                <button className="primary-btn" onClick={() => openAppointmentModal()}>
                  <Plus size={17} /> Nueva Cita con Hora
                </button>
              </div>

              <div className="panel full-panel">
                <div className="table-toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      placeholder="Buscar por paciente, CI, doctor, especialidad u hora (ej. 09:30)..."
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                    />
                    {query && <button onClick={() => setQuery('')}><X size={14} /></button>}
                  </div>
                  <div className="toolbar-right">
                    <input
                      type="date"
                      value={appDateFilter}
                      onChange={e => setAppDateFilter(e.target.value)}
                      style={{ height: 36, borderRadius: 9, border: '1px solid #cbd5e1', padding: '0 10px', fontSize: 12 }}
                    />
                    {appDateFilter && (
                      <button className="outline-btn" onClick={() => setAppDateFilter('')}>
                        Todas las fechas
                      </button>
                    )}
                  </div>
                </div>

                <div className="appointment-list large">
                  {filteredAppointments.map(a => (
                    <div className="appointment-row" key={a.id} style={{ flexWrap: 'wrap', gap: 12 }}>
                      <div className="time-col" style={{ minWidth: 86 }}>
                        <b><Clock3 size={13} style={{ verticalAlign: 'middle', marginRight: 3 }} />{a.time}</b>
                        <small style={{ fontSize: 11, color: '#0f766e', fontWeight: 600 }}>{formatDateDisplay(a.date)}</small>
                      </div>
                      <div className="appointment-person" style={{ flex: 1, minWidth: 220 }}>
                        <div className="avatar avatar-teal">{a.initials}</div>
                        <div>
                          <b>{a.patient} (CI: {a.ci})</b>
                          <small>{a.doctor} · {a.specialty}</small>
                          {a.reason && <small style={{ display: 'block', color: '#475569' }}>Motivo: {a.reason}</small>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#475569' }}>
                          Hora:
                          <select
                            value={a.time}
                            onChange={e => updateAppointmentTime(a.id, e.target.value)}
                            style={{ height: 30, borderRadius: 7, border: '1px solid #cbd5e1', padding: '0 6px', fontSize: 12 }}
                          >
                            {TIME_SLOTS.map(slot => (
                              <option key={slot} value={slot}>{slot}</option>
                            ))}
                          </select>
                        </label>

                        <span className={`status ${a.status === 'Confirmada' ? 'confirmed' : a.status === 'Pendiente' ? 'pending' : 'cancelled'}`}>
                          {a.status}
                        </span>

                        <button
                          className="outline-btn"
                          style={{ height: 30, padding: '0 10px' }}
                          onClick={() =>
                            patchAppointment(
                              a.id,
                              { estado: a.status === 'Pendiente' ? 'Confirmada' : a.status === 'Confirmada' ? 'Cancelada' : 'Pendiente' },
                              'Estado de consulta actualizado.'
                            )
                          }
                        >
                          Cambiar estado
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredAppointments.length === 0 && (
                    <div className="empty">
                      <CalendarDays size={28} />
                      <b>No hay citas para el filtro seleccionado</b>
                      <span>Prueba limpiar la fecha o agenda una nueva cita.</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'Personal médico' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">CUERPO MÉDICO</div>
                  <h1>Personal Médico Especialista</h1>
                  <p>Profesionales de salud del Hospital San Gabriel.</p>
                </div>
                <button className="primary-btn" onClick={() => setDoctorModal(true)}>
                  <Plus size={17} /> Añadir Especialista
                </button>
              </div>
              <div className="doctor-grid">
                {doctors.map(d => (
                  <div className="panel doctor-card" key={d.id}>
                    <div className="doctor-avatar avatar-teal">
                      {d.name.split(' ').map(x => x[0]).slice(0, 2).join('')}
                    </div>
                    <span className={`status ${d.status === 'Disponible' ? 'confirmed' : 'pending'}`}>{d.status}</span>
                    <h3>Dr(a). {d.name}</h3>
                    <p>{d.specialty}</p>
                    <small style={{ display: 'block', color: '#64748b', marginBottom: 12 }}>{d.turno}</small>
                    <div className="doctor-meta">
                      <span>{d.email}</span>
                      <button
                        onClick={() => {
                          setDoctors(ds =>
                            ds.map(x =>
                              x.id === d.id
                                ? { ...x, status: x.status === 'Disponible' ? 'En consulta' : 'Disponible' }
                                : x
                            )
                          );
                          showNotice('Disponibilidad médica actualizada.');
                        }}
                      >
                        Alternar estado
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {role === 'admin' && page === 'Habitaciones' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INTERNACIÓN Y SALAS · CONTROL POR CAMA</div>
                  <h1>Control de Camas y Habitaciones</h1>
                  <p>Gestiona habitaciones de 1, 2 o 3 camas, asigna pacientes o registra altas médicas.</p>
                </div>
                <button className="primary-btn" onClick={() => setNewRoomModal(true)}>
                  <Plus size={17} /> Nueva Habitación
                </button>
              </div>

              <div className="stats-strip">
                <div><span>Total Camas Activas</span><b>{bedStats.totalBeds}</b></div>
                <div><span>Camas Disponibles</span><b style={{ color: '#0f766e' }}>{bedStats.freeBeds}</b></div>
                <div><span>Camas Ocupadas</span><b className="warning-text">{bedStats.occupiedBeds}</b></div>
                <div><span>Ocupación Global</span><b>{bedStats.occupancyPct}%</b></div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
                {(['Todas', 'Con camas libres', 'Ocupadas'] as const).map(tab => (
                  <button
                    key={tab}
                    className={roomFilter === tab ? 'primary-btn' : 'outline-btn'}
                    style={{ height: 34, fontSize: 12 }}
                    onClick={() => setRoomFilter(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="room-grid">
                {filteredRooms.map(room => {
                  const avail = getRoomAvailability(room);
                  return (
                    <div className="panel room-card" key={room.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div className="room-top">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <BedDouble />
                          <span style={{ fontSize: 11, fontWeight: 700, color: '#475569' }}>
                            {room.totalBeds} {room.totalBeds === 1 ? 'cama' : 'camas'}
                          </span>
                        </div>
                        <span className={`status ${avail.badgeClass}`}>
                          {avail.label}
                        </span>
                      </div>

                      <div>
                        <h3 style={{ margin: '0 0 2px' }}>{room.number}</h3>
                        <p style={{ margin: 0 }}>{room.area}</p>
                        <small>{room.floor} · Bloque San Gabriel</small>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                        {room.beds.map(bed => (
                          <div
                            key={bed.bedNumber}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                              padding: '7px 10px',
                              borderRadius: 9,
                              background: room.maintenance
                                ? '#f1f5f9'
                                : bed.patientName
                                ? '#fef2f2'
                                : '#f0fdfa',
                              border: `1px solid ${
                                room.maintenance ? '#cbd5e1' : bed.patientName ? '#fecaca' : '#99f6e4'
                              }`,
                              fontSize: 11.5
                            }}
                          >
                            <div>
                              <b>Cama {bed.bedNumber}:</b>{' '}
                              {room.maintenance ? (
                                <span style={{ color: '#64748b' }}>Fuera de servicio</span>
                              ) : bed.patientName ? (
                                <span style={{ color: '#991b1b', fontWeight: 600 }}>{bed.patientName}</span>
                              ) : (
                                <span style={{ color: '#0f766e', fontWeight: 600 }}>Libre</span>
                              )}
                            </div>

                            {!room.maintenance && (
                              bed.patientName ? (
                                <button
                                  type="button"
                                  className="outline-btn"
                                  style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                                  onClick={() => releaseBed(room.id, bed.bedNumber)}
                                >
                                  Dar de alta
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="primary-btn"
                                  style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                                  onClick={() => {
                                    setAssignRoomModal({ room, bedNumber: bed.bedNumber });
                                    setBedPatientInput('');
                                  }}
                                >
                                  Asignar
                                </button>
                              )
                            )}
                          </div>
                        ))}
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: 6, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="outline-btn"
                          style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                          onClick={() => toggleRoomMaintenance(room.id)}
                        >
                          <Wrench size={12} /> {room.maintenance ? 'Habilitar sala' : 'Mantenimiento'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {role === 'admin' && page === 'Farmacia e Insumos' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">FARMACIA HOSPITALARIA · STOCK EN TIEMPO REAL</div>
                  <h1>Inventario de Medicamentos e Insumos</h1>
                  <p>Ajusta cantidades entregadas o recibidas y monitorea alertas automáticas de reposición.</p>
                </div>
                <button className="primary-btn" onClick={() => setInventoryModal(true)}>
                  <Plus size={17} /> Nuevo Insumo
                </button>
              </div>

              <div className="stats-strip">
                <div><span>Total Ítems</span><b>{inventory.length}</b></div>
                <div>
                  <span>Disponibles</span>
                  <b style={{ color: '#0f766e' }}>
                    {inventory.filter(i => getInventoryStatus(i).label === 'Disponible').length}
                  </b>
                </div>
                <div>
                  <span>Stock Bajo</span>
                  <b className="warning-text">
                    {inventory.filter(i => getInventoryStatus(i).label === 'Stock bajo').length}
                  </b>
                </div>
                <div>
                  <span>Agotados</span>
                  <b style={{ color: '#ef4444' }}>
                    {inventory.filter(i => getInventoryStatus(i).label === 'Agotado').length}
                  </b>
                </div>
              </div>

              <div className="panel full-panel">
                <div className="table-toolbar">
                  <div className="search-box">
                    <Search size={17} />
                    <input
                      placeholder="Buscar medicamento o insumo por nombre o categoría..."
                      value={query}
                      onChange={e => setQuery(e.target.value)}
                    />
                    {query && <button onClick={() => setQuery('')}><X size={14} /></button>}
                  </div>
                  <div className="toolbar-right">
                    <select value={invFilter} onChange={e => setInvFilter(e.target.value as typeof invFilter)}>
                      <option value="Todos">Todos los insumos</option>
                      <option value="Stock bajo">Solo Stock bajo</option>
                      <option value="Agotado">Solo Agotados</option>
                    </select>
                  </div>
                </div>

                <div className="inventory-list">
                  {filteredInventory.map(item => {
                    const st = getInventoryStatus(item);
                    return (
                      <div className="inventory-row" key={item.id} style={{ flexWrap: 'wrap', gap: 10 }}>
                        <div className="product-icon"><Package size={18} /></div>
                        <div className="product-name" style={{ flex: 1, minWidth: 200 }}>
                          <b>{item.name}</b>
                          <small>{item.category} · Mínimo alerta: {item.minStock} {item.unit}</small>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button
                            type="button"
                            className="outline-btn"
                            style={{ height: 28, width: 28, padding: 0, justifyContent: 'center' }}
                            onClick={() => adjustStock(item.id, -1)}
                            title="Descontar 1"
                          >
                            <Minus size={13} />
                          </button>
                          <span style={{ minWidth: 95, textAlign: 'center', fontWeight: 700, fontSize: 12.5 }}>
                            {item.stock} {item.unit}
                          </span>
                          <button
                            type="button"
                            className="outline-btn"
                            style={{ height: 28, width: 28, padding: 0, justifyContent: 'center' }}
                            onClick={() => adjustStock(item.id, 1)}
                            title="Agregar 1"
                          >
                            <Plus size={13} />
                          </button>
                          <button
                            type="button"
                            className="outline-btn"
                            style={{ height: 28, padding: '0 8px', fontSize: 11 }}
                            onClick={() => {
                              adjustStock(item.id, 25);
                              showNotice(`+25 ${item.unit} añadidos a ${item.name}.`);
                            }}
                          >
                            +25 Reponer
                          </button>
                        </div>

                        <span className={`status ${st.badgeClass}`}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'Reportes PDF y Estadísticas' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">REPORTES DOCUMENTALES</div>
                  <h1>Reportes PDF y Gráficos Estadísticos</h1>
                  <p>Generación de documentos clínicos institucionales y métricas gráficas.</p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button className="outline-btn" onClick={exportCsv}>
                    <Download size={16} /> Exportar CSV
                  </button>
                  <button className="primary-btn" onClick={() => setPdfModal(true)}>
                    <FileText size={17} /> Generar Reporte Oficial PDF
                  </button>
                </div>
              </div>

              <div className="dashboard-grid report-grid">
                <div className="panel activity-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Citas por Especialidad (Gráfico de Barras)</h3>
                      <p>Calculado en el servidor desde la agenda real</p>
                    </div>
                    <span className="tag">{stats?.totales.citas ?? 0} citas</span>
                  </div>
                  <SpecialtyBars data={stats?.citasPorEspecialidad ?? []} />
                </div>

                <div className="panel department-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Distribución del Padrón</h3>
                      <p>Estado actual de historias clínicas</p>
                    </div>
                  </div>
                  <div className="donut-wrap">
                    <div className="donut" style={{ background: donutGradient(stats?.pacientesPorEstado ?? []) }}>
                      <div>
                        <b>{patients.length}</b>
                        <small>Registros</small>
                      </div>
                    </div>
                    <div className="donut-legend">
                      <span><i className="dot teal-dot" /> Activos <b>{patients.filter(p => !p.deleted && p.status === 'Activo').length}</b></span>
                      <span><i className="dot sky-dot" /> Tratamiento <b>{patients.filter(p => !p.deleted && p.status === 'En tratamiento').length}</b></span>
                      <span><i className="dot amber-dot" /> Alta <b>{patients.filter(p => !p.deleted && p.status === 'Alta').length}</b></span>
                      <span><i className="dot slate-dot" /> Baja lógica <b>{patients.filter(p => p.deleted).length}</b></span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'Logs de Acceso' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">AUDITORÍA DE SEGURIDAD</div>
                  <h1>Bitácora de Logs de Acceso</h1>
                  <p>Registro automático de Usuario, IP, Evento, Navegador, Fecha y Hora.</p>
                </div>
                <button className="outline-btn" onClick={() => { fetchLogs(); showNotice('Bitácora actualizada desde el servidor.'); }}>
                  <RefreshCw size={16} /> Actualizar Logs
                </button>
              </div>

              <div className="panel full-panel">
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>USUARIO</th>
                        <th>ROL</th>
                        <th>DIRECCIÓN IP</th>
                        <th>EVENTO</th>
                        <th>NAVEGADOR / BROWSER</th>
                        <th>FECHA Y HORA</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accessLogs.map(log => (
                        <tr key={log.id}>
                          <td><b>{log.user}</b></td>
                          <td>{log.role}</td>
                          <td><code>{log.ip}</code></td>
                          <td>
                            <span
                              className={`status ${
                                log.event === 'INGRESO'
                                  ? 'confirmed'
                                  : log.event === 'SALIDA'
                                  ? 'neutral'
                                  : log.event === 'CLAVE RESTABLECIDA'
                                  ? 'pending'
                                  : 'cancelled'
                              }`}
                            >
                              {log.event}
                            </span>
                          </td>
                          <td>{log.browser}</td>
                          <td>{log.timestamp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'API Swagger & Despliegue' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">INFRAESTRUCTURA Y DOCUMENTACIÓN</div>
                  <h1>Estado de Arquitectura & Despliegue</h1>
                  <p>React + TypeScript (frontend) · NestJS + TypeORM (API REST) · MySQL.</p>
                </div>
                <button className="outline-btn" onClick={() => api.salud().then(setApiHealth).catch(() => setApiHealth(null))}>
                  <RefreshCw size={16} /> Verificar API
                </button>
              </div>

              <div className="doctor-grid">
                <div className="panel" style={{ padding: 20 }}>
                  <div className={`stat-icon ${apiHealth ? 'green' : 'rose'}`} style={{ marginBottom: 12 }}><Server /></div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>API NestJS · {API_URL}</h3>
                  <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                    {apiHealth
                      ? `Base de datos ${apiHealth.baseDeDatos} · versión ${apiHealth.version} · activa hace ${apiHealth.uptimeSegundos} s`
                      : 'No se pudo consultar /salud. Verifica que el backend esté en ejecución.'}
                  </p>
                  <span className={`status ${apiHealth ? 'confirmed' : 'cancelled'}`} style={{ marginTop: 10 }}>
                    {apiHealth ? 'API en línea' : 'Sin conexión'}
                  </span>
                </div>

                <div className="panel" style={{ padding: 20 }}>
                  <div className="stat-icon teal" style={{ marginBottom: 12 }}><Code2 /></div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Documentación API (Swagger)</h3>
                  <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                    Todos los endpoints documentados y probables desde el navegador con autenticación JWT.
                  </p>
                  <a className="outline-btn" style={{ marginTop: 10 }} href={`${API_URL}/api/docs`} target="_blank" rel="noreferrer">
                    Abrir Swagger <ExternalLink size={14} />
                  </a>
                </div>

                <div className="panel" style={{ padding: 20 }}>
                  <div className="stat-icon green" style={{ marginBottom: 12 }}><Container /></div>
                  <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Docker y Kubernetes</h3>
                  <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                    El proyecto incluye <code>docker-compose.yml</code> (MySQL + API + frontend) y manifiestos en la carpeta <code>k8s/</code>.
                  </p>
                  <span className="status neutral" style={{ marginTop: 10 }}>docker compose up --build</span>
                </div>
              </div>
            </>
          )}

          {role === 'admin' && page === 'Configuración' && (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">SISTEMA HOSPITALARIO</div>
                  <h1>Configuración Institucional</h1>
                  <p>Parámetros del Hospital San Gabriel — La Paz, Bolivia.</p>
                </div>
              </div>
              <div className="panel settings-panel">
                <div className="settings-section">
                  <div className="settings-icon"><HeartPulse /></div>
                  <div>
                    <h3>Institución de Salud</h3>
                    <p>Hospital San Gabriel · Av. Tito Yupanqui N° 2201, Villa Copacabana, La Paz - Bolivia</p>
                  </div>
                  <span className="status confirmed">Activo</span>
                </div>
                <div className="settings-section">
                  <div className="settings-icon"><Cpu /></div>
                  <div>
                    <h3>Agente Inteligente GabrielBot</h3>
                    <p>Asistente virtual clínico conectado al estado en vivo de citas, camas e inventario.</p>
                  </div>
                  <button className="outline-btn" onClick={() => setBotOpen(true)}>Probar Asistente</button>
                </div>
              </div>
            </>
          )}

          <footer className="footer">
            <span>© {new Date().getFullYear()} Hospital San Gabriel · La Paz, Bolivia · React + NestJS + MySQL</span>
            <span><i /> Sistema Operativo Clínico <b>v2.1.0</b></span>
          </footer>
        </div>
      </main>

      <div className="bot-widget-container">
        {botOpen && (
          <div className="bot-window">
            <div className="bot-header">
              <div className="bot-title">
                <GabrielBotIcon size={36} />
                <div>
                  <b>GabrielBot IA</b>
                  <small>Asistente Hospital San Gabriel · En línea</small>
                </div>
              </div>
              <button onClick={() => setBotOpen(false)} aria-label="Cerrar asistente">
                <X size={18} />
              </button>
            </div>

            <div className="bot-messages" ref={botScrollRef}>
              {botMessages.map(m => (
                <div key={m.id} className={`bot-msg ${m.sender}`}>
                  <p>{m.text}</p>
                  <span>{m.time}</span>
                </div>
              ))}
              {botTyping && (
                <div className="bot-msg bot typing" aria-label="GabrielBot está escribiendo">
                  <i /><i /><i />
                </div>
              )}
            </div>

            <div className="bot-quick-chips">
              <button type="button" onClick={() => handleSendBotMessage('¿Qué camas disponibles hay?')}>
                Camas libres
              </button>
              <button type="button" onClick={() => handleSendBotMessage('¿Qué citas y horarios hay?')}>
                Citas y horarios
              </button>
              <button type="button" onClick={() => handleSendBotMessage('¿Cómo está el stock de farmacia?')}>
                Stock farmacia
              </button>
            </div>

            <form
              className="bot-input-bar"
              onSubmit={e => {
                e.preventDefault();
                handleSendBotMessage();
              }}
            >
              <input
                value={botInput}
                onChange={e => setBotInput(e.target.value)}
                placeholder="Escribe tu pregunta al asistente..."
              />
              <button type="submit" aria-label="Enviar">
                <Send size={16} />
              </button>
            </form>
          </div>
        )}

        <button
          className="bot-fab"
          onClick={() => setBotOpen(!botOpen)}
          title="Hablar con GabrielBot IA"
        >
          <GabrielBotIcon size={40} />
          <span className="bot-fab-label">Asistente IA</span>
        </button>
      </div>

      {appointmentModal && (
        <div className="modal-backdrop" onClick={() => setAppointmentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">RESERVA DE FICHA · CONTROL HORARIO</div>
                <h2>Agendar Cita Médica</h2>
                <p>Selecciona el especialista, fecha y hora exacta de consulta.</p>
              </div>
              <button className="icon-button" onClick={() => setAppointmentModal(false)}>
                <X />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment}>
              <div className="form-row">
                <label>
                  Nombre del Paciente *
                  <input
                    value={appPatientName}
                    onChange={e => setAppPatientName(e.target.value)}
                    placeholder="Ej. Valentina Mamani Quispe"
                    readOnly={role === 'user'}
                    required
                  />
                </label>
                <label>
                  Carnet de Identidad (CI) *
                  <input
                    value={appPatientCi}
                    onChange={e => setAppPatientCi(e.target.value)}
                    placeholder="Ej. 6849201 LP"
                    readOnly={role === 'user'}
                    required
                  />
                </label>
              </div>

              <label>
                Médico Especialista *
                <select value={appDoctorId} onChange={e => setAppDoctorId(Number(e.target.value))}>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id}>
                      Dr(a). {d.name} — {d.specialty} ({d.turno})
                    </option>
                  ))}
                </select>
              </label>

              <div className="form-row">
                <label>
                  Fecha de Consulta *
                  <input
                    type="date"
                    value={appDate}
                    min={todayISO()}
                    onChange={e => setAppDate(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Hora de Consulta *
                  <select value={appTime} onChange={e => setAppTime(e.target.value)}>
                    {TIME_SLOTS.map(slot => {
                      const isBusy = busyTimes.includes(slot);
                      return (
                        <option key={slot} value={slot} disabled={isBusy}>
                          {slot} hrs {isBusy ? '(Ocupado)' : '(Disponible)'}
                        </option>
                      );
                    })}
                  </select>
                </label>
              </div>

              <label>
                Motivo de Consulta
                <input
                  value={appReason}
                  onChange={e => setAppReason(e.target.value)}
                  placeholder="Ej. Control cardiológico, dolor abdominal, revisión..."
                />
              </label>

              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setAppointmentModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  <Check size={16} /> Confirmar Cita ({appTime})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assignRoomModal && (
        <div className="modal-backdrop" onClick={() => setAssignRoomModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">{assignRoomModal.room.area.toUpperCase()}</div>
                <h2>Asignar {assignRoomModal.room.number} · Cama {assignRoomModal.bedNumber}</h2>
                <p>Selecciona un paciente registrado o escribe su nombre completo.</p>
              </div>
              <button className="icon-button" onClick={() => setAssignRoomModal(null)}>
                <X />
              </button>
            </div>
            <form onSubmit={handleAssignBed}>
              <label>
                Seleccionar Paciente Activo (Rápido)
                <select
                  value=""
                  onChange={e => {
                    if (e.target.value) setBedPatientInput(e.target.value);
                  }}
                >
                  <option value="">-- Elegir del padrón de pacientes --</option>
                  {patients
                    .filter(p => !p.deleted)
                    .map(p => (
                      <option key={p.id} value={p.name}>
                        {p.name} (CI: {p.ci})
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Nombre del Paciente Internado *
                <input
                  value={bedPatientInput}
                  onChange={e => setBedPatientInput(e.target.value)}
                  placeholder="Ej. Juan Carlos Mamani"
                  required
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setAssignRoomModal(null)}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  <Check size={16} /> Internar en Cama {assignRoomModal.bedNumber}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {newRoomModal && (
        <div className="modal-backdrop" onClick={() => setNewRoomModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">INFRAESTRUCTURA HOSPITALARIA</div>
                <h2>Registrar Nueva Habitación</h2>
                <p>Define el área médica y la cantidad de camas disponibles en la sala.</p>
              </div>
              <button className="icon-button" onClick={() => setNewRoomModal(false)}>
                <X />
              </button>
            </div>
            <form onSubmit={handleAddRoom}>
              <div className="form-row">
                <label>
                  Número / Nombre de Sala *
                  <input
                    value={newRoomNumber}
                    onChange={e => setNewRoomNumber(e.target.value)}
                    placeholder="Ej. Sala 301"
                    required
                  />
                </label>
                <label>
                  Cantidad de Camas *
                  <select value={newRoomBeds} onChange={e => setNewRoomBeds(Number(e.target.value))}>
                    <option value={1}>1 cama (Individual / UCI)</option>
                    <option value={2}>2 camas (Doble estándar)</option>
                    <option value={3}>3 camas (Sala compartida)</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>
                  Servicio / Área
                  <select value={newRoomArea} onChange={e => setNewRoomArea(e.target.value)}>
                    <option>Medicina Interna</option>
                    <option>Maternidad y Ginecología</option>
                    <option>Terapia Intensiva (UCI)</option>
                    <option>Pediatría General</option>
                    <option>Traumatología y Cirugía</option>
                  </select>
                </label>
                <label>
                  Ubicación / Piso
                  <select value={newRoomFloor} onChange={e => setNewRoomFloor(e.target.value)}>
                    <option>Piso 1</option>
                    <option>Piso 2</option>
                    <option>Piso 3</option>
                  </select>
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setNewRoomModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  <Check size={16} /> Crear Habitación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {inventoryModal && (
        <div className="modal-backdrop" onClick={() => setInventoryModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">FARMACIA E INSUMOS</div>
                <h2>Registrar Medicamento o Insumo</h2>
                <p>Añade un nuevo ítem al control de inventario hospitalario.</p>
              </div>
              <button className="icon-button" onClick={() => setInventoryModal(false)}>
                <X />
              </button>
            </div>
            <form onSubmit={handleAddInventoryItem}>
              <label>
                Nombre del Medicamento / Insumo *
                <input
                  value={invName}
                  onChange={e => setInvName(e.target.value)}
                  placeholder="Ej. Ibuprofeno 400mg / Gasas estériles"
                  required
                />
              </label>
              <div className="form-row">
                <label>
                  Categoría
                  <select value={invCategory} onChange={e => setInvCategory(e.target.value)}>
                    <option>Analgésicos</option>
                    <option>Antibióticos</option>
                    <option>Sueros</option>
                    <option>Endocrinología</option>
                    <option>Insumos</option>
                    <option>Material Quirúrgico</option>
                  </select>
                </label>
                <label>
                  Unidad de Medida
                  <input
                    value={invUnit}
                    onChange={e => setInvUnit(e.target.value)}
                    placeholder="unidades, cajas, frascos..."
                    required
                  />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Cantidad Inicial en Stock *
                  <input
                    type="number"
                    min="0"
                    value={invStock}
                    onChange={e => setInvStock(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Stock Mínimo (Alerta) *
                  <input
                    type="number"
                    min="1"
                    value={invMinStock}
                    onChange={e => setInvMinStock(e.target.value)}
                    required
                  />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setInventoryModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  <Check size={16} /> Guardar en Inventario
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">HISTORIA CLÍNICA DIGITAL · SEGIP BOLIVIA</div>
                <h2>{editingPatient ? 'Editar Paciente' : 'Registrar Nuevo Paciente'}</h2>
                <p>Todos los campos cuentan con validación estricta.</p>
              </div>
              <button className="icon-button" onClick={() => setModal(false)}>
                <X />
              </button>
            </div>

            <form onSubmit={savePatient} noValidate>
              <div className="form-row">
                <label>
                  Carnet de Identidad (CI + Ext.) *
                  <input
                    value={patientCi}
                    onChange={e => setPatientCi(e.target.value)}
                    placeholder="Ej. 6849201 LP"
                  />
                  {formErrors.ci && <span className="field-error">{formErrors.ci}</span>}
                </label>
                <label>
                  Celular Bolivia (8 dígitos) *
                  <input
                    value={patientPhone}
                    onChange={e => setPatientPhone(e.target.value)}
                    placeholder="Ej. 71245689"
                    maxLength={8}
                  />
                  {formErrors.phone && <span className="field-error">{formErrors.phone}</span>}
                </label>
              </div>

              <label>
                Nombre Completo del Paciente *
                <input
                  value={patientName}
                  onChange={e => setPatientName(e.target.value)}
                  placeholder="Ej. Juan Carlos Mamani Quispe"
                />
                {formErrors.name && <span className="field-error">{formErrors.name}</span>}
              </label>

              <div className="form-row">
                <label>
                  Correo Electrónico *
                  <input
                    type="email"
                    value={patientEmail}
                    onChange={e => setPatientEmail(e.target.value)}
                    placeholder="paciente@gmail.com"
                  />
                  {formErrors.email && <span className="field-error">{formErrors.email}</span>}
                </label>
                <label>
                  Edad (años) *
                  <input
                    type="number"
                    min="0"
                    max="115"
                    value={patientAge}
                    onChange={e => setPatientAge(e.target.value)}
                    placeholder="Ej. 35"
                  />
                  {formErrors.age && <span className="field-error">{formErrors.age}</span>}
                </label>
              </div>

              <div className="form-row">
                <label>
                  Género
                  <select value={patientGender} onChange={e => setPatientGender(e.target.value)}>
                    <option>Femenino</option>
                    <option>Masculino</option>
                  </select>
                </label>
                <label>
                  Grupo Sanguíneo
                  <select value={patientBlood} onChange={e => setPatientBlood(e.target.value)}>
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(x => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                {editingPatient && (
                  <label>
                    Estado Clínico
                    <select value={patientStatus} onChange={e => setPatientStatus(e.target.value as PatientStatus)}>
                      <option value="Activo">Activo</option>
                      <option value="En tratamiento">En tratamiento</option>
                      <option value="Alta">Alta</option>
                      <option value="Baja Lógica">Baja Lógica</option>
                    </select>
                  </label>
                )}
              </div>

              <label>
                Diagnóstico / Motivo de Consulta *
                <input
                  value={patientCondition}
                  onChange={e => setPatientCondition(e.target.value)}
                  placeholder="Ej. Control cardiológico / Consulta general"
                />
                {formErrors.condition && <span className="field-error">{formErrors.condition}</span>}
              </label>

              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="primary-btn">
                  <Check size={16} /> {editingPatient ? 'Actualizar Registro' : 'Guardar Paciente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {doctorModal && (
        <div className="modal-backdrop" onClick={() => setDoctorModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">PLANTEL MÉDICO</div>
                <h2>Registrar Especialista</h2>
                <p>Añade un médico al directorio del Hospital San Gabriel.</p>
              </div>
              <button className="icon-button" onClick={() => setDoctorModal(false)}>
                <X />
              </button>
            </div>
            <form onSubmit={addDoctor}>
              <label>
                Nombre y Apellido
                <input value={doctorName} onChange={e => setDoctorName(e.target.value)} placeholder="Ej. Patricia Loayza" required />
              </label>
              <div className="form-row">
                <label>
                  Especialidad
                  <input value={doctorSpecialty} onChange={e => setDoctorSpecialty(e.target.value)} placeholder="Ej. Pediatría" required />
                </label>
                <label>
                  Turno de Atención
                  <select value={doctorTurno} onChange={e => setDoctorTurno(e.target.value)}>
                    <option>Mañana (07:30 - 13:30)</option>
                    <option>Tarde (13:30 - 19:30)</option>
                    <option>Guardia 24h</option>
                  </select>
                </label>
              </div>
              <div className="form-row">
                <label>
                  Correo Institucional
                  <input type="email" value={doctorEmail} onChange={e => setDoctorEmail(e.target.value)} placeholder="medico@hospitalsangabriel.bo" required />
                </label>
                <label>
                  Celular (8 dígitos)
                  <input value={doctorPhone} onChange={e => setDoctorPhone(e.target.value)} placeholder="70599887" maxLength={8} required />
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="outline-btn" onClick={() => setDoctorModal(false)}>Cancelar</button>
                <button type="submit" className="primary-btn"><Check size={16} /> Guardar Médico</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pdfModal && (
        <div className="modal-backdrop" onClick={() => setPdfModal(false)}>
          <div className="modal pdf-preview-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head no-print">
              <div>
                <div className="eyebrow">REPORTE DOCUMENTAL PDF</div>
                <h2>Vista Previa de Reporte Oficial</h2>
                <p>Imprime esta vista o descarga el PDF oficial generado por el servidor.</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="outline-btn" onClick={() => window.print()}>
                  <Printer size={16} /> Imprimir
                </button>
                <button
                  className="primary-btn"
                  onClick={() => api.reportePdf().then(() => showNotice('PDF generado por el servidor y descargado.')).catch(err => showNotice(mensajeError(err)))}
                >
                  <Download size={16} /> Descargar PDF
                </button>
                <button className="icon-button" onClick={() => setPdfModal(false)}>
                  <X />
                </button>
              </div>
            </div>

            <div className="pdf-sheet" id="printable-pdf">
              <div className="pdf-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="brand-mark"><HeartPulse size={24} /></div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, color: '#0f172a' }}>HOSPITAL SAN GABRIEL</h2>
                    <small style={{ color: '#475569' }}>Av. Tito Yupanqui N° 2201 · Villa Copacabana · La Paz, Bolivia</small>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#475569' }}>
                  <b>REPORTE CLÍNICO N° HSG-{todayISO().replace(/-/g, '')}</b>
                  <div>Fecha de emisión: {formatDateDisplay(todayISO())}</div>
                  <div>Emitido por: {currentUserEmail || 'Dirección Médica'}</div>
                </div>
              </div>

              <hr style={{ border: 0, borderTop: '2px solid #0f766e', margin: '14px 0' }} />

              <h3 style={{ fontSize: 14, marginBottom: 8, color: '#0f766e' }}>
                Padrón General de Pacientes Registrados
              </h3>

              <table className="pdf-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>CI (SEGIP)</th>
                    <th>Nombre Completo</th>
                    <th>Edad</th>
                    <th>Grupo</th>
                    <th>Diagnóstico</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map(p => (
                    <tr key={p.id}>
                      <td>#{p.id}</td>
                      <td>{p.ci}</td>
                      <td>{p.name}</td>
                      <td>{p.age}</td>
                      <td>{p.blood}</td>
                      <td>{p.condition}</td>
                      <td>{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ marginTop: 28, display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#475569' }}>
                <div>Total registros auditados: <b>{patients.length}</b></div>
                <div style={{ textAlign: 'center', borderTop: '1px solid #94a3b8', paddingTop: 4, width: 200 }}>
                  Firma y Sello Dirección Médica<br />Hospital San Gabriel — La Paz
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {notice && (
        <div className="toast">
          <Check size={17} />
          {notice}
        </div>
      )}
    </div>
  );
}

function ActivityChart({ data }: { data: { fecha: string; dia: string; total: number; esHoy: boolean }[] }) {
  if (data.length === 0) return <div className="chart-empty">Cargando estadísticas…</div>;
  const max = Math.max(4, ...data.map(d => d.total));
  const top = Math.ceil(max / 4) * 4;
  const W = 700, H = 210;
  const pts = data.map((d, i) => [(i * W) / (data.length - 1), H - 12 - (d.total / top) * (H - 36)]);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  return (
    <div className="chart-area">
      <div className="y-labels">
        {[1, 0.75, 0.5, 0.25, 0].map(f => <span key={f}>{Math.round(top * f)}</span>)}
      </div>
      <div className="chart-main">
        <div className="grid-lines"><i /><i /><i /><i /><i /></div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="line-chart">
          <defs>
            <linearGradient id="areaTeal" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#0f766e" stopOpacity=".28" />
              <stop offset="1" stopColor="#0f766e" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line} L${W} ${H} L0 ${H}Z`} fill="url(#areaTeal)" />
          <path d={line} fill="none" stroke="#0f766e" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="x-labels">
          {data.map(d => (
            <span key={d.fecha} className={d.esHoy ? 'is-today' : ''} title={d.fecha}>
              {d.dia}
              <b>{d.total}</b>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SpecialtyBars({ data }: { data: { especialidad: string; total: number }[] }) {
  if (data.length === 0) return <div className="chart-empty">Aún no hay citas para graficar.</div>;
  const max = Math.max(...data.map(d => d.total));
  return (
    <div className="bar-chart">
      {data.map(d => (
        <div className="bar-col" key={d.especialidad} title={d.especialidad}>
          <div className="bar-value">{d.total}</div>
          <i style={{ height: `${Math.max(8, (d.total / max) * 100)}%` }} />
          <small>{d.especialidad.split(/[\s/]/)[0]}</small>
        </div>
      ))}
    </div>
  );
}

function donutGradient(data: { estado: string; total: number }[]): string {
  const total = data.reduce((a, d) => a + d.total, 0);
  if (!total) return '#e2e8f0';
  const colores: Record<string, string> = { Activo: '#0f766e', 'En tratamiento': '#0ea5e9', Alta: '#f59e0b', 'Baja Lógica': '#94a3b8' };
  let acc = 0;
  const tramos = data.filter(d => d.total > 0).map(d => {
    const ini = acc;
    acc += (d.total / total) * 100;
    return `${colores[d.estado] ?? '#cbd5e1'} ${ini}% ${acc}%`;
  });
  return `conic-gradient(${tramos.join(', ')})`;
}

function Stat({
  icon,
  label,
  value,
  trend,
  note,
  color
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  trend: string;
  note: string;
  color: string;
}) {
  return (
    <div className="panel stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${color}`}>{icon}</div>
        <span className="trend">
          <ArrowUpRight size={14} />
          {trend}
        </span>
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

function PatientTable({
  patients,
  onEdit,
  onLogicalDelete,
  onRestore
}: {
  patients: Patient[];
  onEdit: (p: Patient) => void;
  onLogicalDelete: (id: number) => void;
  onRestore: (id: number) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>PACIENTE</th>
            <th>CI (SEGIP)</th>
            <th>CELULAR</th>
            <th>EDAD / SANGRE</th>
            <th>DIAGNÓSTICO</th>
            <th>ESTADO</th>
            <th>ACCIONES CRUD</th>
          </tr>
        </thead>
        <tbody>
          {patients.map(p => (
            <tr key={p.id} className={p.deleted ? 'row-deleted' : ''}>
              <td>
                <div className="patient-cell">
                  <div className={`avatar avatar-${p.color}`}>{p.initials}</div>
                  <div>
                    <b>{p.name}</b>
                    <small>{p.email}</small>
                  </div>
                </div>
              </td>
              <td><b>{p.ci}</b></td>
              <td>{p.phone}</td>
              <td>{p.age} años · <b>{p.blood}</b></td>
              <td>{p.condition}</td>
              <td>
                <span
                  className={`status ${
                    p.deleted
                      ? 'cancelled'
                      : p.status === 'Activo'
                      ? 'confirmed'
                      : p.status === 'Alta'
                      ? 'neutral'
                      : 'pending'
                  }`}
                >
                  {p.status}
                </span>
              </td>
              <td>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="outline-btn" style={{ height: 28, padding: '0 8px' }} onClick={() => onEdit(p)}>
                    Editar
                  </button>
                  {!p.deleted ? (
                    <button
                      className="outline-btn danger-btn"
                      style={{ height: 28, padding: '0 8px' }}
                      onClick={() => onLogicalDelete(p.id)}
                      title="Eliminación Lógica"
                    >
                      Baja Lógica
                    </button>
                  ) : (
                    <button
                      className="outline-btn"
                      style={{ height: 28, padding: '0 8px', color: '#0f766e', borderColor: '#0f766e' }}
                      onClick={() => onRestore(p.id)}
                      title="Restaurar registro"
                    >
                      <RotateCcw size={13} /> Restaurar
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {patients.length === 0 && (
        <div className="empty">
          <Users size={28} />
          <b>No hay registros en esta vista</b>
          <span>Cambia el filtro o registra un nuevo paciente.</span>
        </div>
      )}
    </div>
  );
}

export default App;
