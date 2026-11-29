export const DURACION_CITA_MINUTOS = 90;

export interface BloqueCita {
  id: number;
  inicio: string;
  fin: string;
  pacienteNombre?: string;
}

export function finCita(inicio: string, duracion = DURACION_CITA_MINUTOS): string {
  return new Date(new Date(inicio).getTime() + duracion * 60_000).toISOString();
}

export function cuposTotales(
  inicio: string,
  fin: string,
  duracion = DURACION_CITA_MINUTOS
): number {
  const minutos = (new Date(fin).getTime() - new Date(inicio).getTime()) / 60_000;
  return Math.max(0, Math.floor(minutos / duracion));
}

export function cuposDelBloque(
  inicio: string,
  fin: string,
  citas: BloqueCita[],
  duracion = DURACION_CITA_MINUTOS
): string[] {
  const desde = new Date(inicio).getTime();
  const hasta = new Date(fin).getTime();
  const paso = duracion * 60_000;
  const ocupados = citas.map(
    (cita) => [new Date(cita.inicio).getTime(), new Date(cita.fin).getTime()] as const
  );

  const cupos: string[] = [];
  for (let actual = desde; actual + paso <= hasta; actual += paso) {
    const finalCupo = actual + paso;
    const cruza = ocupados.some(([a, b]) => actual < b && finalCupo > a);
    if (!cruza) cupos.push(new Date(actual).toISOString());
  }
  return cupos;
}
