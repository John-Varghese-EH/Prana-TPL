export const DLT_TEMPLATE_SKELETON =
  "GOVT-OD-108 ALERT: Trauma ID {#alphanumeric#} routed to {#alphanumeric#}. ETA {#alphanumeric#}m. Severity: {#alphanumeric#}. Prep: {#alphanumeric#}. Ref: {#cbn#}";

export interface DltRenderParams {
  incidentId: string;
  hospitalShortName: string;
  etaMinutes: number;
  severity: string;
  prep: string;
  reference: string;
}

export interface DltValidationResult {
  template: string;
  rendered: string;
  fixedCharRatio: number;
  maxVariableLength: number;
  compliant: boolean;
}

function clampVar(value: string, maxLen = 40): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > maxLen ? clean.slice(0, maxLen) : clean;
}

export function buildTraiDltAlert(params: DltRenderParams): DltValidationResult {
  const vars = [
    clampVar(params.incidentId),
    clampVar(params.hospitalShortName),
    clampVar(String(Math.max(1, Math.round(params.etaMinutes)))),
    clampVar(params.severity),
    clampVar(params.prep),
    clampVar(params.reference),
  ];

  const rendered = `GOVT-OD-108 ALERT: Trauma ID ${vars[0]} routed to ${vars[1]}. ETA ${vars[2]}m. Severity: ${vars[3]}. Prep: ${vars[4]}. Ref: ${vars[5]}`;

  const fixedPart = DLT_TEMPLATE_SKELETON.replace(/\{#[a-z]+#\}/g, "");
  const fixedCharRatio =
    rendered.length > 0 ? fixedPart.length / rendered.length : 0;
  const maxVariableLength = Math.max(...vars.map((v) => v.length));

  return {
    template: DLT_TEMPLATE_SKELETON,
    rendered,
    fixedCharRatio,
    maxVariableLength,
    compliant: fixedCharRatio >= 0.3 && maxVariableLength <= 40,
  };
}
