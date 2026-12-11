// Translates ArcGIS coded-value domain codes to names (D-060, D-066 rule 7).
// A subtype domain (types[].domains, one per municipality) overrides the field-level domain.

export interface CodedDomain {
  type?: string;
  codedValues?: { code: number | string; name: string }[];
}

export interface LayerMeta {
  typeIdField?: string;
  fields?: { name: string; domain?: CodedDomain | null }[];
  types?: { id: number | string; domains?: Record<string, CodedDomain | null> }[];
}

type Table = Map<string, string>;

function table(domain: CodedDomain | null | undefined): Table | undefined {
  if (!domain || domain.type !== 'codedValue') return undefined;
  return new Map((domain.codedValues ?? []).map((cv) => [String(cv.code), cv.name]));
}

export class DomainIndex {
  private readonly typeField: string | undefined;
  private readonly fieldTables = new Map<string, Table | undefined>();
  private readonly subtypeTables = new Map<string, Map<string, Table | undefined>>();

  constructor(meta: LayerMeta) {
    this.typeField = meta.typeIdField;
    for (const f of meta.fields ?? []) this.fieldTables.set(f.name, table(f.domain));
    for (const t of meta.types ?? []) {
      const byField = new Map<string, Table | undefined>();
      for (const [field, dom] of Object.entries(t.domains ?? {})) byField.set(field, table(dom));
      this.subtypeTables.set(String(t.id), byField);
    }
  }

  // Name for a field's code, or null when the code is empty or has no name.
  translate(props: Record<string, unknown>, field: string): string | null {
    const value = props[field];
    if (value === null || value === undefined) return null;
    let sub: Map<string, Table | undefined> | undefined;
    if (this.typeField) {
      const key = Object.keys(props).find((k) => k.toLowerCase() === this.typeField!.toLowerCase());
      const typeValue = key ? props[key] : undefined;
      if (typeValue !== null && typeValue !== undefined) sub = this.subtypeTables.get(String(typeValue));
    }
    const t = sub?.get(field) ?? this.fieldTables.get(field);
    return t?.get(String(value)) ?? null;
  }
}
