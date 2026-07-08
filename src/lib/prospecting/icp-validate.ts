import { IcpCriteria, IcpPersonaId } from "../types";
import { personaPresets } from "../persona-presets";

export interface IcpBody {
  name?: string;
  description?: string;
  criteria?: Partial<IcpCriteria>;
  triggerSignals?: string[];
  disqualifiers?: string[];
  targetPersonas?: IcpPersonaId[];
  excludeCompanies?: string[];
}

export interface IcpValues {
  name: string;
  description: string | null;
  criteria: IcpCriteria;
  triggerSignals: string[];
  disqualifiers: string[];
  targetPersonas: IcpPersonaId[];
  excludeCompanies: string[];
}

export function validateIcpBody(body: IcpBody): { error: string } | { values: IcpValues } {
  if (!body.name?.trim()) return { error: "name is required" };
  const personas = body.targetPersonas ?? [];
  if (personas.length === 0) return { error: "at least one target persona is required" };
  const invalid = personas.filter((p) => !(p in personaPresets));
  if (invalid.length > 0) return { error: `unknown persona(s): ${invalid.join(", ")}` };

  const cleanList = (list?: string[]) => (list ?? []).map((s) => s.trim()).filter(Boolean);
  const c = body.criteria ?? {};

  return {
    values: {
      name: body.name.trim(),
      description: body.description?.trim() || null,
      criteria: {
        industries: cleanList(c.industries),
        employeeRange: {
          min: typeof c.employeeRange?.min === "number" ? c.employeeRange.min : undefined,
          max: typeof c.employeeRange?.max === "number" ? c.employeeRange.max : undefined,
        },
        geographies: cleanList(c.geographies),
        revenueBand: c.revenueBand?.trim() || undefined,
        techStackHints: cleanList(c.techStackHints),
      },
      triggerSignals: cleanList(body.triggerSignals),
      disqualifiers: cleanList(body.disqualifiers),
      targetPersonas: personas,
      excludeCompanies: cleanList(body.excludeCompanies),
    },
  };
}
