import "server-only";

import { dateKey } from "@/lib/format";
import { normalizeText, stockEstado } from "@/lib/domain/estados";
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
  Medicamento,
  NuevaCitaInput,
  NuevaRecetaInput,
  Paciente,
  Receta,
  RecetaFiltros,
  ReporteData,
  ReporteResumen,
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

function medicamentoView(medicamento: Medicamento): Medicamento {
  return {
    ...medicamento,
    estadoStock: stockEstado(medicamento.stockDisponible, medicamento.stockMinimo),
  };
}

export const mockRepository: AppRepository = {
  mode: "mock",

  async getDashboard(): Promise<DashboardData> {
    const db = getMockDb();
    const citas = db.citas;
    const hoy = dateKey(new Date().toISOString());
    const citasHoy = citas.filter((cita) => dateKey(cita.fechaHora) === hoy).length;
    const programadas = citas.filter((cita) => cita.estado === "PROGRAMADA").length;
    const completadas = citas.filter((cita) => cita.estado === "COMPLETADA").length;
    const canceladas = citas.filter((cita) => cita.estado === "CANCELADA").length;
    const recetasPendientes = db.recetas.filter((receta) => receta.estado === "PENDIENTE").length;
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
      pacientesActivos: db.pacientes.length,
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
    if (!agenda.disponible) throw new Error("El horario seleccionado ya no está disponible.");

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
      fechaHora: agenda.inicio,
      fechaFin: agenda.fin,
      fechaRegistro: new Date().toISOString(),
      estado: "PROGRAMADA",
      motivo: input.motivo?.trim() || "Consulta médica",
    };

    db.citas.push(cita);
    agenda.disponible = false;
    agenda.estado = "OCUPADA";
    agenda.citaId = cita.id;
    agenda.pacienteNombre = paciente.nombreCompleto;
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
      agenda.disponible = true;
      agenda.estado = "DISPONIBLE";
      delete agenda.citaId;
      delete agenda.pacienteNombre;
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
    return getMockDb()
      .agendas.filter((agenda) => {
        if (filtros?.medicoId && agenda.medicoId !== filtros.medicoId) return false;
        const key = dateKey(agenda.inicio);
        if (filtros?.desde && key < filtros.desde) return false;
        if (filtros?.hasta && key > filtros.hasta) return false;
        return true;
      })
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
  },

  async getPacientes(): Promise<Paciente[]> {
    return [...getMockDb().pacientes].sort((a, b) => a.nombreCompleto.localeCompare(b.nombreCompleto));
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
        if (filtros?.estado && receta.estado !== filtros.estado) return false;
        if (filtros?.pacienteId && receta.pacienteId !== filtros.pacienteId) return false;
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
      if (medicamento.stockDisponible < item.cantidad) {
        throw new Error(`Stock insuficiente de ${medicamento.nombre}. Disponible: ${medicamento.stockDisponible}.`);
      }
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
    if (receta.estado !== "PENDIENTE") throw new Error("La receta ya fue dispensada o anulada.");

    for (const item of receta.items) {
      const medicamento = db.medicamentos.find((candidate) => candidate.id === item.medicamentoId);
      if (!medicamento) continue;
      if (medicamento.stockDisponible < item.cantidadPendiente) {
        throw new Error(`Stock insuficiente de ${medicamento.nombre} para dispensar la receta.`);
      }
    }

    receta.items.forEach((item) => {
      const medicamento = db.medicamentos.find((candidate) => candidate.id === item.medicamentoId);
      if (!medicamento) return;
      medicamento.stockDisponible -= item.cantidadPendiente;
      medicamento.estadoStock = stockEstado(medicamento.stockDisponible, medicamento.stockMinimo);
      item.cantidadPendiente = 0;
      item.estado = "DISPENSADA";
    });

    receta.estado = "DISPENSADA";
    const historia = db.historias.find((item) => item.id === receta.historiaId);
    if (historia) historia.recetaEstado = "DISPENSADA";
    addAudit("DISPENSAR_RECETA", "TBL_RECETAS_MEDICAS", {
      recetaId: receta.id,
      paciente: receta.pacienteNombre,
      items: receta.items.length,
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

  async getReportes(desde: string, hasta: string): Promise<ReporteData> {
    const db = getMockDb();
    const citas = db.citas
      .filter((cita) => {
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
