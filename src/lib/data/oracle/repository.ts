import "server-only";

import { withOracleConnection } from "@/lib/db/oracle";
import { dateKey } from "@/lib/format";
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
  Cita,
  CitaFiltros,
  DashboardData,
  Historia,
  HistoriaFiltros,
  Medicamento,
  Medico,
  Paciente,
  Receta,
  RecetaFiltros,
  RecetaItem,
  ReporteData,
} from "@/lib/domain/types";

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
    NVL(esp.NOMBRE, 'Sin especialidad') AS ESPECIALIDAD,
    a.ID_AGENDA,
    ${oracleDate("a.FECHA_HORA_INICIO")} AS FECHA_HORA,
    ${oracleDate("a.FECHA_HORA_FIN")} AS FECHA_FIN,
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

const RECETA_SELECT = `
  SELECT
    r.ID_RECETA,
    r.ID_HISTORIA,
    h.ID_CITA,
    c.ID_PACIENTE,
    p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE,
    a.ID_MEDICO,
    m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
    NVL(esp.NOMBRE, 'Sin especialidad') AS ESPECIALIDAD,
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
    "El modo Oracle está configurado para lecturas. Las escrituras requieren los paquetes PL/SQL del backend, que aún no están implementados. Cambia DATA_SOURCE=mock para simular acciones."
  );
}

export const oracleRepository: AppRepository = {
  mode: "oracle",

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
      where.push("TRUNC(a.FECHA_HORA_INICIO) >= TO_DATE(:desde, 'YYYY-MM-DD')");
      binds.desde = filtros.desde;
    }
    if (filtros?.hasta) {
      where.push("TRUNC(a.FECHA_HORA_INICIO) <= TO_DATE(:hasta, 'YYYY-MM-DD')");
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
        `${CITA_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY a.FECHA_HORA_INICIO DESC`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map(mapCita);
  },

  async getCita(id: number): Promise<Cita | null> {
    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(`${CITA_SELECT} WHERE c.ID_CITA = :id`, { id });
      return (result.rows ?? []) as Row[];
    });
    return rows[0] ? mapCita(rows[0]) : null;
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

    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           a.ID_AGENDA,
           a.ID_MEDICO,
           m.NOMBRES || ' ' || m.APELLIDOS AS MEDICO_NOMBRE,
           NVL(esp.NOMBRE, 'Sin especialidad') AS ESPECIALIDAD,
           ${oracleDate("a.FECHA_HORA_INICIO")} AS INICIO,
           ${oracleDate("a.FECHA_HORA_FIN")} AS FIN,
           ac.ID_CITA,
           p.NOMBRES || ' ' || p.APELLIDOS AS PACIENTE_NOMBRE
         FROM TBL_AGENDAS_MEDICOS a
         JOIN TBL_MEDICOS m ON m.ID_MEDICO = a.ID_MEDICO
         LEFT JOIN TBL_PARAMETROS esp ON esp.ID_PARAMETRO = m.ID_ESPECIALIDAD
         LEFT JOIN (
           SELECT ID_AGENDA, MAX(ID_CITA) AS ID_CITA
           FROM TBL_CITAS
           WHERE ID_ESTADO IN (3, 4)
           GROUP BY ID_AGENDA
         ) ac ON ac.ID_AGENDA = a.ID_AGENDA
         LEFT JOIN TBL_CITAS c ON c.ID_CITA = ac.ID_CITA
         LEFT JOIN TBL_PACIENTES p ON p.ID_PACIENTE = c.ID_PACIENTE
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY a.FECHA_HORA_INICIO`,
        binds
      );
      return (result.rows ?? []) as Row[];
    });

    return rows.map((row) => {
      const disponible = !row.ID_CITA;
      return {
        id: numberValue(row.ID_AGENDA),
        medicoId: numberValue(row.ID_MEDICO),
        medicoNombre: text(row.MEDICO_NOMBRE),
        especialidad: text(row.ESPECIALIDAD) || "Sin especialidad",
        inicio: text(row.INICIO),
        fin: text(row.FIN),
        estado: disponible ? "DISPONIBLE" : "OCUPADA",
        disponible,
        citaId: optionalNumber(row.ID_CITA),
        pacienteNombre: text(row.PACIENTE_NOMBRE) || undefined,
      };
    });
  },

  async getPacientes(): Promise<Paciente[]> {
    const rows = await withOracleConnection(async (connection) => {
      const result = await connection.execute(
        `SELECT
           p.ID_PACIENTE,
           p.ID_USUARIO,
           p.NOMBRES,
           p.APELLIDOS,
           NVL(g.NOMBRE, 'No registra') AS GENERO,
           NVL(s.NOMBRE, 'No registra') AS GRUPO_SANGUINEO,
           TO_CHAR(p.FECHA_NACIMIENTO, 'YYYY-MM-DD') || 'T00:00:00-05:00' AS FECHA_NACIMIENTO,
           NVL(p.CORREO, '') AS CORREO,
           p.TELEFONO
         FROM TBL_PACIENTES p
         LEFT JOIN TBL_PARAMETROS g ON g.ID_PARAMETRO = p.ID_GENERO
         LEFT JOIN TBL_PARAMETROS s ON s.ID_PARAMETRO = p.GRUPO_SANGUINEO
         ORDER BY p.APELLIDOS, p.NOMBRES`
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
           NVL(esp.NOMBRE, 'Sin especialidad') AS ESPECIALIDAD,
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
           NVL(esp.NOMBRE, 'Sin especialidad') AS ESPECIALIDAD,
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
      const estadoMap = { PENDIENTE: 3, DISPENSADA: 4, ANULADA: 5 };
      where.push("r.ID_ESTADO = :estado");
      binds.estado = estadoMap[filtros.estado];
    }
    if (filtros?.pacienteId) {
      where.push("c.ID_PACIENTE = :pacienteId");
      binds.pacienteId = filtros.pacienteId;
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
           NVL(t.NOMBRE, 'Sin tipo') AS TIPO,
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

  async getDashboard(): Promise<DashboardData> {
    const [citas, recetas, medicamentos, auditoria, pacientes, medicos] = await Promise.all([
      this.getCitas(),
      this.getRecetas({ estado: "PENDIENTE" }),
      this.getMedicamentos(),
      this.getAuditoria(),
      this.getPacientes(),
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

  async getReportes(desde: string, hasta: string): Promise<ReporteData> {
    const [citas, recetas] = await Promise.all([
      this.getCitas({ desde, hasta }),
      this.getRecetas(),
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

  async crearCita(): Promise<Cita> {
    return writeUnavailable();
  },

  async cancelarCita(): Promise<void> {
    writeUnavailable();
  },

  async cancelarCitas(): Promise<number> {
    return writeUnavailable();
  },

  async registrarConsulta(): Promise<Historia> {
    return writeUnavailable();
  },

  async crearReceta(): Promise<Receta> {
    return writeUnavailable();
  },

  async dispensarReceta(): Promise<void> {
    writeUnavailable();
  },

  async resetDemo(): Promise<void> {
    writeUnavailable();
  },
};
