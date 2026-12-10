"""SPIKE CODE (TASK-005), not the product. Unit tests for coded-value translation.
Run: .venv/Scripts/python -m unittest discover -s spikes/loader -v"""
import unittest
from domains import DomainIndex, bilingual_name

META = {
    "typeIdField": "MUNICIPALITY_NAME",
    "fields": [
        {"name": "MUNICIPALITY_NAME", "domain": {"type": "codedValue", "codedValues": [
            {"code": 10501, "name": "الدمام"}]}},
        {"name": "SUB_MUNICIPALITY_NAME", "domain": None},
        {"name": "SUB_MUNICIPALITY_ENGNAME", "domain": {"type": "codedValue", "codedValues": [
            {"code": 1, "name": "North Office"}]}},
        {"name": "DISTRICT_NAME", "domain": {"type": "codedValue", "codedValues": [
            {"code": 7, "name": "الفيصلية"}]}},
    ],
    "types": [{"id": 10501, "domains": {
        "SUB_MUNICIPALITY_NAME": {"type": "codedValue", "codedValues": [{"code": 1050101, "name": "شرق الدمام"}]},
        "DISTRICT_NAME": {"type": "inherited"}}}],
}


class TranslateTests(unittest.TestCase):
    def setUp(self):
        self.ix = DomainIndex(META)

    def test_field_level_domain(self):
        self.assertEqual(self.ix.translate({"MUNICIPALITY_NAME": 10501}, "MUNICIPALITY_NAME"), "الدمام")

    def test_subtype_domain_used_when_field_has_none(self):
        props = {"MUNICIPALITY_NAME": 10501, "SUB_MUNICIPALITY_NAME": 1050101}
        self.assertEqual(self.ix.translate(props, "SUB_MUNICIPALITY_NAME"), "شرق الدمام")

    def test_inherited_subtype_domain_falls_back_to_field_domain(self):
        props = {"MUNICIPALITY_NAME": 10501, "DISTRICT_NAME": 7}
        self.assertEqual(self.ix.translate(props, "DISTRICT_NAME"), "الفيصلية")

    def test_type_id_field_matched_case_insensitively(self):
        # The service reports typeIdField "Municipality_Name" while the attribute is "MUNICIPALITY_NAME".
        ix = DomainIndex(dict(META, typeIdField="Municipality_Name"))
        props = {"MUNICIPALITY_NAME": 10501, "SUB_MUNICIPALITY_NAME": 1050101}
        self.assertEqual(ix.translate(props, "SUB_MUNICIPALITY_NAME"), "شرق الدمام")

    def test_unknown_code_returns_none(self):
        self.assertIsNone(self.ix.translate({"MUNICIPALITY_NAME": 99999}, "MUNICIPALITY_NAME"))

    def test_null_value_returns_none(self):
        self.assertIsNone(self.ix.translate({"SUB_MUNICIPALITY_ENGNAME": None}, "SUB_MUNICIPALITY_ENGNAME"))


class BilingualNameTests(unittest.TestCase):
    def setUp(self):
        self.ix = DomainIndex(META)

    def test_english_from_its_own_field_domain(self):
        props = {"MUNICIPALITY_NAME": 10501, "SUB_MUNICIPALITY_NAME": 1050101, "SUB_MUNICIPALITY_ENGNAME": 1}
        self.assertEqual(bilingual_name(self.ix, props, "SUB_MUNICIPALITY_NAME", "SUB_MUNICIPALITY_ENGNAME"),
                         ("شرق الدمام", "North Office", False))

    def test_english_missing_falls_back_to_arabic_d064(self):
        props = {"MUNICIPALITY_NAME": 10501, "SUB_MUNICIPALITY_NAME": 1050101, "SUB_MUNICIPALITY_ENGNAME": None}
        self.assertEqual(bilingual_name(self.ix, props, "SUB_MUNICIPALITY_NAME", "SUB_MUNICIPALITY_ENGNAME"),
                         ("شرق الدمام", "شرق الدمام", True))

    def test_layer_without_english_field_falls_back_to_arabic(self):
        props = {"MUNICIPALITY_NAME": 10501, "DISTRICT_NAME": 7}
        self.assertEqual(bilingual_name(self.ix, props, "DISTRICT_NAME", None), ("الفيصلية", "الفيصلية", True))


if __name__ == "__main__":
    unittest.main()
