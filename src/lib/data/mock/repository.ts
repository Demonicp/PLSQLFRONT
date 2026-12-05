import "server-only";

import { dateKey } from "@/lib/format";
import { normalizeText, stockEstado } from "@/lib/domain/estados";
import {
  DURACION_CITA_MINUTOS,
  cuposDelBloque,
  finCita,
  cuposTotales as contarCupos,
} from "@/lib/domain/agenda";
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
  NuevaCitaInput,
  NuevaRecetaInput,
  Paciente,
  PacienteFiltros,
  Receta,
  RecetaFiltros,
  ReporteData,
  ReporteResumen,
  RolSesion,
  Sesion,
  Medico,
} from "@/lib/domain/types";
import { getMockDb, nextId, resetMockDb } from "@/lib/data/mock/fixtures";

function citaMatches(cita: Cita, filtros?: CitaFiltros): boolean {
  if (!filtros) return true;
  if (filtros.estado && cita.estado !== filtros.estado) return false;
  if (filtros.medicoId && cita.medicoId !== filtros.medicoId) return false;
  if (filtros.pacienteId && cita.pacienteId !== filtros.pacienteId) return false;
  const key = dateKey(cita.fechaHora);
  if (filtros.desde && key < filtros.desde) return false;
  if (filtros.hasta && key > filtros.hasta) return false;
  if (filtros.texto) {
    const haystack = normalizeText(
      `${cita.pacienteNombre} ${cita.medicoNombre} ${cita.especialidad} ${cita.motivo ?? ""}`
    );
    if (!haystack.includes(normalizeText(filtros.texto))) return false;
  }
  return true;
}

function addAudit(accion: string, tablaAfectada: string, detalles: unknown): void {
  const db = getMockDb();
  db.auditoria.unshift({
    id: nextId(db.counters, "log"),
    usuarioActor: "admin.demo",
    accion,
    tablaAfectada,
    detalles: JSON.stringify(detalles),
    fechaHora: new Date().toISOString(),
  });
}

function refrescarAgenda(agenda: Agenda, citas: Cita[]): Agenda {
  const activas = citas.filter(
    (cita) =>
      cita.agendaId === agenda.id &&
      (cita.estado === "PROGRAMADA" || cita.estado === "COMPLETADA")
  );
  const citasBloque = activas.map((cita) => ({
    id: cita.id,
    inicio: cita.fechaHora,
    fin: cita.fechaFin,
    pacienteNombre: cita.pacienteNombre,
  }));
  const cupos = cuposDelBloque(agenda.inicio, agenda.fin, citasBloque);
  const pasado = new Date(agenda.fin).getTime() < Date.now();

  return {
    ...agenda,
    citas: citasBloque,
    cupos,
    cuposLibres: cupos.length,
    cuposTotales: contarCupos(agenda.inicio, agenda.fin),
    estado: pasado ? "BLOQUEADA" : cupos.length === 0 ? "OCUPADA" : "DISPONIBLE",
    disponible: !pasado && cupos.length > 0,
    citaId: citasBloque[0]?.id,
    pacienteNombre: citasBloque[0]?.pacienteNombre,
  };
}

function medicamentoView(medicamento: Medicamento): Medicamento {
  return {
    ...medicamento,
    estadoStock: stockEstado(medicamento.stockDisponible, medicamento.stockMinimo),
  };
}

interface DemoUser {
  usuario: string;
  contrasena: string;
  rol: RolSesion;
  idEntidad?: number;
  nombre: string;
}

const DEMO_USERS: DemoUser[] = [
  { usuario: "admin.demo", contrasena: "demo1234", rol: "ADMIN", nombre: "Administrador Demo" },
  { usuario: "medico.demo", contrasena: "demo1234", rol: "MEDICO", idEntidad: 101, nombre: "Dra. Camila Restrepo" },
  { usuario: "paciente.demo", contrasena: "demo1234", rol: "PACIENTE", idEntidad: 1, nombre: "Juan David Rodríguez" },
  { usuario: "farmaceutico.demo", contrasena: "demo1234", rol: "FARMACEUTICO", nombre: "Farmacéutico Demo" },
  { usuario: "recepcion.demo", contrasena: "demo1234", rol: "RECEPCION", nombre: "Recepción Demo" },
  { usuario: "auditor.demo", contrasena: "demo1234", rol: "AUDITOR", nombre: "Auditor Demo" },
];

export const mockRepository: AppRepository = {
  mode: "mock",

  async login(input: LoginInput): Promise<Sesion> {
    const usuario = input.usuario.trim().toLowerCase();
    const found = DEMO_USERS.find((item) => item.usuario === usuario);
    if (!found || found.contrasena !== input.contrasena) {
      throw new Error("Usuario o contraseña incorrectos.");
    }
    addAudit("INICIO_SESION", "TBL_USUARIOS", { usuario: found.usuario, rol: found.rol });
    return {
      idUsuario: 900 + DEMO_USERS.indexOf(found),
      usuario: found.usuario,
      rol: found.rol,
      idEntidad: found.idEntidad,
      nombre: found.nombre,
    };
  },

  async cerrarSesion(): Promise<void> {
    // Sin estado de sesión en el repositorio simulado.
  },

  async getDashboard(opciones?: { pacienteId?: number; medicoId?: number }): Promise<DashboardData> {
    const db = getMockDb();
    const citas = db.citas.filter(
      (cita) =>
        (!opciones?.pacienteId || cita.pacienteId === opciones.pacienteId) &&
        (!opciones?.medicoId || cita.medicoId === opciones.medicoId)
    );
    const hoy = dateKey(new Date().toISOString());
    const citasHoy = citas.filter((cita) => dateKey(cita.fechaHora) === hoy).length;
    const programadas = citas.filter((cita) => cita.estado === "PROGRAMADA").length;
    const completadas = citas.filter((cita) => cita.estado === "COMPLETADA").length;
    const canceladas = citas.filter((cita) => cita.estado === "CANCELADA").length;
    const recetasPendientes = db.recetas.filter(
      (receta) =>
        (receta.estado === "PENDIENTE" || receta.estado === "PARCIAL") &&
        (!opciones?.pacienteId || receta.pacienteId === opciones.pacienteId) &&
        (!opciones?.medicoId || receta.medicoId === opciones.medicoId)
    ).length;
    const alertas = db.medicamentos
      .map(medicamentoView)
      .filter((medicamento) => medicamento.estadoStock !== "OK")
      .sort((a, b) => a.stockDisponible - b.stockDisponible);

    const proximasCitas = citas
      .filter((cita) => cita.estado === "PROGRAMADA" && new Date(cita.fechaHora).getTime() >= Date.now() - 86_400_000)
      .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora))
      .slice(0, 6);

    const especialidades = new Map<string, number>();
    citas.forEach((cita) => {
      especialidades.set(cita.especialidad, (especialidades.get(cita.especialidad) ?? 0) + 1);
    });

    return {
      citasHoy,
      citasProgramadas: programadas,
      citasCompletadas: completadas,
      citasCanceladas: canceladas,
      pacientesActivos: opciones?.medicoId
        ? new Set(citas.map((cita) => cita.pacienteId)).size
        : db.pacientes.length,
      medicosActivos: db.medicos.length,
      recetasPendientes,
      stockCritico: alertas.length,
      proximasCitas,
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
      actividadReciente: db.auditoria.slice(0, 6),
    };
  },

  async getCitas(filtros?: CitaFiltros): Promise<Cita[]> {
    return getMockDb()
      .citas.filter((cita) => citaMatches(cita, filtros))
      .sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
  },

  async getCita(id: number): Promise<Cita | null> {
    return getMockDb().citas.find((cita) => cita.id === id) ?? null;
  },

  async crearCita(input: NuevaCitaInput): Promise<Cita> {
    const db = getMockDb();
    const paciente = db.pacientes.find((item) => item.id === input.pacienteId);
    if (!paciente) throw new Error("No se encontró el paciente seleccionado.");
    const medico = db.medicos.find((item) => item.id === input.medicoId);
    if (!medico) throw new Error("No se encontró el médico seleccionado.");
    const agenda = db.agendas.find((item) => item.id === input.agendaId);
    if (!agenda) throw new Error("No se encontró la agenda seleccionada.");
    if (agenda.medicoId !== medico.id) throw new Error("La agenda no pertenece al médico seleccionado.");
    if (!input.inicio) throw new Error("Selecciona un horario.");

    const inicioMs = new Date(input.inicio).getTime();
    const inicioBloque = new Date(agenda.inicio).getTime();
    const finBloque = new Date(agenda.fin).getTime();
    const duracion = DURACION_CITA_MINUTOS * 60_000;

    if (inicioMs < inicioBloque || inicioMs + duracion > finBloque) {
      throw new Error("La hora elegida no cabe dentro del bloque.");
    }
    if ((inicioMs - inicioBloque) % duracion !== 0) {
      throw new Error("La hora debe iniciar en un cupo de 3 horas.");
    }

    const claveDia = dateKey(new Date(inicioMs).toISOString());
    const solapa = db.citas.some(
      (cita) =>
        cita.medicoId === medico.id &&
        cita.estado === "PROGRAMADA" &&
        dateKey(cita.fechaHora) === claveDia &&
        inicioMs < new Date(cita.fechaFin).getTime() &&
        inicioMs + duracion > new Date(cita.fechaHora).getTime()
    );
    if (solapa) throw new Error("El médico ya tiene una cita en ese horario.");

    const actual = refrescarAgenda(agenda, db.citas);
    if (!actual.cupos.some((cupo) => new Date(cupo).getTime() === inicioMs)) {
      throw new Error("El horario seleccionado ya no está disponible.");
    }

    const cita: Cita = {
      id: nextId(db.counters, "cita"),
      pacienteId: paciente.id,
      pacienteNombre: paciente.nombreCompleto,
      pacienteTelefono: paciente.telefono,
      pacienteCorreo: paciente.correo,
      medicoId: medico.id,
      medicoNombre: medico.nombreCompleto,
      especialidad: medico.especialidad,
      agendaId: agenda.id,
      fechaHora: new Date(inicioMs).toISOString(),
      fechaFin: finCita(new Date(inicioMs).toISOString()),
      fechaRegistro: new Date().toISOString(),
      estado: "PROGRAMADA",
      motivo: input.motivo?.trim() || "Consulta médica",
    };

    db.citas.push(cita);
    Object.assign(agenda, refrescarAgenda(agenda, db.citas));
    addAudit("CREAR_CITA", "TBL_CITAS", {
      citaId: cita.id,
      paciente: paciente.nombreCompleto,
      medico: medico.nombreCompleto,
      fecha: cita.fechaHora,
    });
    return cita;
  },

  async cancelarCita(input: CancelarCitaInput): Promise<void> {
    const db = getMockDb();
    const cita = db.citas.find((item) => item.id === input.citaId);
    if (!cita) throw new Error("No se encontró la cita.");
    if (cita.estado === "CANCELADA") throw new Error("La cita ya está cancelada.");
    cita.estado = "CANCELADA";
    const agenda = db.agendas.find((item) => item.id === cita.agendaId);
    if (agenda) {
      Object.assign(agenda, refrescarAgenda(agenda, db.citas));
    }
    addAudit("CANCELAR_CITA", "TBL_CITAS", {
      citaId: cita.id,
      paciente: cita.pacienteNombre,
      motivo: input.motivo || "No indicado",
    });
  },

  async cancelarCitas(input: CancelarCitasInput): Promise<number> {
    const db = getMockDb();
    const objetivo = db.citas.filter(
      (cita) =>
        cita.medicoId === input.medicoId &&
        cita.estado === "PROGRAMADA" &&
        dateKey(cita.fechaHora) === input.fecha
    );
    objetivo.forEach((cita) => {
      cita.estado = "CANCELADA";
      const agenda = db.agendas.find((item) => item.id === cita.agendaId);
      if (agenda) {
        agenda.disponible = true;
        agenda.estado = "DISPONIBLE";
        delete agenda.citaId;
        delete agenda.pacienteNombre;
      }
    });
    addAudit("CANCELACION_MASIVA", "TBL_CITAS", {
      medicoId: input.medicoId,
      fecha: input.fecha,
      canceladas: objetivo.length,
      motivo: input.motivo || "No indicado",
    });
    return objetivo.length;
  },

  async getAgendas(filtros?: { medicoId?: number; desde?: string; hasta?: string }): Promise<Agenda[]> {
    const db = getMockDb();
    return db.agendas
      .filter((agenda) => {
        if (filtros?.medicoId && agenda.medicoId !== filtros.medicoId) return false;
        const key = dateKey(agenda.inicio);
        if (filtros?.desde && key < filtros.desde) return false;
        if (filtros?.hasta && key > filtros.hasta) return false;
        return true;
      })
      .map((agenda) => refrescarAgenda(agenda, db.citas))
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  },

  async getPacientes(filtros?: PacienteFiltros): Promise<Paciente[]> {
    const db = getMockDb();
    if (!filtros?.medicoId) {
      return [...db.pacientes].sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
    }
    const ids = new Set(
      db.citas.filter((cita) => cita.medicoId === filtros.medicoId).map((cita) => cita.pacienteId)
    );
    return db.pacientes
      .filter((paciente) => ids.has(paciente.id))
      .sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
  },

  async getMedicos(): Promise<Medico[]> {
    return [...getMockDb().medicos].sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
  },

  async getHistorias(filtros?: HistoriaFiltros): Promise<Historia[]> {
    return getMockDb()
      .historias.filter((historia) => {
        if (filtros?.pacienteId && historia.pacienteId !== filtros.pacienteId) return false;
        if (filtros?.medicoId && historia.medicoId !== filtros.medicoId) return false;
        if (filtros?.texto) {
          const haystack = normalizeText(
            `${historia.pacienteNombre} ${historia.medicoNombre} ${historia.diagnostico} ${historia.notas}`
          );
          if (!haystack.includes(normalizeText(filtros.texto))) return false;
        }
        return true;
      })
      .sort((a, b) => b.fechaAtencion.localeCompare(a.fechaAtencion));
  },

  async getHistoria(id: number): Promise<Historia | null> {
    return getMockDb().historias.find((historia) => historia.id === id) ?? null;
  },

  async registrarConsulta(input: ConsultaInput): Promise<Historia> {
    const db = getMockDb();
    const cita = db.citas.find((item) => item.id === input.citaId);
    if (!cita) throw new Error("No se encontró la cita seleccionada.");
    if (cita.estado !== "PROGRAMADA") {
      throw new Error(
        "Solo se puede registrar la consulta de una cita en estado Programada. Esta cita ya fue atendida o cancelada."
      );
    }
    if (!input.diagnostico.trim()) throw new Error("El diagnóstico es obligatorio.");

    const historia: Historia = {
      id: nextId(db.counters, "historia"),
      citaId: cita.id,
      pacienteId: cita.pacienteId,
      pacienteNombre: cita.pacienteNombre,
      medicoId: cita.medicoId,
      medicoNombre: cita.medicoNombre,
      especialidad: cita.especialidad,
      fechaAtencion: new Date().toISOString(),
      diagnostico: input.diagnostico.trim(),
      notas: input.notas?.trim() || "Sin notas adicionales.",
    };

    cita.estado = "COMPLETADA";
    cita.historiaId = historia.id;
    db.historias.push(historia);
    addAudit("REGISTRAR_CONSULTA", "TBL_HISTORIAS_CLINICAS", {
      historiaId: historia.id,
      citaId: cita.id,
      paciente: cita.pacienteNombre,
      diagnostico: historia.diagnostico,
    });
    return historia;
  },

  async getRecetas(filtros?: RecetaFiltros): Promise<Receta[]> {
    return getMockDb()
      .recetas.filter((receta) => {
        if (filtros?.estado === "PENDIENTE") {
          if (receta.estado !== "PENDIENTE" && receta.estado !== "PARCIAL") return false;
        } else if (filtros?.estado && receta.estado !== filtros.estado) {
          return false;
        }
        if (filtros?.pacienteId && receta.pacienteId !== filtros.pacienteId) return false;
        if (filtros?.medicoId && receta.medicoId !== filtros.medicoId) return false;
        if (filtros?.texto) {
          const haystack = normalizeText(
            `${receta.pacienteNombre} ${receta.medicoNombre} ${receta.items.map((item) => item.medicamento).join(" ")}`
          );
          if (!haystack.includes(normalizeText(filtros.texto))) return false;
        }
        return true;
      })
      .sort((a, b) => b.fechaEmision.localeCompare(a.fechaEmision));
  },

  async getReceta(id: number): Promise<Receta | null> {
    return getMockDb().recetas.find((receta) => receta.id === id) ?? null;
  },

  async crearReceta(input: NuevaRecetaInput): Promise<Receta> {
    const db = getMockDb();
    const historia = db.historias.find((item) => item.id === input.historiaId);
    if (!historia) throw new Error("No se encontró la historia clínica.");
    if (historia.recetaId) throw new Error("Esta historia ya tiene una receta asociada.");
    if (!input.items.length) throw new Error("Agrega al menos un medicamento a la receta.");

    const items = input.items.map((item) => {
      const medicamento = db.medicamentos.find((candidate) => candidate.id === item.medicamentoId);
      if (!medicamento) throw new Error("Uno de los medicamentos no existe.");
      if (item.cantidad <= 0) throw new Error("Las cantidades deben ser mayores a cero.");
      return {
        id: nextId(db.counters, "detalle"),
        medicamentoId: medicamento.id,
        medicamento: medicamento.nombre,
        presentacion: medicamento.presentacion,
        cantidad: item.cantidad,
        cantidadPendiente: item.cantidad,
        indicaciones: item.indicaciones?.trim() || "Según indicación médica.",
        estado: "PENDIENTE" as const,
      };
    });

    const receta: Receta = {
      id: nextId(db.counters, "receta"),
      historiaId: historia.id,
      citaId: historia.citaId,
      pacienteId: historia.pacienteId,
      pacienteNombre: historia.pacienteNombre,
      medicoId: historia.medicoId,
      medicoNombre: historia.medicoNombre,
      especialidad: historia.especialidad,
      fechaEmision: new Date().toISOString(),
      estado: "PENDIENTE",
      items,
      totalItems: items.length,
    };

    db.recetas.push(receta);
    historia.recetaId = receta.id;
    historia.recetaEstado = receta.estado;
    addAudit("EMITIR_RECETA", "TBL_RECETAS_MEDICAS", {
      recetaId: receta.id,
      historiaId: historia.id,
      paciente: historia.pacienteNombre,
      items: items.length,
    });
    return receta;
  },

  async dispensarReceta(id: number): Promise<void> {
    const db = getMockDb();
    const receta = db.recetas.find((item) => item.id === id);
    if (!receta) throw new Error("No se encontró la receta.");
    if (receta.estado === "DISPENSADA" || receta.estado === "ANULADA") {
      throw new Error("La receta ya fue dispensada o anulada.");
    }

    let entregadas = 0;
    receta.items.forEach((item) => {
      if (item.cantidadPendiente <= 0) {
        item.estado = "DISPENSADA";
        return;
      }
      const medicamento = db.medicamentos.find((candidate) => candidate.id === item.medicamentoId);
      const entrega = medicamento
        ? Math.min(item.cantidadPendiente, Math.max(0, medicamento.stockDisponible))
        : 0;
      if (medicamento && entrega > 0) {
        medicamento.stockDisponible -= entrega;
        medicamento.estadoStock = stockEstado(medicamento.stockDisponible, medicamento.stockMinimo);
      }
      item.cantidadPendiente -= entrega;
      item.estado = item.cantidadPendiente === 0 ? "DISPENSADA" : "PARCIAL";
      entregadas += entrega;
    });

    const pendientes = receta.items.reduce((total, item) => total + item.cantidadPendiente, 0);
    receta.estado = pendientes === 0 ? "DISPENSADA" : "PARCIAL";
    const historia = db.historias.find((item) => item.id === receta.historiaId);
    if (historia) historia.recetaEstado = receta.estado;
    addAudit("DISPENSAR_RECETA", "TBL_RECETAS_MEDICAS", {
      recetaId: receta.id,
      paciente: receta.pacienteNombre,
      entregadas,
      pendientes,
    });
  },

  async anularReceta(
    id: number,
    opciones?: { motivo?: string; medicoId?: number }
  ): Promise<void> {
    const db = getMockDb();
    const receta = db.recetas.find((item) => item.id === id);
    if (!receta) throw new Error("No se encontró la receta.");
    if (receta.estado === "DISPENSADA" || receta.estado === "ANULADA") {
      throw new Error("La receta ya fue dispensada o anulada.");
    }

    receta.items.forEach((item) => {
      if (item.estado !== "DISPENSADA") {
        item.estado = "ANULADA";
        item.cantidadPendiente = 0;
      }
    });
    receta.estado = "ANULADA";
    const historia = db.historias.find((item) => item.id === receta.historiaId);
    if (historia) historia.recetaEstado = "ANULADA";
    addAudit("ANULAR_RECETA", "TBL_RECETAS_MEDICAS", {
      recetaId: receta.id,
      motivo: opciones?.motivo ?? null,
    });
  },

  async getMedicamentos(): Promise<Medicamento[]> {
    return getMockDb()
      .medicamentos.map(medicamentoView)
      .sort((a, b) => a.nombre.localeCompare(b.nombre));
  },

  async getAuditoria(filtros?: AuditoriaFiltros): Promise<Auditoria[]> {
    return getMockDb()
      .auditoria.filter((log) => {
        if (filtros?.accion && log.accion !== filtros.accion) return false;
        if (filtros?.tabla && log.tablaAfectada !== filtros.tabla) return false;
        if (filtros?.texto) {
          const haystack = normalizeText(
            `${log.usuarioActor} ${log.accion} ${log.tablaAfectada} ${log.detalles}`
          );
          if (!haystack.includes(normalizeText(filtros.texto))) return false;
        }
        return true;
      })
      .sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
  },

  async getReportes(
    desde: string,
    hasta: string,
    opciones?: { medicoId?: number }
  ): Promise<ReporteData> {
    const db = getMockDb();
    const citas = db.citas
      .filter((cita) => {
        if (opciones?.medicoId && cita.medicoId !== opciones.medicoId) return false;
        const key = dateKey(cita.fechaHora);
        return key >= desde && key <= hasta;
      })
      .sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));

    const completadas = citas.filter((cita) => cita.estado === "COMPLETADA").length;
    const canceladas = citas.filter((cita) => cita.estado === "CANCELADA").length;
    const programadas = citas.filter((cita) => cita.estado === "PROGRAMADA").length;

    const resumen: ReporteResumen = {
      totalCitas: citas.length,
      completadas,
      canceladas,
      programadas,
      porcentajeCancelacion: citas.length ? Number(((canceladas / citas.length) * 100).toFixed(1)) : 0,
      recetasEmitidas: db.recetas.filter((receta) => {
        if (opciones?.medicoId && receta.medicoId !== opciones.medicoId) return false;
        const key = dateKey(receta.fechaEmision);
        return key >= desde && key <= hasta;
      }).length,
    };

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
      resumen,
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

  async resetDemo(): Promise<void> {
    resetMockDb();
  },
};
