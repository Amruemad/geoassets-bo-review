"""SPIKE CODE (TASK-005), not the product.
Translate ArcGIS coded-value domain codes to names, subtype-aware.
A subtype (types[].domains) overrides the field-level domain unless it is 'inherited'."""


def _codes(domain):
    if not domain or domain.get("type") != "codedValue":
        return None
    return {cv["code"]: cv["name"] for cv in domain.get("codedValues") or []}


class DomainIndex:
    def __init__(self, layer_meta):
        self.type_field = layer_meta.get("typeIdField")
        self.field = {f["name"]: _codes(f.get("domain")) for f in layer_meta.get("fields", [])}
        self.subtype = {}
        for t in layer_meta.get("types") or []:
            self.subtype[t["id"]] = {k: _codes(v) for k, v in (t.get("domains") or {}).items()}

    def translate(self, props, field):
        value = props.get(field)
        if value is None:
            return None
        sub = {}
        if self.type_field:
            key = next((k for k in props if k.lower() == self.type_field.lower()), None)
            sub = self.subtype.get(props.get(key), {})
        table = sub.get(field) or self.field.get(field) or {}
        return table.get(value)


def bilingual_name(ix, props, ar_field, en_field):
    """Returns (name_ar, name_en, en_fallback). English missing -> Arabic name (D-064)."""
    ar = ix.translate(props, ar_field)
    en = ix.translate(props, en_field) if en_field else None
    return ar, (en or ar), en is None
