"""Safe GEDCOM 5.5.1 / basic 7.0 parser with dry-run preview and transactional commit."""

import re

from django.db import transaction

from apps.audit.services import log_audit_event
from apps.families.models import Family, FamilyMembership
from apps.members.models import Member, normalize_search_text
from apps.relationships.models import Relationship
from apps.relationships.services import would_create_parent_cycle

_YEAR_RE = re.compile(r"\b(1[0-9]{3}|20[0-9]{2})\b")
_SEX_MAP = {"M": "MALE", "F": "FEMALE", "X": "OTHER"}


def parse_gedcom_preview(text: str, family_id=None) -> dict:
    """Parse GEDCOM text into structured individuals & family edges without writing to DB."""
    individuals: dict[str, dict] = {}
    families: dict[str, dict] = {}
    cur_type = None
    cur_id = None
    sub_tag = None

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        parts = line.split(" ", 2)
        if len(parts) < 2 or not parts[0].isdigit():
            continue
        level = int(parts[0])
        if level == 0:
            sub_tag = None
            if len(parts) >= 3 and parts[2] == "INDI":
                cur_type, cur_id = "INDI", parts[1]
                individuals[cur_id] = {
                    "xref": cur_id,
                    "display_name": "Unnamed Ancestor",
                    "given_name": "",
                    "family_name": "",
                    "gender": "UNKNOWN",
                    "birth_year": None,
                    "death_year": None,
                    "is_living": True,
                }
            elif len(parts) >= 3 and parts[2] == "FAM":
                cur_type, cur_id = "FAM", parts[1]
                families[cur_id] = {"husb": None, "wife": None, "children": []}
            else:
                cur_type, cur_id = None, None
        elif level == 1 and cur_id:
            tag = parts[1]
            val = parts[2] if len(parts) >= 3 else ""
            sub_tag = tag
            if cur_type == "INDI":
                rec = individuals[cur_id]
                if tag == "NAME":
                    cleaned = val.replace("/", " ").strip()
                    rec["display_name"] = re.sub(r"\s+", " ", cleaned) or "Unnamed Ancestor"
                    surname_match = re.search(r"/([^/]+)/", val)
                    if surname_match:
                        rec["family_name"] = surname_match.group(1).strip()
                    rec["given_name"] = re.sub(r"/[^/]*/", "", val).strip()
                elif tag == "SEX":
                    rec["gender"] = _SEX_MAP.get(val.strip().upper(), "UNKNOWN")
                elif tag == "DEAT":
                    rec["is_living"] = False
            elif cur_type == "FAM":
                frec = families[cur_id]
                if tag == "HUSB":
                    frec["husb"] = val.strip()
                elif tag == "WIFE":
                    frec["wife"] = val.strip()
                elif tag == "CHIL":
                    frec["children"].append(val.strip())
        elif level == 2 and cur_type == "INDI" and cur_id:
            tag = parts[1]
            val = parts[2] if len(parts) >= 3 else ""
            if tag == "DATE":
                ym = _YEAR_RE.search(val)
                if ym:
                    year = int(ym.group(1))
                    if sub_tag == "BIRT":
                        individuals[cur_id]["birth_year"] = year
                    elif sub_tag == "DEAT":
                        individuals[cur_id]["death_year"] = year
                        individuals[cur_id]["is_living"] = False

    # Flag likely existing duplicates in this family (never auto-merge!)
    existing_norm = set()
    if family_id:
        mem_ids = FamilyMembership.objects.filter(
            family_id=family_id, member__isnull=False
        ).values_list("member_id", flat=True)
        existing_norm = set(
            Member.objects.filter(id__in=mem_ids).values_list("search_normalized", flat=True)
        )

    for rec in individuals.values():
        rec["possible_duplicate"] = normalize_search_text(rec["display_name"]) in existing_norm

    edges = []
    for frec in families.values():
        if frec["husb"] and frec["wife"]:
            edges.append({"from_xref": frec["husb"], "to_xref": frec["wife"], "relation_type": "PARTNER_OF"})
        for parent_xref in (frec["husb"], frec["wife"]):
            if not parent_xref:
                continue
            for child_xref in frec["children"]:
                edges.append({"from_xref": parent_xref, "to_xref": child_xref, "relation_type": "PARENT_OF"})

    return {
        "individuals_count": len(individuals),
        "relationships_count": len(edges),
        "duplicate_warnings": sum(1 for r in individuals.values() if r["possible_duplicate"]),
        "individuals": list(individuals.values()),
        "relationships": edges,
    }


@transaction.atomic
def commit_gedcom_import(*, family_id, text: str, actor, request=None) -> dict:
    """Import GEDCOM individuals & relationships safely (living-private, cycle-checked)."""
    preview = parse_gedcom_preview(text, family_id=family_id)
    xref_to_member: dict[str, Member] = {}

    for rec in preview["individuals"]:
        # Enforce privacy-by-default: imported members start FAMILY_ONLY (never PUBLIC!)
        member = Member.objects.create(
            display_name=rec["display_name"][:200],
            given_name=rec["given_name"][:120],
            family_name=rec["family_name"][:120],
            gender=rec["gender"],
            birth_year=rec["birth_year"],
            death_year=rec["death_year"],
            is_living=rec["is_living"],
            is_minor=False,
            default_visibility=Member.Visibility.FAMILY_ONLY,
        )
        FamilyMembership.objects.create(
            family_id=family_id, member=member, status=FamilyMembership.Status.ACTIVE
        )
        xref_to_member[rec["xref"]] = member

    created_rels = 0
    skipped_cycles = 0
    for edge in preview["relationships"]:
        frm = xref_to_member.get(edge["from_xref"])
        to = xref_to_member.get(edge["to_xref"])
        if not frm or not to or frm.id == to.id:
            continue
        if edge["relation_type"] == "PARENT_OF" and would_create_parent_cycle(family_id, frm.id, to.id):
            skipped_cycles += 1
            continue
        if edge["relation_type"] == "PARTNER_OF" and str(frm.id) > str(to.id):
            frm, to = to, frm
        _, created = Relationship.objects.get_or_create(
            family_id=family_id,
            from_member=frm,
            to_member=to,
            relation_type=edge["relation_type"],
        )
        if created:
            created_rels += 1

    Family.objects.get(id=family_id).bump_tree_version()
    summary = {
        "imported_members": len(xref_to_member),
        "imported_relationships": created_rels,
        "skipped_cycles": skipped_cycles,
    }
    log_audit_event(
        action="family.gedcom_imported",
        target_type="Family",
        target_id=family_id,
        family_id=family_id,
        actor=actor,
        metadata=summary,
        request=request,
    )
    return summary
