export type DataSource = "mock" | "oracle";

export type CitaEstado = "PROGRAMADA" | "COMPLETADA" | "CANCELADA";
export type AgendaEstado = "DISPONIBLE" | "OCUPADA" | "BLOQUEADA";
export type RecetaEstado = "PENDIENTE" | "PARCIAL" | "DISPENSADA" | "ANULADA";
export type StockEstado = "OK" | "BAJO" | "AGOTADO";

export type RolPreview =
  | "PACIENTE"
  | "MEDICO"
  | "RECEPCION"
  | "FARMACEUTICO"
  | "ADMIN"
  | "AUDITOR";

export type RolSesion = RolPreview;

export interface Sesion {
  idUsuario: number;
  usuario: string;
  rol: RolSesion;
  idEntidad?: number;
  nombre: string;
}

export interface LoginInput {
  usuario: string;
  contrasena: string;
  recordar?: boolean;
}

export interface Paciente {
  id: number;
  usuarioId: number;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  genero: string;
  grupoSanguineo: string;
  fechaNacimiento: string;
  correo: string;
  telefono: string;
}

export interface Medico {
  id: number;
  usuarioId: number;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  especialidadId: number;
  especialidad: string;
  tarjetaProfesional: string;
  correo: string;
  telefono: string;
}

export interface AgendaCita {
  id: number;
  inicio: string;
  fin: string;
  pacienteNombre?: string;
}

export interface Agenda {
  id: number;
  medicoId: number;
  medicoNombre: string;
  especialidad: string;
  inicio: string;
  fin: string;
  estado: AgendaEstado;
  disponible: boolean;
  duracionMinutos: number;
  cupos: string[];
  cuposLibres: number;
  cuposTotales: number;
  citas: AgendaCita[];
  citaId?: number;
  pacienteNombre?: string;
}

export interface Cita {
  id: number;
  pacienteId: number;
  pacienteNombre: string;
  pacienteTelefono?: string;
  pacienteCorreo?: string;
  medicoId: number;
  medicoNombre: string;
  especialidad: string;
  agendaId: number;
  fechaHora: string;
  fechaFin: string;
  fechaRegistro: string;
  estado: CitaEstado;
  motivo?: string;
  historiaId?: number;
}

export interface Historia {
  id: number;
  citaId: number;
  pacienteId: number;
  pacienteNombre: string;
  medicoId: number;
  medicoNombre: string;
  especialidad: string;
  fechaAtencion: string;
  diagnostico: string;
  notas: string;
  recetaId?: number;
  recetaEstado?: RecetaEstado;
}

export interface RecetaItem {
  id: number;
  medicamentoId: number;
  medicamento: string;
  presentacion: string;
  cantidad: number;
  cantidadPendiente: number;
  indicaciones: string;
  estado: RecetaEstado;
}

export interface Receta {
  id: number;
  historiaId: number;
  citaId?: number;
  pacienteId: number;
  pacienteNombre: string;
  medicoId: number;
  medicoNombre: string;
  especialidad: string;
  fechaEmision: string;
  estado: RecetaEstado;
  items: RecetaItem[];
  totalItems: number;
}

export interface Medicamento {
  id: number;
  nombre: string;
  tipo: string;
  descripcion: string;
  presentacion: string;
  stockDisponible: number;
  stockMinimo: number;
  estadoStock: StockEstado;
}

export interface Auditoria {
  id: number;
  usuarioActor: string;
  accion: string;
  tablaAfectada: string;
  detalles: string;
  fechaHora: string;
}

export interface CitaFiltros {
  estado?: CitaEstado;
  medicoId?: number;
  pacienteId?: number;
  desde?: string;
  hasta?: string;
  texto?: string;
}

export interface HistoriaFiltros {
  pacienteId?: number;
  medicoId?: number;
  texto?: string;
}

export interface RecetaFiltros {
  estado?: RecetaEstado;
  pacienteId?: number;
  medicoId?: number;
  texto?: string;
}

export interface PacienteFiltros {
  medicoId?: number;
}

export interface AuditoriaFiltros {
  accion?: string;
  tabla?: string;
  texto?: string;
}

export interface NuevaCitaInput {
  pacienteId: number;
  medicoId: number;
  agendaId: number;
  inicio: string;
  motivo?: string;
}

export interface CancelarCitaInput {
  citaId: number;
  motivo?: string;
}

export interface CancelarCitasInput {
  medicoId: number;
  fecha: string;
  motivo?: string;
  actor?: string;
}

export interface ConsultaInput {
  citaId: number;
  diagnostico: string;
  notas?: string;
  motivoConsulta?: string;
}

export interface RecetaItemInput {
  medicamentoId: number;
  cantidad: number;
  indicaciones?: string;
}

export interface NuevaRecetaInput {
  historiaId: number;
  items: RecetaItemInput[];
  medicoId?: number;
}

export interface AnularRecetaInput {
  recetaId: number;
  motivo?: string;
}

export interface DashboardData {
  citasHoy: number;
  citasProgramadas: number;
  citasCompletadas: number;
  citasCanceladas: number;
  pacientesActivos: number;
  medicosActivos: number;
  recetasPendientes: number;
  stockCritico: number;
  proximasCitas: Cita[];
  citasPorEstado: { key: CitaEstado; name: string; value: number }[];
  citasPorEspecialidad: { especialidad: string; total: number }[];
  alertasStock: Medicamento[];
  actividadReciente: Auditoria[];
}

export interface ReporteResumen {
  totalCitas: number;
  completadas: number;
  canceladas: number;
  programadas: number;
  porcentajeCancelacion: number;
  recetasEmitidas: number;
}

export interface ReporteData {
  desde: string;
  hasta: string;
  resumen: ReporteResumen;
  porEstado: { key: CitaEstado; name: string; value: number }[];
  porEspecialidad: { especialidad: string; total: number }[];
  porDia: { fecha: string; label: string; total: number; canceladas: number }[];
  detalle: Cita[];
}

export interface ActionResult {
  ok: boolean;
  message: string;
  id?: number;
}

export interface AppRepository {
  readonly mode: DataSource;
  login(input: LoginInput): Promise<Sesion>;
  cerrarSesion(idUsuario: number): Promise<void>;
  getDashboard(opciones?: { pacienteId?: number; medicoId?: number }): Promise<DashboardData>;
  getCitas(filtros?: CitaFiltros): Promise<Cita[]>;
  getCita(id: number): Promise<Cita | null>;
  crearCita(input: NuevaCitaInput): Promise<Cita>;
  cancelarCita(input: CancelarCitaInput): Promise<void>;
  cancelarCitas(input: CancelarCitasInput): Promise<number>;
  getAgendas(filtros?: { medicoId?: number; desde?: string; hasta?: string }): Promise<Agenda[]>;
  getPacientes(filtros?: PacienteFiltros): Promise<Paciente[]>;
  getMedicos(): Promise<Medico[]>;
  getHistorias(filtros?: HistoriaFiltros): Promise<Historia[]>;
  getHistoria(id: number): Promise<Historia | null>;
  registrarConsulta(input: ConsultaInput): Promise<Historia>;
  getRecetas(filtros?: RecetaFiltros): Promise<Receta[]>;
  getReceta(id: number): Promise<Receta | null>;
  crearReceta(input: NuevaRecetaInput): Promise<Receta>;
  dispensarReceta(id: number, idFarmaceutico?: number): Promise<void>;
  anularReceta(id: number, opciones?: { motivo?: string; medicoId?: number }): Promise<void>;
  getMedicamentos(): Promise<Medicamento[]>;
  getAuditoria(filtros?: AuditoriaFiltros): Promise<Auditoria[]>;
  getReportes(
    desde: string,
    hasta: string,
    opciones?: { medicoId?: number }
  ): Promise<ReporteData>;
  resetDemo(): Promise<void>;
}
