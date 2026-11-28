// El cliente sin conexión no usa cuentas: el progreso vive en el dispositivo.
import type { StudyRepository } from "@/lib/study/types";

const NO_ACCOUNT = "Las cuentas no están disponibles en la app sin conexión.";

export function browserSupabase(): never {
  throw new Error(NO_ACCOUNT);
}

export const AccountRepository = class {
  constructor(..._args: unknown[]) {
    throw new Error(NO_ACCOUNT);
  }
} as unknown as new (...args: unknown[]) => StudyRepository;
