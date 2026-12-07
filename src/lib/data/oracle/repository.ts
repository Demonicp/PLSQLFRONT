import "server-only";

import { BIND_OUT, NUMBER, STRING } from "oracledb";
import { withOracleConnection } from "@/lib/db/oracle";
import { dateKey } from "@/lib/format";
import {
  DURACION_CITA_MINUTOS,
  cuposDelBloque,
  cuposTotales as contarCupos,
  type BloqueCita,
} from "@/lib/domain/agenda";
import {
  citaEstadoFromDb,
  citaEstadoToDb,
  recetaEstadoFromDb,
  stockEstado,
} from "@/lib/domain/estados";
import type {
  Agenda,
  AppRepository,
  Auditoria,
  AuditoriaFiltros,
  CancelarCitaInput,
  CancelarCitasInput,
  Cita,
  CitaFiltros,
  ConsultaInput,
  DashboardData,
  Historia,
  HistoriaFiltros,
  LoginInput,
  Medicamento,
  Medico,
  NuevaCitaInput,
  NuevaRecetaInput,
  Paciente,
  PacienteFiltros,
  Receta,
  RecetaFiltros,
  RecetaItem,
  ReporteData,
  RolSesion,
  Sesion,
} from "@/lib/domain/types";

function friendlyOracleError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  if (message.includes("ORA-20010")) return "Ese horario acaba de ser ocupado. Elige otro.";
  if (message.includes("ORA-20011")) return "La agenda seleccionada ya no existe.";
  if (message.includes("ORA-20012")) return "La cita indicada no existe.";
  if (message.includes("ORA-20013")) return "No se puede cancelar esta cita.";
  if (message.includes("ORA-20014")) return "El paciente indicado no existe.";
  if (message.includes("ORA-20015")) return "La hora no es válida o no está alineada a 90 minutos.";
  if (message.includes("ORA-20016")) return "El médico ya tiene una cita en ese horario.";
  if (message.includes("ORA-20017")) return "El médico indicado no existe.";
  if (message.includes("ORA-20018")) {
    return "Solo un administrador puede ejecutar la cancelación masiva.";
  }
  if (message.includes("ORA-20030")) return "El ID de la cita es obligatorio.";
  if (message.includes("ORA-20031")) return "El diagnóstico es obligatorio.";
  if (message.includes("ORA-20032")) return "La cita indicada no existe.";
  if (message.includes("ORA-20033")) {
    return "Solo se puede registrar la consulta de una cita Programada o Confirmada.";
  }
  if (message.includes("ORA-20034")) return "La cita ya tiene una historia clínica registrada.";
  if (message.includes("ORA-20040")) return "La historia clínica no existe.";
  if (message.includes("ORA-20041")) return "Solo puedes emitir recetas de tus consultas.";
  if (message.includes("ORA-20042")) return "Esta historia ya tiene una receta asociada.";
  if (message.includes("ORA-20043")) return "Agrega al menos un medicamento a la receta.";
  if (message.includes("ORA-20044")) return "Las cantidades deben ser mayores a cero.";
  if (message.includes("ORA-20045")) return "Uno de los medicamentos no existe.";
  if (message.includes("ORA-20047")) return "La receta indicada no existe.";
  if (message.includes("ORA-20048")) return "La receta ya fue dispensada o anulada.";
  if (message.includes("ORA-20051")) return "El farmacéutico no existe.";
  if (message.includes("ORA-20052")) return "La receta indicada no existe.";
  if (message.includes("ORA-20053")) return "La receta ya fue dispensada o anulada.";
  if (message.includes("ORA-20054")) return "Solo puedes anular tus propias recetas.";
  if (message.includes("ORA-20001")) return "Usuario o contraseña incorrectos.";
  if (message.includes("ORA-20002")) return "Usuario bloqueado. Contacta al administrador.";
  if (message.includes("ORA-20003")) return "Usuario inactivo. Contacta al administrador.";
  return message;
}

type Row = Record<string, unknown>;

function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value);
}

function numberValue(value: unknown): number {
  return Number(value ?? 0);
}

function optionalNumber(value: unknown): number | undefined {
  return value === null || value === undefined ? undefined : Number(value);
}

function oracleDate(column: string): string {
  return `TO_CHAR(${column}, 'YYYY-MM-DD"T"HH24:MI:SS') || '-05:00'`;
}

function oracleLocalDate(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}:00`;
}

function mapCita(row: Row): Cita {
  return {
    id: numberValue(row.ID_CITA),
    pacienteId: numberValue(row.ID_PACIENTE),
    pacienteNombre: text(row.PACIENTE_NOMBRE),
    pacienteTelefono: text(row.PACIENTE_TELEFONO) || undefined,
    pacienteCorreo: text(row.PACIENTE_CORREO) || undefined,
    medicoId: numberValue(row.ID_MEDICO),
    medicoNombre: text(row.MEDICO_NOMBRE),
    especialidad: text(row.ESPECIALIDAD) || "Sin especialidad",
    agendaId: numberValue(row.ID_AGENDA),
    fechaHora: text(row.FECHA_HORA),
    fechaFin: text(row.FECHA_FIN),
    fechaRegistro: text(row.FECHA_REGISTRO),
    estado: citaEstadoFromDb(numberValue(row.ID_ESTADO)),
    motivo: "Consulta médica",
    historiaId: optionalNumber(row.ID_HISTORIA),
  };
}

const CITA_SELECT = `
  SELECT
    c.ID_CITA,
    c.ID_PACIENTE,
    p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE,
    p.TELEFONO AS PACIENTE_TELEFONO,
    p.CORREO AS PACIENTE_CORREO,
    a.ID_MEDICO,
    m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
    NVL(esp.VALOR, 'Sin especialidad') AS ESPECIALIDAD,
    a.ID_AGENDA,
    ${oracleDate("c.FECHA_HORA_INICIO")} AS FECHA_HORA,
    ${oracleDate("c.FECHA_HORA_FIN")} AS FECHA_FIN,
    ${oracleDate("c.FECHA_REGISTRO")} AS FECHA_REGISTRO,
    c.ID_ESTADO,
    h.ID_HISTORIA
  FROM TBL_CITAS c
  JOIN TBL_PACIENTES p ON p.ID_PACIENTE = c.ID_PACIENTE
  JOIN TBL_AGENDAS_MEDICOS a ON a.ID_AGENDA = c.ID_AGENDA
  JOIN TBL_MEDICOS m ON m.ID_MEDICO = a.ID_MEDICO
  LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
  LEFT JOIN TBL_HISTORIAS_CLINICAS h ON h.ID_CITA = c.ID_CITA
`;

async function fetchCita(id: number): Promise<Cita | null> {
  const rows = await withOracleConnection(async (connection) => {
    const result = await connection.execute(`${CITA_SELECT} WHERE c.ID_CITA = :id`, { id });
    return (result.rows ?? []) as Row[];
  });
  return rows[0] ? mapCita(rows[0]) : null;
}

const RECETA_SELECT = `
  SELECT
    r.ID_RECETA,
    r.ID_HISTORIA,
    h.ID_CITA,
    c.ID_PACIENTE,
    p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE,
    a.ID_MEDICO,
    m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
    NVL(esp.VALOR, 'Sin especialidad') AS ESPECIALIDAD,
    ${oracleDate("r.FECHA_EMISION")} AS FECHA_EMISION,
    r.ID_ESTADO
  FROM TBL_RECETAS_MEDICAS r
  JOIN TBL_HISTORIAS_CLINICAS h ON h.ID_HISTORIA = r.ID_HISTORIA
  JOIN TBL_CITAS c ON c.ID_CITA = h.ID_CITA
  JOIN TBL_PACIENTES p ON p.ID_PACIENTE = c.ID_PACIENTE
  JOIN TBL_AGENDAS_MEDICOS a ON a.ID_AGENDA = c.ID_AGENDA
  JOIN TBL_MEDICOS m ON m.ID_MEDICO = a.ID_MEDICO
  LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
`;

function mapReceta(row: Row, items: RecetaItem[]): Receta {
  return {
    id: numberValue(row.ID_RECETA),
    historiaId: numberValue(row.ID_HISTORIA),
    citaId: optionalNumber(row.ID_CITA),
    pacienteId: numberValue(row.ID_PACIENTE),
    pacienteNombre: text(row.PACIENTE_NOMBRE),
    medicoId: numberValue(row.ID_MEDICO),
    medicoNombre: text(row.MEDICO_NOMBRE),
    especialidad: text(row.ESPECIALIDAD) || "Sin especialidad",
    fechaEmision: text(row.FECHA_EMISION),
    estado: recetaEstadoFromDb(numberValue(row.ID_ESTADO)),
    items,
    totalItems: items.length,
  };
}

async function getItemsForRecetas(recetaIds: number[]): Promise<Map<number, RecetaItem[]>> {
  const map = new Map<number, RecetaItem[]>();
  if (!recetaIds.length) return map;

  const binds: Record<string, unknown> = {};
  const placeholders = recetaIds.map((id, index) => {
    const key = `id${index}`;
    binds[key] = id;
    return `:${key}`;
  });

  const rows = await withOracleConnection(async (connection) => {
    const result = await connection.execute(
      `SELECT
         d.ID_DETALLE,
         d.ID_RECETA,
         d.ID_MEDICAMENTO,
         med.NOMBRE AS MEDICAMENTO,
         NVL(med.PRESENTACION, 'Sin presentación') AS PRESENTACION,
         d.CANTIDAD,
         d.CANTIDAD_PENDIENTE,
         NVL(d.DESCRIPCION_USO, '') AS DESCRIPCION_USO,
         d.ID_ESTADO
       FROM TBL_DETALLES_RECETAS d
       JOIN TBL_MEDICAMENTOS med ON med.ID_MEDICAMENTO = d.ID_MEDICAMENTO
       WHERE d.ID_RECETA IN (${placeholders.join(", ")})
       ORDER BY d.ID_DETALLE`,
      binds
    );
    return (result.rows ?? []) as Row[];
  });

  rows.forEach((row) => {
    const recetaId = numberValue(row.ID_RECETA);
    const item: RecetaItem = {
      id: numberValue(row.ID_DETALLE),
      medicamentoId: numberValue(row.ID_MEDICAMENTO),
      medicamento: text(row.MEDICAMENTO),
      presentacion: text(row.PRESENTACION),
      cantidad: numberValue(row.CANTIDAD),
      cantidadPendiente: numberValue(row.CANTIDAD_PENDIENTE),
      indicaciones: text(row.DESCRIPCION_USO),
      estado: recetaEstadoFromDb(numberValue(row.ID_ESTADO)),
    };
    const list = map.get(recetaId) ?? [];
    list.push(item);
    map.set(recetaId, list);
  });

  return map;
}

function writeUnavailable(): never {
  throw new Error(
    "Esta operación aún no tiene paquete PL/SQL en modo Oracle (por ejemplo, cancelación masiva o reset de demo). Cambia DATA_SOURCE=mock para simularla."
  );
}

export const oracleRepository: AppRepository = {
  mode: "oracle",

  async login(input: LoginInput): Promise<Sesion> {
    try {
      const result = await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_SEGURIDAD.PRO_INICIAR_SESION(:usuario, :contrasena, :id, :rol, :entidad, :nombre); END;`,
          {
            usuario: input.usuario,
            contrasena: input.contrasena,
            id: { dir: BIND_OUT, type: NUMBER },
            rol: { dir: BIND_OUT, type: STRING, maxSize: 30 },
            entidad: { dir: BIND_OUT, type: NUMBER },
            nombre: { dir: BIND_OUT, type: STRING, maxSize: 200 },
          }
        )
      );

      const out = result.outBinds as {
        id?: number;
        rol?: string;
        entidad?: number | null;
        nombre?: string | null;
      };

      if (!out.id || !out.rol) {
        throw new Error("Credenciales inválidas.");
      }

      return {
        idUsuario: Number(out.id),
        usuario: input.usuario,
        rol: out.rol as RolSesion,
        idEntidad: out.entidad ? Number(out.entidad) : undefined,
        nombre: out.nombre ?? input.usuario,
      };
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async cerrarSesion(idUsuario: number): Promise<void> {
    try {
      await withOracleConnection((connection) =>
        connection.execute(`BEGIN PKG_SEGURIDAD.PRO_CERRAR_SESION(:id); END;`, { id: idUsuario })
      );
    } catch {
      // El cierre de sesión local no debe fallar por la auditoría.
    }
  },

  async getCitas(filtros?: CitaFiltros): Promise<Cita[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};

    if (filtros?.estado) {
      where.push("c.ID_ESTADO = :estado");
      binds.estado = citaEstadoToDb(filtros.estado);
    }
    if (filtros?.medicoId) {
      where.push("a.ID_MEDICO = :medicoId");
      binds.medicoId = filtros.medicoId;
    }
    if (filtros?.pacienteId) {
      where.push("c.ID_PACIENTE = :pacienteId");
      binds.pacienteId = filtros.pacienteId;
    }
    if (filtros?.desde) {
      where.push("TRUNC(c.FECHA_HORA_INICIO) >= TO_DATE(:desde, 'YYYY-MM-DD')");
      binds.desde = filtros.desde;
    }
    if (filtros?.hasta) {
      where.push("TRUNC(c.FECHA_HORA_INICIO) <= TO_DATE(:hasta, 'YYYY-MM-DD')");
      binds.hasta = filtros.hasta;
    }
    if (filtros?.texto) {
      where.push(
        "(UPPER(p.NOMBRES || ' ' || p.APELLIDOS) LIKE :texto OR UPPER(m.NOMBRES || ' ' || m.APELLIDOS) LIKE :texto OR UPPER(NVL(esp.NOMBRE, ' ')) LIKE :texto)"
      );
      binds.texto = `%${filtros.texto.toUpperCase()}%`;
    }

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `${CITA_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY c.FECHA_HORA_INICIO DESC`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map(mapCita);
  },

  async getCita(id: number): Promise<Cita | null> {
    return fetchCita(id);
  },

  async getAgendas(filtros?: { medicoId?: number; desde?: string; hasta?: string }): Promise<Agenda[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};
    if (filtros?.medicoId) {
      where.push("a.ID_MEDICO = :medicoId");
      binds.medicoId = filtros.medicoId;
    }
    if (filtros?.desde) {
      where.push("TRUNC(a.FECHA_HORA_INICIO) >= TO_DATE(:desde, 'YYYY-MM-DD')");
      binds.desde = filtros.desde;
    }
    if (filtros?.hasta) {
      where.push("TRUNC(a.FECHA_HORA_INICIO) <= TO_DATE(:hasta, 'YYYY-MM-DD')");
      binds.hasta = filtros.hasta;
    }

    const bloques = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           a.ID_AGENDA,
           a.ID_MEDICO,
           a.ID_ESTADO,
           m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
           NVL(esp.VALOR, 'Sin especialidad') AS ESPECIALIDAD,
           ${oracleDate("a.FECHA_HORA_INICIO")} AS INICIO,
           ${oracleDate("a.FECHA_HORA_FIN")} AS FIN
         FROM TBL_AGENDAS_MEDICOS a
         JOIN TBL_MEDICOS m ON m.ID_MEDICO = a.ID_MEDICO
         LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY a.FECHA_HORA_INICIO`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    const citasWhere: string[] = ["c.ID_ESTADO IN (3, 23)"];
    const citasBinds: Record<string, unknown> = {};
    if (filtros?.medicoId) {
      citasWhere.push("a.ID_MEDICO = :medicoId");
      citasBinds.medicoId = filtros.medicoId;
    }
    if (filtros?.desde) {
      citasWhere.push("TRUNC(a.FECHA_HORA_INICIO) >= TO_DATE(:desde, 'YYYY-MM-DD')");
      citasBinds.desde = filtros.desde;
    }
    if (filtros?.hasta) {
      citasWhere.push("TRUNC(a.FECHA_HORA_INICIO) <= TO_DATE(:hasta, 'YYYY-MM-DD')");
      citasBinds.hasta = filtros.hasta;
    }

    const citas = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           c.ID_CITA,
           c.ID_AGENDA,
           ${oracleDate("c.FECHA_HORA_INICIO")} AS INICIO,
           ${oracleDate("c.FECHA_HORA_FIN")} AS FIN,
           p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE
         FROM TBL_CITAS c
         JOIN TBL_AGENDAS_MEDICOS a ON a.ID_AGENDA = c.ID_AGENDA
         JOIN TBL_PACIENTES p ON p.ID_PACIENTE = c.ID_PACIENTE
         WHERE ${citasWhere.join(" AND ")}
         ORDER BY c.FECHA_HORA_INICIO`,
        citasBinds
      );
      return (result.rows ?? []) as Row[];
    });

    const porAgenda = new Map<number, BloqueCita[]>();
    citas.forEach((row) => {
      const id = numberValue(row.ID_AGENDA);
      const lista = porAgenda.get(id) ?? [];
      lista.push({
        id: numberValue(row.ID_CITA),
        inicio: text(row.INICIO),
        fin: text(row.FIN),
        pacienteNombre: text(row.PACIENTE_NOMBRE) || undefined,
      });
      porAgenda.set(id, lista);
    });

    return bloques.map((row) => {
      const id = numberValue(row.ID_AGENDA);
      const inicio = text(row.INICIO);
      const fin = text(row.FIN);
      const citasBloque = porAgenda.get(id) ?? [];
      const cupos = cuposDelBloque(inicio, fin, citasBloque);
      const estadoNum = numberValue(row.ID_ESTADO);
      const bloqueada = estadoNum === 62 || estadoNum === 63;
      const disponible = !bloqueada && cupos.length > 0;

      return {
        id,
        medicoId: numberValue(row.ID_MEDICO),
        medicoNombre: text(row.MEDICO_NOMBRE),
        especialidad: text(row.ESPECIALIDAD) || "Sin especialidad",
        inicio,
        fin,
        estado: bloqueada ? "BLOQUEADA" : disponible ? "DISPONIBLE" : "OCUPADA",
        disponible,
        duracionMinutos: DURACION_CITA_MINUTOS,
        cupos,
        cuposLibres: cupos.length,
        cuposTotales: contarCupos(inicio, fin),
        citas: citasBloque,
        citaId: citasBloque[0]?.id,
        pacienteNombre: citasBloque[0]?.pacienteNombre,
      };
    });
  },

  async getPacientes(filtros?: PacienteFiltros): Promise<Paciente[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};
    if (filtros?.medicoId) {
      where.push(
        `p.ID_PACIENTE IN (
           SELECT c.ID_PACIENTE
             FROM TBL_CITAS c
             JOIN TBL_AGENDAS_MEDICOS a ON a.ID_AGENDA = c.ID_AGENDA
            WHERE a.ID_MEDICO = :medicoId
         )`
      );
      binds.medicoId = filtros.medicoId;
    }

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           p.ID_PACIENTE,
           p.ID_USUARIO,
           p.NOMBRES,
           p.APELLIDOS,
           NVL(g.VALOR, 'No registra') AS GENERO,
           NVL(s.VALOR, 'No registra') AS GRUPO_SANGUINEO,
           TO_CHAR(p.FECHA_NACIMIENTO, 'YYYY-MM-DD') || 'T00:00:00-05:00' AS FECHA_NACIMIENTO,
           NVL(p.CORREO, '') AS CORREO,
           p.TELEFONO
         FROM TBL_PACIENTES p
         LEFT JOIN TBL_PARAMETROS g ON g.ID_PARAMETRO = p.ID_GENERO
         LEFT JOIN TBL_PARAMETROS s ON s.ID_PARAMETRO = p.GRUPO_SANGUINEO
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY p.APELLIDOS, p.NOMBRES`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => ({
      id: numberValue(row.ID_PACIENTE),
      usuarioId: numberValue(row.ID_USUARIO),
      nombres: text(row.NOMBRES),
      apellidos: text(row.APELLIDOS),
      nombreCompleto: `${text(row.NOMBRES)} ${text(row.APELLIDOS)}`.trim(),
      genero: text(row.GENERO),
      grupoSanguineo: text(row.GRUPO_SANGUINEO),
      fechaNacimiento: text(row.FECHA_NACIMIENTO),
      correo: text(row.CORREO),
      telefono: text(row.TELEFONO),
    }));
  },

  async getMedicos(): Promise<Medico[]> {
    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           m.ID_MEDICO,
           m.ID_USUARIO,
           m.NOMBRES,
           m.APELLIDOS,
           m.ID_ESPECIALIDAD,
           NVL(esp.VALOR, 'Sin especialidad') AS ESPECIALIDAD,
           m.TARJETA_PROFESIONAL,
           NVL(m.CORREO, '') AS CORREO,
           m.TELEFONO
         FROM TBL_MEDICOS m
         LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
         ORDER BY m.APELLIDOS, m.NOMBRES`
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => ({
      id: numberValue(row.ID_MEDICO),
      usuarioId: numberValue(row.ID_USUARIO),
      nombres: text(row.NOMBRES),
      apellidos: text(row.APELLIDOS),
      nombreCompleto: `${text(row.NOMBRES)} ${text(row.APELLIDOS)}`.trim(),
      especialidadId: numberValue(row.ID_ESPECIALIDAD),
      especialidad: text(row.ESPECIALIDAD),
      tarjetaProfesional: text(row.TARJETA_PROFESIONAL),
      correo: text(row.CORREO),
      telefono: text(row.TELEFONO),
    }));
  },

  async getHistorias(filtros?: HistoriaFiltros): Promise<Historia[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};
    if (filtros?.pacienteId) {
      where.push("c.ID_PACIENTE = :pacienteId");
      binds.pacienteId = filtros.pacienteId;
    }
    if (filtros?.medicoId) {
      where.push("a.ID_MEDICO = :medicoId");
      binds.medicoId = filtros.medicoId;
    }
    if (filtros?.texto) {
      where.push(
        "(UPPER(p.NOMBRES || ' ' || p.APELLIDOS) LIKE :texto OR UPPER(m.NOMBRES || ' ' || m.APELLIDOS) LIKE :texto OR UPPER(h.DIAGNOSTICO) LIKE :texto)"
      );
      binds.texto = `%${filtros.texto.toUpperCase()}%`;
    }

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           h.ID_HISTORIA,
           h.ID_CITA,
           c.ID_PACIENTE,
           p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE,
           a.ID_MEDICO,
           m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
           NVL(esp.VALOR, 'Sin especialidad') AS ESPECIALIDAD,
           ${oracleDate("h.FECHA_ATENCION")} AS FECHA_ATENCION,
           h.DIAGNOSTICO,
           NVL(h.NOTAS_MEDICAS, '') AS NOTAS_MEDICAS,
           r.ID_RECETA,
           r.ID_ESTADO AS RECETA_ESTADO
         FROM TBL_HISTORIAS_CLINICAS h
         JOIN TBL_CITAS c ON c.ID_CITA = h.ID_CITA
         JOIN TBL_PACIENTES p ON p.ID_PACIENTE = c.ID_PACIENTE
         JOIN TBL_AGENDAS_MEDICOS a ON a.ID_AGENDA = c.ID_AGENDA
         JOIN TBL_MEDICOS m ON m.ID_MEDICO = a.ID_MEDICO
         LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
         LEFT JOIN TBL_RECETAS_MEDICAS r ON r.ID_HISTORIA = h.ID_HISTORIA
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY h.FECHA_ATENCION DESC`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => ({
      id: numberValue(row.ID_HISTORIA),
      citaId: numberValue(row.ID_CITA),
      pacienteId: numberValue(row.ID_PACIENTE),
      pacienteNombre: text(row.PACIENTE_NOMBRE),
      medicoId: numberValue(row.ID_MEDICO),
      medicoNombre: text(row.MEDICO_NOMBRE),
      especialidad: text(row.ESPECIALIDAD),
      fechaAtencion: text(row.FECHA_ATENCION),
      diagnostico: text(row.DIAGNOSTICO),
      notas: text(row.NOTAS_MEDICAS),
      recetaId: optionalNumber(row.ID_RECETA),
      recetaEstado: row.RECETA_ESTADO ? recetaEstadoFromDb(numberValue(row.RECETA_ESTADO)) : undefined,
    }));
  },

  async getHistoria(id: number): Promise<Historia | null> {
    const list = await this.getHistorias();
    return list.find((historia) => historia.id === id) ?? null;
  },

  async getRecetas(filtros?: RecetaFiltros): Promise<Receta[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};
    if (filtros?.estado) {
      const estadoMap: Record<string, number[]> = {
        PENDIENTE: [29, 30],
        PARCIAL: [30],
        DISPENSADA: [31],
        ANULADA: [32],
      };
      const ids = estadoMap[filtros.estado] ?? [29, 30];
      const nombres = ids.map((valor, index) => {
        const key = `estado${index}`;
        binds[key] = valor;
        return `:${key}`;
      });
      where.push(`r.ID_ESTADO IN (${nombres.join(", ")})`);
    }
    if (filtros?.pacienteId) {
      where.push("c.ID_PACIENTE = :pacienteId");
      binds.pacienteId = filtros.pacienteId;
    }
    if (filtros?.medicoId) {
      where.push("a.ID_MEDICO = :medicoId");
      binds.medicoId = filtros.medicoId;
    }
    if (filtros?.texto) {
      where.push(
        "(UPPER(p.NOMBRES || ' ' || p.APELLIDOS) LIKE :texto OR UPPER(m.NOMBRES || ' ' || m.APELLIDOS) LIKE :texto)"
      );
      binds.texto = `%${filtros.texto.toUpperCase()}%`;
    }

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `${RECETA_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY r.FECHA_EMISION DESC`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    const items = await getItemsForRecetas(rows.map((row) => numberValue(row.ID_RECETA)));
    return rows.map((row) => mapReceta(row, items.get(numberValue(row.ID_RECETA)) ?? []));
  },

  async getReceta(id: number): Promise<Receta | null> {
    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(`${RECETA_SELECT} WHERE r.ID_RECETA = :id`, { id });
      return (result.rows ?? []) as Row[];
    });
    if (!rows[0]) return null;
    const items = await getItemsForRecetas([id]);
    return mapReceta(rows[0], items.get(id) ?? []);
  },

  async getMedicamentos(): Promise<Medicamento[]> {
    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           med.ID_MEDICAMENTO,
           med.NOMBRE,
           NVL(t.VALOR, 'Sin tipo') AS TIPO,
           NVL(med.DESCRIPCION, '') AS DESCRIPCION,
           NVL(med.PRESENTACION, '') AS PRESENTACION,
           med.STOCK_DISPONIBLE,
           med.STOCK_MINIMO
         FROM TBL_MEDICAMENTOS med
         LEFT JOIN TBL_PARAMETROS t ON t.ID_PARAMETRO = med.ID_TIPO_MEDICAMENTO
         ORDER BY med.NOMBRE`
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => {
      const stock = numberValue(row.STOCK_DISPONIBLE);
      const minimo = numberValue(row.STOCK_MINIMO);
      return {
        id: numberValue(row.ID_MEDICAMENTO),
        nombre: text(row.NOMBRE),
        tipo: text(row.TIPO),
        descripcion: text(row.DESCRIPCION),
        presentacion: text(row.PRESENTACION),
        stockDisponible: stock,
        stockMinimo: minimo,
        estadoStock: stockEstado(stock, minimo),
      };
    });
  },

  async getAuditoria(filtros?: AuditoriaFiltros): Promise<Auditoria[]> {
    const where: string[] = [];
    const binds: Record<string, unknown> = {};
    if (filtros?.accion) {
      where.push("ACCION = :accion");
      binds.accion = filtros.accion;
    }
    if (filtros?.tabla) {
      where.push("TABLA_AFECTADA = :tabla");
      binds.tabla = filtros.tabla;
    }
    if (filtros?.texto) {
      where.push(
        "(UPPER(NVL(USUARIO_ACTOR, ' ')) LIKE :texto OR UPPER(ACCION) LIKE :texto OR UPPER(NVL(DETALLES, ' ')) LIKE :texto)"
      );
      binds.texto = `%${filtros.texto.toUpperCase()}%`;
    }

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           ID_LOG,
           NVL(USUARIO_ACTOR, 'sistema') AS USUARIO_ACTOR,
           ACCION,
           TABLA_AFECTADA,
           NVL(DETALLES, '') AS DETALLES,
           ${oracleDate("FECHA_HORA")} AS FECHA_HORA
         FROM LOG_AUDITORIA
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY FECHA_HORA DESC`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => ({
      id: numberValue(row.ID_LOG),
      usuarioActor: text(row.USUARIO_ACTOR),
      accion: text(row.ACCION),
      tablaAfectada: text(row.TABLA_AFECTADA),
      detalles: text(row.DETALLES),
      fechaHora: text(row.FECHA_HORA),
    }));
  },

  async getDashboard(opciones?: { pacienteId?: number; medicoId?: number }): Promise<DashboardData> {
    const [citas, recetas, medicamentos, auditoria, pacientes, medicos] = await Promise.all([
      this.getCitas({ pacienteId: opciones?.pacienteId, medicoId: opciones?.medicoId }),
      this.getRecetas({
        estado: "PENDIENTE",
        pacienteId: opciones?.pacienteId,
        medicoId: opciones?.medicoId,
      }),
      this.getMedicamentos(),
      this.getAuditoria(),
      this.getPacientes(opciones?.medicoId ? { medicoId: opciones.medicoId } : undefined),
      this.getMedicos(),
    ]);

    const hoy = dateKey(new Date().toISOString());
    const citasHoy = citas.filter((cita) => dateKey(cita.fechaHora) === hoy).length;
    const programadas = citas.filter((cita) => cita.estado === "PROGRAMADA").length;
    const completadas = citas.filter((cita) => cita.estado === "COMPLETADA").length;
    const canceladas = citas.filter((cita) => cita.estado === "CANCELADA").length;
    const alertas = medicamentos
      .filter((medicamento) => medicamento.estadoStock !== "OK")
      .sort((a, b) => a.stockDisponible - b.stockDisponible);

    const especialidades = new Map<string, number>();
    citas.forEach((cita) => {
      especialidades.set(cita.especialidad, (especialidades.get(cita.especialidad) ?? 0) + 1);
    });

    return {
      citasHoy,
      citasProgramadas: programadas,
      citasCompletadas: completadas,
      citasCanceladas: canceladas,
      pacientesActivos: pacientes.length,
      medicosActivos: medicos.length,
      recetasPendientes: recetas.length,
      stockCritico: alertas.length,
      proximasCitas: citas
        .filter((cita) => cita.estado === "PROGRAMADA" && new Date(cita.fechaHora).getTime() >= Date.now() - 86_400_000)
        .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
        .slice(0, 6),
      citasPorEstado: [
        { key: "PROGRAMADA", name: "Programadas", value: programadas },
        { key: "COMPLETADA", name: "Completadas", value: completadas },
        { key: "CANCELADA", name: "Canceladas", value: canceladas },
      ],
      citasPorEspecialidad: [...especialidades.entries()]
        .map(([especialidad, total]) => ({ especialidad, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 6),
      alertasStock: alertas.slice(0, 5),
      actividadReciente: auditoria.slice(0, 6),
    };
  },

  async getReportes(
    desde: string,
    hasta: string,
    opciones?: { medicoId?: number }
  ): Promise<ReporteData> {
    const [citas, recetas] = await Promise.all([
      this.getCitas({ desde, hasta, medicoId: opciones?.medicoId }),
      this.getRecetas({ medicoId: opciones?.medicoId }),
    ]);

    const completadas = citas.filter((cita) => cita.estado === "COMPLETADA").length;
    const canceladas = citas.filter((cita) => cita.estado === "CANCELADA").length;
    const programadas = citas.filter((cita) => cita.estado === "PROGRAMADA").length;

    const especialidades = new Map<string, number>();
    citas.forEach((cita) => {
      especialidades.set(cita.especialidad, (especialidades.get(cita.especialidad) ?? 0) + 1);
    });

    const porDia = new Map<string, { total: number; canceladas: number }>();
    citas.forEach((cita) => {
      const key = dateKey(cita.fechaHora);
      const current = porDia.get(key) ?? { total: 0, canceladas: 0 };
      current.total += 1;
      if (cita.estado === "CANCELADA") current.canceladas += 1;
      porDia.set(key, current);
    });

    return {
      desde,
      hasta,
      resumen: {
        totalCitas: citas.length,
        completadas,
        canceladas,
        programadas,
        porcentajeCancelacion: citas.length ? Number(((canceladas / citas.length) * 100).toFixed(1)) : 0,
        recetasEmitidas: recetas.filter((receta) => {
          const key = dateKey(receta.fechaEmision);
          return key >= desde && key <= hasta;
        }).length,
      },
      porEstado: [
        { key: "PROGRAMADA", name: "Programadas", value: programadas },
        { key: "COMPLETADA", name: "Completadas", value: completadas },
        { key: "CANCELADA", name: "Canceladas", value: canceladas },
      ],
      porEspecialidad: [...especialidades.entries()]
        .map(([especialidad, total]) => ({ especialidad, total }))
        .sort((a, b) => b.total - a.total),
      porDia: [...porDia.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([fecha, value]) => ({
          fecha,
          label: fecha.slice(5),
          total: value.total,
          canceladas: value.canceladas,
        })),
      detalle: citas,
    };
  },

  async crearCita(input: NuevaCitaInput): Promise<Cita> {
    try {
      const result = await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_CITAS.PRO_RESERVAR_CITA(:paciente, :agenda, :inicio, :motivo, :actor, :id); END;`,
          {
            paciente: input.pacienteId,
            agenda: input.agendaId,
            inicio: oracleLocalDate(input.inicio),
            motivo: input.motivo ?? null,
            actor: "web",
            id: { dir: BIND_OUT, type: NUMBER },
          }
        )
      );

      const out = result.outBinds as { id?: number };
      const cita = out.id ? await fetchCita(Number(out.id)) : null;
      if (!cita) {
        throw new Error("La cita se creó pero no se pudo recuperar.");
      }
      return cita;
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async cancelarCita(input: CancelarCitaInput): Promise<void> {
    try {
      await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_CITAS.PRO_CANCELAR_CITA(:id, :motivo, :actor); END;`,
          {
            id: input.citaId,
            motivo: input.motivo ?? null,
            actor: "web",
          }
        )
      );
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async cancelarCitas(input: CancelarCitasInput): Promise<number> {
    try {
      const result = await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_CITAS.PRO_CANCELAR_CITAS_MEDICO(:medico, TO_DATE(:fecha, 'YYYY-MM-DD'), :motivo, :actor, :total); END;`,
          {
            medico: input.medicoId,
            fecha: input.fecha,
            motivo: input.motivo ?? null,
            actor: input.actor ?? "ADMIN",
            total: { dir: BIND_OUT, type: NUMBER },
          }
        )
      );
      const out = result.outBinds as { total?: number };
      return Number(out.total ?? 0);
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async registrarConsulta(input: ConsultaInput): Promise<Historia> {
    const notas = input.motivoConsulta
      ? `Motivo: ${input.motivoConsulta}${input.notas ? `\n${input.notas}` : ""}`
      : input.notas ?? null;

    try {
      await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN
             DBMS_SESSION.SET_IDENTIFIER(:actor);
             PKG_HISTORIA.PRO_REGISTRAR_CONSULTA(:cita, :diagnostico, :notas);
           END;`,
          {
            actor: "web",
            cita: input.citaId,
            diagnostico: input.diagnostico,
            notas,
          }
        )
      );

      const historia = (await this.getHistorias()).find(
        (item) => item.citaId === input.citaId
      );
      if (!historia) {
        throw new Error("La consulta se registró pero no se pudo recuperar la historia.");
      }
      return historia;
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async crearReceta(input: NuevaRecetaInput): Promise<Receta> {
    try {
      const result = await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_FARMACIA.PRO_EMITIR_RECETA(:historia, :items, :medico, :actor, :id); END;`,
          {
            historia: input.historiaId,
            items: JSON.stringify(input.items),
            medico: input.medicoId ?? null,
            actor: "web",
            id: { dir: BIND_OUT, type: NUMBER },
          }
        )
      );

      const out = result.outBinds as { id?: number };
      const receta = out.id ? await this.getReceta(Number(out.id)) : null;
      if (!receta) {
        throw new Error("La receta se creó pero no se pudo recuperar.");
      }
      return receta;
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async dispensarReceta(id: number, idFarmaceutico?: number): Promise<void> {
    try {
      await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_FARMACIA.PRO_DISPENSAR_RECETA(:id, :farmaceutico, :actor); END;`,
          {
            id,
            farmaceutico: idFarmaceutico ?? null,
            actor: "web",
          }
        )
      );
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async anularReceta(
    id: number,
    opciones?: { motivo?: string; medicoId?: number }
  ): Promise<void> {
    try {
      await withOracleConnection((connection) =>
        connection.execute(
          `BEGIN PKG_FARMACIA.PRO_ANULAR_RECETA(:id, :motivo, :medico, :actor); END;`,
          {
            id,
            motivo: opciones?.motivo ?? null,
            medico: opciones?.medicoId ?? null,
            actor: "web",
          }
        )
      );
    } catch (error) {
      throw new Error(friendlyOracleError(error));
    }
  },

  async resetDemo(): Promise<void> {
    writeUnavailable();
  },
};
