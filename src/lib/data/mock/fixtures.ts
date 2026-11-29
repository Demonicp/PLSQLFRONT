import "server-only";

import {
  addDaysKey,
  dateKey,
  isoAtBogota,
  isoAtBogotaDate,
  todayKey,
} from "@/lib/format";
import {
  DURACION_CITA_MINUTOS,
  cuposDelBloque,
  finCita,
  cuposTotales as contarCupos,
} from "@/lib/domain/agenda";
import type {
  Agenda,
  Auditoria,
  Cita,
  Historia,
  Medicamento,
  Medico,
  Paciente,
  Receta,
  RecetaEstado,
  RecetaItem,
} from "@/lib/domain/types";
import { stockEstado } from "@/lib/domain/estados";

export interface MockDb {
  pacientes: Paciente[];
  medicos: Medico[];
  agendas: Agenda[];
  citas: Cita[];
  historias: Historia[];
  recetas: Receta[];
  medicamentos: Medicamento[];
  auditoria: Auditoria[];
  counters: {
    cita: number;
    historia: number;
    receta: number;
    detalle: number;
    log: number;
  };
}

const PACIENTES_BASE: [string, string, string, string, string, string][] = [
  ["Juan David", "Rodríguez", "M", "O+", "1990-05-14", "300 412 8871"],
  ["María Fernanda", "López", "F", "A+", "1985-09-02", "310 528 9043"],
  ["Carlos Andrés", "Gómez", "M", "B+", "1978-12-21", "315 337 1288"],
  ["Ana María", "Torres", "F", "AB+", "1995-03-08", "318 640 5521"],
  ["Luis Fernando", "Herrera", "M", "O+", "1969-07-30", "301 219 7744"],
  ["Valentina", "Ramírez", "F", "A+", "2001-11-11", "312 884 6015"],
  ["Santiago", "Castaño", "M", "O+", "1988-01-19", "320 553 9922"],
  ["Daniela", "Zapata", "F", "B+", "1992-06-25", "304 771 4438"],
  ["Andrés Felipe", "Morales", "M", "AB+", "1983-04-04", "316 208 7751"],
  ["Sofía", "Gutiérrez", "F", "A+", "1999-08-17", "311 950 3346"],
  ["Jorge Iván", "Cárdenas", "M", "O+", "1975-02-09", "319 402 1187"],
  ["Natalia", "Ospina", "F", "B+", "1997-10-13", "302 668 9904"],
  ["Sebastián", "Arias", "M", "A+", "2004-05-01", "313 220 5568"],
  ["Laura Marcela", "Ríos", "F", "O+", "1987-03-27", "317 885 4401"],
  ["Diego Alejandro", "Peña", "M", "AB+", "1981-11-05", "305 773 2289"],
  ["Camila", "Vélez", "F", "B+", "1993-12-12", "310 449 6672"],
  ["Felipe", "Montoya", "M", "A+", "1971-06-18", "318 330 8810"],
  ["Isabella", "Quintero", "F", "O+", "2000-09-29", "306 662 1195"],
  ["Ricardo", "Álvarez", "M", "B+", "1965-04-21", "315 778 3320"],
  ["Manuela", "Correa", "F", "A+", "1996-07-07", "312 118 7749"],
  ["Óscar Eduardo", "Silva", "M", "O+", "1979-10-02", "301 552 8846"],
  ["Paula Andrea", "Salazar", "F", "AB+", "1991-01-23", "320 334 9915"],
  ["Nicolás", "Ramírez", "M", "A+", "2006-02-15", "311 227 6640"],
  ["Juliana", "Restrepo", "F", "O+", "1984-08-09", "317 440 2298"],
];

const MEDICOS_BASE: [string, string, number, string][] = [
  ["Camila", "Restrepo", 12, "Medicina General"],
  ["Andrés", "Salazar", 13, "Pediatría"],
  ["Valentina", "Ospina", 14, "Cardiología"],
  ["Sebastián", "Mejía", 15, "Dermatología"],
  ["Isabella", "Cárdenas", 16, "Ginecología y Obstetricia"],
  ["Mateo", "Vargas", 17, "Ortopedia y Traumatología"],
  ["Mariana", "Gil", 18, "Neurología"],
  ["Samuel", "Rojas", 19, "Oftalmología"],
  ["Laura", "Betancur", 20, "Psicología"],
  ["Nicolás", "Arango", 21, "Odontología"],
];

const MEDICAMENTOS_BASE: [string, string, string, string, number, number][] = [
  ["Acetaminofén", "Analgésico", "Tableta 500 mg", "Caja x 20 tabletas", 240, 50],
  ["Ibuprofeno", "Antiinflamatorio", "Tableta 400 mg", "Caja x 20 tabletas", 18, 30],
  ["Amoxicilina", "Antibiótico", "Cápsula 500 mg", "Caja x 21 cápsulas", 120, 40],
  ["Loratadina", "Antihistamínico", "Tableta 10 mg", "Caja x 10 tabletas", 0, 20],
  ["Omeprazol", "Gastrointestinal", "Cápsula 20 mg", "Caja x 14 cápsulas", 85, 25],
  ["Metformina", "Antidiabético", "Tableta 850 mg", "Caja x 30 tabletas", 60, 20],
  ["Losartán", "Cardiovascular", "Tableta 50 mg", "Caja x 30 tabletas", 45, 20],
  ["Salbutamol", "Respiratorio", "Inhalador 100 mcg", "Inhalador x 200 dosis", 12, 15],
  ["Prednisona", "Corticoide", "Tableta 5 mg", "Caja x 30 tabletas", 70, 20],
  ["Diclofenaco", "Antiinflamatorio", "Gel 1%", "Tubo x 60 g", 30, 10],
  ["Cetirizina", "Antihistamínico", "Tableta 10 mg", "Caja x 10 tabletas", 95, 25],
  ["Insulina glargina", "Antidiabético", "Solución 100 UI/ml", "Vial x 10 ml", 8, 10],
  ["Suero oral", "Hidratación", "Polvo para solución", "Sobre x 500 ml", 150, 30],
  ["Alcohol antiséptico", "Dermatológico", "Solución 70%", "Frasco x 500 ml", 40, 15],
];

const DIAGNOSTICOS = [
  "Control de hipertensión arterial",
  "Faringitis aguda de origen viral",
  "Dermatitis atópica leve",
  "Lumbalgia mecánica",
  "Migraña sin aura",
  "Control prenatal de bajo riesgo",
  "Rinitis alérgica estacional",
  "Gastritis funcional",
  "Diabetes mellitus tipo 2 controlada",
  "Esguince de tobillo grado I",
  "Conjuntivitis alérgica",
  "Ansiedad generalizada",
  "Otitis media aguda",
  "Control odontológico preventivo",
  "Anemia ferropénica leve",
  "Dolor menstrual primario",
];

const NOTAS = [
  "Paciente refiere mejoría parcial. Se ajusta manejo y se dan recomendaciones de higiene del sueño.",
  "Signos vitales estables. Se solicita control en dos semanas y se explican signos de alarma.",
  "Se revisan resultados de laboratorio. Sin alteraciones significativas. Continúa tratamiento actual.",
  "Examen físico sin hallazgos agudos. Se recomienda hidratación, reposo relativo y analgesia condicionada.",
  "Se educa al paciente sobre adherencia al tratamiento y se refuerzan medidas preventivas.",
  "Paciente tolera adecuadamente el manejo. Se programa seguimiento y se entregan recomendaciones.",
];

const MOTIVOS = [
  "Consulta de control",
  "Dolor y malestar general",
  "Seguimiento de tratamiento",
  "Valoración inicial",
  "Control de resultados",
  "Síntomas respiratorios",
];

const ACCIONES_AUDITORIA = [
  "CREAR_CITA",
  "CANCELAR_CITA",
  "REGISTRAR_CONSULTA",
  "EMITIR_RECETA",
  "DISPENSAR_RECETA",
  "ACTUALIZAR_STOCK",
  "INICIO_SESION",
  "CANCELACION_MASIVA",
];

function buildPacientes(): Paciente[] {
  return PACIENTES_BASE.map(([nombres, apellidos, genero, sangre, fecha, telefono], index) => {
    const nombreCompleto = `${nombres} ${apellidos}`;
    const usuario = `${nombres.split(" ")[0]}.${apellidos}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return {
      id: index + 1,
      usuarioId: index + 1,
      nombres,
      apellidos,
      nombreCompleto,
      genero,
      grupoSanguineo: sangre,
      fechaNacimiento: `${fecha}T00:00:00-05:00`,
      correo: `${usuario}@correo.com`,
      telefono,
    };
  });
}

function buildMedicos(): Medico[] {
  return MEDICOS_BASE.map(([nombres, apellidos, especialidadId, especialidad], index) => {
    const nombreCompleto = `Dr${nombres.endsWith("a") ? "a." : "."} ${nombres} ${apellidos}`;
    const usuario = `${nombres}.${apellidos}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return {
      id: 101 + index,
      usuarioId: 501 + index,
      nombres,
      apellidos,
      nombreCompleto,
      especialidadId,
      especialidad,
      tarjetaProfesional: `TP-${45000 + index}`,
      correo: `${usuario}@clinicamedicitas.com`,
      telefono: `318 555 ${String(2100 + index)}`,
    };
  });
}

function buildMedicamentos(): Medicamento[] {
  return MEDICAMENTOS_BASE.map(([nombre, tipo, presentacion, descripcion, stock, minimo], index) => ({
    id: index + 1,
    nombre,
    tipo,
    descripcion,
    presentacion,
    stockDisponible: stock,
    stockMinimo: minimo,
    estadoStock: stockEstado(stock, minimo),
  }));
}

export function createSeedDb(): MockDb {
  const pacientes = buildPacientes();
  const medicos = buildMedicos();
  const medicamentos = buildMedicamentos();
  const today = todayKey();

  const agendas: Agenda[] = [];
  const agendaByKey = new Map<string, Agenda>();
  let agendaId = 1;

  for (let dayOffset = -10; dayOffset <= 10; dayOffset += 1) {
    const key = addDaysKey(today, dayOffset);
    for (const medico of medicos) {
      [
        { inicio: 7, fin: 12, idx: 0 },
        { inicio: 14, fin: 19, idx: 1 },
      ].forEach((turno) => {
        const agenda: Agenda = {
          id: agendaId++,
          medicoId: medico.id,
          medicoNombre: medico.nombreCompleto,
          especialidad: medico.especialidad,
          inicio: isoAtBogotaDate(key, turno.inicio),
          fin: isoAtBogotaDate(key, turno.fin),
          estado: "DISPONIBLE",
          disponible: true,
          duracionMinutos: DURACION_CITA_MINUTOS,
          cupos: [],
          cuposLibres: 0,
          cuposTotales: 3,
          citas: [],
        };
        agendas.push(agenda);
        agendaByKey.set(`${medico.id}|${key}|${turno.idx}`, agenda);
      });
    }
  }

  const citas: Cita[] = [];
  const historias: Historia[] = [];
  const recetas: Receta[] = [];
  const counters = {
    cita: 1,
    historia: 1,
    receta: 1,
    detalle: 1,
    log: 1,
  };

  let patientCursor = 0;

  function book(
    dayOffset: number,
    medicoIndex: number,
    turnoIndex: number,
    hora: number,
    estado: Cita["estado"],
    motivo: string
  ): Cita | null {
    const medico = medicos[medicoIndex % medicos.length];
    const key = addDaysKey(today, dayOffset);
    const agenda = agendaByKey.get(`${medico.id}|${key}|${turnoIndex}`);
    if (!agenda) return null;

    const inicio = isoAtBogotaDate(key, hora);
    if (agenda.citas.some((item) => item.inicio === inicio)) return null;

    const paciente = pacientes[patientCursor % pacientes.length];
    patientCursor += 1;
    const cita: Cita = {
      id: counters.cita++,
      pacienteId: paciente.id,
      pacienteNombre: paciente.nombreCompleto,
      pacienteTelefono: paciente.telefono,
      pacienteCorreo: paciente.correo,
      medicoId: medico.id,
      medicoNombre: medico.nombreCompleto,
      especialidad: medico.especialidad,
      agendaId: agenda.id,
      fechaHora: inicio,
      fechaFin: finCita(inicio),
      fechaRegistro: isoAtBogota(dayOffset - 2, 9, patientCursor % 50),
      estado,
      motivo,
    };

    citas.push(cita);
    if (estado !== "CANCELADA") {
      agenda.citas.push({
        id: cita.id,
        inicio: cita.fechaHora,
        fin: cita.fechaFin,
        pacienteNombre: cita.pacienteNombre,
      });
    }
    return cita;
  }

  for (let dayOffset = -8; dayOffset <= -1; dayOffset += 1) {
    for (let m = 0; m < 5; m += 1) {
      const index = (dayOffset + m + 20) % medicos.length;
      book(dayOffset, index, 0, 7, "COMPLETADA", MOTIVOS[(dayOffset + m + 20) % MOTIVOS.length]);
      book(dayOffset, index, 1, 14, "COMPLETADA", MOTIVOS[(dayOffset + m + 22) % MOTIVOS.length]);
    }
  }

  for (let dayOffset = 0; dayOffset <= 7; dayOffset += 1) {
    for (let m = 0; m < 5; m += 1) {
      const index = (dayOffset + m) % medicos.length;
      book(dayOffset, index, 0, 7, "PROGRAMADA", MOTIVOS[(dayOffset + m) % MOTIVOS.length]);
      book(dayOffset, index, 1, 14, "PROGRAMADA", MOTIVOS[(dayOffset + m + 3) % MOTIVOS.length]);
    }
  }

  for (let dayOffset = -2; dayOffset <= 2; dayOffset += 1) {
    for (let m = 5; m < 10; m += 1) {
      const index = (dayOffset + m + 20) % medicos.length;
      book(dayOffset, index, 0, 7, "CANCELADA", "Cancelada por el paciente");
      book(dayOffset, index, 1, 14, "CANCELADA", "Cancelada por el paciente");
    }
  }

  // Recalcular disponibilidad de cada bloque
  agendas.forEach((agenda) => {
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

    agenda.citas = citasBloque;
    agenda.cupos = cupos;
    agenda.cuposLibres = cupos.length;
    agenda.cuposTotales = contarCupos(agenda.inicio, agenda.fin);
    agenda.estado = pasado ? "BLOQUEADA" : cupos.length === 0 ? "OCUPADA" : "DISPONIBLE";
    agenda.disponible = !pasado && cupos.length > 0;
    agenda.citaId = citasBloque[0]?.id;
    agenda.pacienteNombre = citasBloque[0]?.pacienteNombre;
  });

  const completed = citas.filter((cita) => cita.estado === "COMPLETADA");
  completed.forEach((cita, index) => {
    const historia: Historia = {
      id: counters.historia++,
      citaId: cita.id,
      pacienteId: cita.pacienteId,
      pacienteNombre: cita.pacienteNombre,
      medicoId: cita.medicoId,
      medicoNombre: cita.medicoNombre,
      especialidad: cita.especialidad,
      fechaAtencion: cita.fechaHora,
      diagnostico: DIAGNOSTICOS[index % DIAGNOSTICOS.length],
      notas: NOTAS[index % NOTAS.length],
    };
    cita.historiaId = historia.id;
    historias.push(historia);
  });

  historias.slice(0, 9).forEach((historia, index) => {
    const estado: RecetaEstado = index % 3 === 0 ? "PENDIENTE" : "DISPENSADA";
    const items: RecetaItem[] = [];
    const itemCount = (index % 2) + 1;
    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const medicamento = medicamentos[(index * 2 + itemIndex) % medicamentos.length];
      const cantidad = (itemIndex % 2) + 1;
      items.push({
        id: counters.detalle++,
        medicamentoId: medicamento.id,
        medicamento: medicamento.nombre,
        presentacion: medicamento.presentacion,
        cantidad,
        cantidadPendiente: estado === "PENDIENTE" ? cantidad : 0,
        indicaciones:
          itemIndex === 0
            ? "Tomar una unidad cada 8 horas por 5 días."
            : "Aplicar según necesidad. No exceder la dosis indicada.",
        estado,
      });
    }

    const receta: Receta = {
      id: counters.receta++,
      historiaId: historia.id,
      citaId: historia.citaId,
      pacienteId: historia.pacienteId,
      pacienteNombre: historia.pacienteNombre,
      medicoId: historia.medicoId,
      medicoNombre: historia.medicoNombre,
      especialidad: historia.especialidad,
      fechaEmision: historia.fechaAtencion,
      estado,
      items,
      totalItems: items.length,
    };
    historia.recetaId = receta.id;
    historia.recetaEstado = estado;
    recetas.push(receta);
  });

  const auditoria: Auditoria[] = [];
  const actors = ["recepcion.demo", "dra.camila", "farmacia.demo", "admin.demo", "auditor.demo"];

  for (let index = 0; index < 24; index += 1) {
    const cita = citas[index % citas.length];
    const accion = ACCIONES_AUDITORIA[index % ACCIONES_AUDITORIA.length];
    const tabla =
      accion === "INICIO_SESION"
        ? "TBL_USUARIOS"
        : accion.includes("RECETA")
          ? "TBL_RECETAS_MEDICAS"
          : accion.includes("STOCK")
            ? "TBL_MEDICAMENTOS"
            : "TBL_CITAS";
    auditoria.push({
      id: counters.log++,
      usuarioActor: actors[index % actors.length],
      accion,
      tablaAfectada: tabla,
      detalles: JSON.stringify({
        citaId: cita.id,
        paciente: cita.pacienteNombre,
        medico: cita.medicoNombre,
        resultado: "OK",
      }),
      fechaHora: isoAtBogota(-index, 8 + (index % 9), (index * 7) % 60),
    });
  }

  auditoria.sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));

  return {
    pacientes,
    medicos,
    agendas,
    citas,
    historias,
    recetas,
    medicamentos,
    auditoria,
    counters,
  };
}

type MockGlobal = typeof globalThis & {
  __medicitasMockDb?: MockDb;
};

const globalForMock = globalThis as MockGlobal;

export function getMockDb(): MockDb {
  if (!globalForMock.__medicitasMockDb) {
    globalForMock.__medicitasMockDb = createSeedDb();
  }
  return globalForMock.__medicitasMockDb;
}

export function resetMockDb(): void {
  globalForMock.__medicitasMockDb = createSeedDb();
}

export function nextId(counters: MockDb["counters"], key: keyof MockDb["counters"]): number {
  const value = counters[key];
  counters[key] += 1;
  return value;
}

export function agendaDateKey(agenda: Agenda): string {
  return dateKey(agenda.inicio);
}

export function isPast(iso: string): boolean {
  return new Date(iso).getTime() < Date.now();
}
