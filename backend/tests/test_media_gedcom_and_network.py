import io

import pytest
from PIL import Image
from rest_framework.test import APIClient

from apps.media_archive.tasks import strip_exif_and_make_thumbnail, verify_magic_bytes


def _reg_auth(email: str, name: str) -> APIClient:
    c = APIClient()
    r = c.post(
        "/api/v1/auth/register",
        {
            "email": email,
            "full_name": name,
            "password": "StrongPass!12345",
            "preferred_locale": "en",
            "privacy_consent": True,
        },
        format="json",
    )
    assert r.status_code == 201
    c.credentials(HTTP_AUTHORIZATION=f"Bearer {r.data['access']}")
    return c


def test_media_magic_bytes_and_exif_stripping():
    # Spoofed executable disguised as JPEG must fail magic-byte check
    assert verify_magic_bytes(b"MZfake-exe-content", "image/jpeg") is False

    # Create a real JPEG with EXIF metadata tag (Artist / GPS placeholder)
    img = Image.new("RGB", (600, 400), color=(20, 120, 80))
    exif = img.getexif()
    exif[315] = "Private Photographer"
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif)
    raw_with_exif = buf.getvalue()

    assert verify_magic_bytes(raw_with_exif, "image/jpeg") is True
    clean_bytes, thumb_bytes = strip_exif_and_make_thumbnail(raw_with_exif, "image/jpeg")

    with Image.open(io.BytesIO(clean_bytes)) as cleaned:
        assert len(cleaned.getexif()) == 0
    with Image.open(io.BytesIO(thumb_bytes)) as thumb:
        assert thumb.width <= 480 and thumb.height <= 480


@pytest.mark.django_db
def test_gedcom_import_preview_and_commit():
    c = _reg_auth("gedcom@example.com", "Importer")
    fam_id = c.post("/api/v1/families", {"name": "GEDCOM Family"}, format="json").data["id"]

    sample_ged = """0 HEAD
1 SOUR TEST
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Muthu /Krishnan/
1 SEX M
1 BIRT
2 DATE 1925
1 DEAT Y
2 DATE 1998
0 @I2@ INDI
1 NAME Radha /Krishnan/
1 SEX F
1 BIRT
2 DATE 1930
0 @I3@ INDI
1 NAME Suresh /Krishnan/
1 SEX M
1 BIRT
2 DATE 1955
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
0 TRLR
"""

    prev = c.post(
        f"/api/v1/families/{fam_id}/imports/preview",
        {"gedcom_text": sample_ged},
        format="json",
    )
    assert prev.status_code == 200
    assert prev.data["individuals_count"] == 3
    assert prev.data["relationships_count"] == 3

    commit = c.post(
        f"/api/v1/families/{fam_id}/imports/commit",
        {"gedcom_text": sample_ged},
        format="json",
    )
    assert commit.status_code == 201
    assert commit.data["imported_members"] == 3
    assert commit.data["imported_relationships"] == 3
    assert commit.data["skipped_cycles"] == 0

    # Verify imported members default to FAMILY_ONLY (never PUBLIC!)
    members = c.get(f"/api/v1/families/{fam_id}/members").data["results"]
    assert all(m["default_visibility"] == "FAMILY_ONLY" for m in members)


@pytest.mark.django_db
def test_connected_family_mutual_approval_and_privacy_boundary():
    c_a = _reg_auth("fam_a_net@example.com", "Admin A")
    fam_a = c_a.post("/api/v1/families", {"name": "Family A Net"}, format="json").data["id"]

    c_b = _reg_auth("fam_b_net@example.com", "Admin B")
    fam_b = c_b.post("/api/v1/families", {"name": "Family B Net"}, format="json").data["id"]

    # Add a living CONNECTED_FAMILIES member and a PRIVATE member inside Family A
    shared = c_a.post(
        f"/api/v1/families/{fam_a}/members",
        {
            "display_name": "Bridge Relative",
            "is_living": True,
            "default_visibility": "CONNECTED_FAMILIES",
            "biography": "Secret family note",
        },
        format="json",
    ).data["id"]
    private_mem = c_a.post(
        f"/api/v1/families/{fam_a}/members",
        {
            "display_name": "Private Relative A",
            "is_living": True,
            "default_visibility": "PRIVATE",
        },
        format="json",
    ).data["id"]

    # Before approval, Family B CANNOT see Bridge Relative
    assert c_b.get(f"/api/v1/families/{fam_a}/members/{shared}").status_code == 403

    # Propose & mutually approve connection
    conn = c_a.post(
        f"/api/v1/families/{fam_a}/connections",
        {"target_family": fam_b, "note": "Marriage link"},
        format="json",
    )
    assert conn.status_code == 201
    conn_id = conn.data["id"]

    # Source admin cannot self-approve target side
    assert c_a.post(f"/api/v1/families/{fam_b}/connections/{conn_id}/approve").status_code == 403
    # Target admin approves
    app = c_b.post(f"/api/v1/families/{fam_b}/connections/{conn_id}/approve")
    assert app.status_code == 200
    assert app.data["status"] == "APPROVED"

    # Now Family B sees redacted view of Bridge Relative, NEVER PRIVATE member!
    view_bridge = c_b.get(f"/api/v1/families/{fam_a}/members/{shared}")
    assert view_bridge.status_code == 200
    assert view_bridge.data["is_redacted"] is True
    assert "biography" not in view_bridge.data
    assert c_b.get(f"/api/v1/families/{fam_a}/members/{private_mem}").status_code == 403


@pytest.mark.django_db
def test_seed_demo_family_command_and_public_tamil_search():
    from django.core.management import call_command
    from django.test import override_settings

    from apps.ai_assist.models import AISuggestion

    with override_settings(DEBUG=True):
        call_command("seed_demo_family")
        # Running twice is idempotent
        call_command("seed_demo_family")

    anon = APIClient()
    # Public deceased ancestor found in Tamil and English
    assert anon.get("/api/v1/public/search?q=subramanian").data["count"] == 1
    assert anon.get("/api/v1/public/search?q=சுப்ரமணியன்").data["count"] == 1
    # Living minor and living owner NEVER appear in public search
    assert anon.get("/api/v1/public/search?q=Aarav").data["count"] == 0
    assert anon.get("/api/v1/public/search?q=Karthik").data["count"] == 0
    # Intentional duplicate queued strictly as PENDING
    assert AISuggestion.objects.filter(status="PENDING").count() >= 1
    # Verify /api/v1/families returns accurate member_count (not just the owner row!)
    c = APIClient()
    tok = c.post(
        "/api/v1/auth/login",
        {"email": "demo.admin@ftb.local", "password": "DemoFamily!2026"},
        format="json",
    ).data["access"]
    c.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
    fams = c.get("/api/v1/families").data["results"]
    assert fams[0]["member_count"] == 9


@pytest.mark.django_db
def test_csv_export_formula_injection_safe_and_member_filters():
    c = _reg_auth("csv_owner@example.com", "CSV Owner")
    fam_id = c.post("/api/v1/families", {"name": "CSV Family"}, format="json").data["id"]

    c.post(
        f"/api/v1/families/{fam_id}/members",
        {
            "display_name": "=CMD|'/C calc'!A0",
            "is_living": False,
            "birth_year": 1945,
            "occupation": "+SUM(1,2)",
        },
        format="json",
    )

    resp = c.post(f"/api/v1/families/{fam_id}/exports", {"format": "CSV"}, format="json")
    assert resp.status_code == 200
    assert "text/csv" in resp["Content-Type"]
    text = resp.content.decode("utf-8")
    # Leading '=' and '+' MUST be neutralized with a leading single quote
    assert "'=CMD" in text
    assert "'+SUM" in text

    # Advanced filters: deceased + 1940s decade
    dec_res = c.get(f"/api/v1/families/{fam_id}/members?is_living=false&birth_decade=1940")
    assert dec_res.status_code == 200
    assert dec_res.data["count"] == 1
    assert c.get(f"/api/v1/families/{fam_id}/members?birth_decade=1980").data["count"] == 0
