import type { RolPreview } from "@/lib/domain/types";

export const ROLE_OPTIONS: { value: RolPreview; label: string; short: string }[] = [
  { value: "PACIENTE", label: "Paciente", short: "PAC" },
  { value: "MEDICO", label: "Médico", short: "MED" },
  { value: "RECEPCION", label: "Recepción", short: "REC" },
  { value: "FARMACEUTICO", label: "Farmacéutico", short: "FAR" },
  { value: "ADMIN", label: "Administrador", short: "ADM" },
  { value: "AUDITOR", label: "Auditor", short: "AUD" },
];

export function roleLabel(role: RolPreview): string {
  return ROLE_OPTIONS.find((option) => option.value === role)?.label ?? "Administrador";
}
