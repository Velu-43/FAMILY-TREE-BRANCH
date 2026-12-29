import pytest
from rest_framework.test import APIClient

from apps.accounts.models import User, UserSession
from apps.ai_assist.models import AISuggestion
from apps.members.models import Member, MemberName
from apps.relationships.models import Relationship


def _register(client: APIClient, email: str, name: str, password: str = "StrongPass!12345"):
    resp = client.post(
        "/api/v1/auth/register",
        {
            "email": email,
            "full_name": name,
            "password": password,
            "preferred_locale": "en",
            "privacy_consent": True,
        },
        format="json",
    )
    assert resp.status_code == 201, resp.data
    return resp.data


@pytest.mark.django_db
def test_health_endpoints():
    client = APIClient()
    live = client.get("/api/v1/health/live")
    assert live.status_code == 200
    assert live.data["status"] == "ok"

    ready = client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    assert ready.data["status"] == "ready"


@pytest.mark.django_db
def test_auth_refresh_rotation_and_reuse_detection():
    client = APIClient()
    data = _register(client, "arjun@example.com", "Arjun Kumar")
    old_refresh = data["refresh"]

    rot = client.post("/api/v1/auth/refresh", {"refresh": old_refresh}, format="json")
    assert rot.status_code == 200
    new_refresh = rot.data["refresh"]
    assert new_refresh != old_refresh

    # Replaying old_refresh MUST fail AND revoke the entire session family!
    replay = client.post("/api/v1/auth/refresh", {"refresh": old_refresh}, format="json")
    assert replay.status_code == 401

    after_revoke = client.post("/api/v1/auth/refresh", {"refresh": new_refresh}, format="json")
    assert after_revoke.status_code == 401
    user = User.objects.get(email="arjun@example.com")
    assert not UserSession.objects.filter(user=user, revoked_at__isnull=True).exists()


@pytest.mark.django_db
def test_living_and_minor_privacy_and_public_search():
    client = APIClient()
    reg = _register(client, "meena@example.com", "Meena S")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg['access']}")

    fam = client.post(
        "/api/v1/families",
        {"name": "Madurai Ramanathan Family", "origin_region": "Madurai, Tamil Nadu"},
        format="json",
    )
    assert fam.status_code == 201
    family_id = fam.data["id"]

    # Trying to make a living member PUBLIC must fail
    bad_living = client.post(
        f"/api/v1/families/{family_id}/members",
        {"display_name": "Living Person", "is_living": True, "default_visibility": "PUBLIC"},
        format="json",
    )
    assert bad_living.status_code == 400

    # Trying to make a minor PUBLIC must fail
    bad_minor = client.post(
        f"/api/v1/families/{family_id}/members",
        {
            "display_name": "Child Member",
            "is_living": False,
            "is_minor": True,
            "default_visibility": "PUBLIC",
        },
        format="json",
    )
    assert bad_minor.status_code == 400

    # Public deceased ancestor IS allowed in public search
    ancestor = client.post(
        f"/api/v1/families/{family_id}/members",
        {
            "display_name": "S. Subramanian",
            "given_name": "Subramanian",
            "initials": "S.",
            "gender": "MALE",
            "is_living": False,
            "is_minor": False,
            "birth_year": 1912,
            "death_year": 1988,
            "default_visibility": "PUBLIC",
        },
        format="json",
    )
    assert ancestor.status_code == 201
    MemberName.objects.create(
        member_id=ancestor.data["id"],
        lang_code="ta",
        script_code="Taml",
        name_type="NATIVE_SCRIPT",
        full_name="சுப்ரமணியன்",
    )

    # Unauthenticated public search finds deceased ancestor in both scripts, NEVER living Meena!
    anon = APIClient()
    pub_en = anon.get("/api/v1/public/search?q=subramanian")
    assert pub_en.status_code == 200
    assert pub_en.data["count"] == 1
    assert "biography" not in pub_en.data["results"][0]

    pub_ta = anon.get("/api/v1/public/search?q=சுப்ரமணியன்")
    assert pub_ta.status_code == 200
    assert pub_ta.data["count"] == 1

    pub_living = anon.get("/api/v1/public/search?q=Meena")
    assert pub_living.status_code == 200
    assert pub_living.data["count"] == 0


@pytest.mark.django_db
def test_cross_family_isolation_idor_blocked():
    c1 = APIClient()
    r1 = _register(c1, "family_a@example.com", "Owner A")
    c1.credentials(HTTP_AUTHORIZATION=f"Bearer {r1['access']}")
    fam_a = c1.post("/api/v1/families", {"name": "Family A"}, format="json").data["id"]

    c2 = APIClient()
    r2 = _register(c2, "family_b@example.com", "Owner B")
    c2.credentials(HTTP_AUTHORIZATION=f"Bearer {r2['access']}")

    # Owner B cannot view Family A members, tree, or audit logs
    assert c2.get(f"/api/v1/families/{fam_a}/members").status_code == 403
    assert c2.get(f"/api/v1/families/{fam_a}/tree").status_code == 403
    assert c2.get(f"/api/v1/families/{fam_a}/audit-logs").status_code == 403


@pytest.mark.django_db
def test_relationships_cycle_prevention_tree_and_path():
    client = APIClient()
    reg = _register(client, "tree_owner@example.com", "Karthik")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg['access']}")
    fam_id = client.post("/api/v1/families", {"name": "Karthik Family"}, format="json").data["id"]

    gp = client.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Grandpa Muthu", "is_living": False, "birth_year": 1930},
        format="json",
    ).data["id"]
    parent = client.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Father Selvam", "is_living": True, "birth_year": 1960},
        format="json",
    ).data["id"]
    child = client.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Son Ravi", "is_living": True, "birth_year": 1990},
        format="json",
    ).data["id"]

    assert (
        client.post(
            f"/api/v1/families/{fam_id}/relationships",
            {"from_member": gp, "to_member": parent, "relation_type": "PARENT_OF"},
            format="json",
        ).status_code
        == 201
    )
    assert (
        client.post(
            f"/api/v1/families/{fam_id}/relationships",
            {"from_member": parent, "to_member": child, "relation_type": "PARENT_OF"},
            format="json",
        ).status_code
        == 201
    )

    # Cycle child -> gp MUST be rejected!
    cycle = client.post(
        f"/api/v1/families/{fam_id}/relationships",
        {"from_member": child, "to_member": gp, "relation_type": "PARENT_OF"},
        format="json",
    )
    assert cycle.status_code == 400
    assert "cycle" in cycle.data["error"]["message"].lower()

    # Tree viewport returns all 3 nodes and 2 edges
    tree = client.get(f"/api/v1/families/{fam_id}/tree?root={parent}&up=2&down=2")
    assert tree.status_code == 200
    assert len(tree.data["nodes"]) == 3
    assert len(tree.data["edges"]) == 2

    # Relationship path finder recognizes Grandparent
    path = client.get(f"/api/v1/families/{fam_id}/relationship-path?from={child}&to={gp}")
    assert path.status_code == 200
    assert path.data["found"] is True
    assert path.data["label"] == "Grandparent"


@pytest.mark.django_db
def test_invitations_ai_human_approval_export_and_erasure():
    owner = APIClient()
    r_owner = _register(owner, "admin@example.com", "Admin User")
    owner.credentials(HTTP_AUTHORIZATION=f"Bearer {r_owner['access']}")
    fam_id = owner.post("/api/v1/families", {"name": "Network Family"}, format="json").data["id"]

    # Add two near-duplicate profiles
    m1 = owner.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Lakshmi Narayanan", "birth_year": 1975},
        format="json",
    ).data["id"]
    m2 = owner.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Lakshmi Narayana", "birth_year": 1975},
        format="json",
    ).data["id"]

    # AI scan MUST create PENDING suggestions only — never auto-merge!
    scan = owner.post(f"/api/v1/families/{fam_id}/ai-suggestions", format="json")
    assert scan.status_code == 200
    assert scan.data["created_count"] == 1
    sug_id = scan.data["results"][0]["id"]
    assert AISuggestion.objects.get(id=sug_id).status == "PENDING"
    assert Member.objects.filter(id__in=[m1, m2]).count() == 2

    # Human approves merge
    approve = owner.post(
        f"/api/v1/families/{fam_id}/ai-suggestions/{sug_id}/approve", format="json"
    )
    assert approve.status_code == 200
    assert approve.data["status"] == "APPROVED"
    assert Member.objects.filter(id__in=[m1, m2]).count() == 1

    # Invitation token works cleanly
    inv = owner.post(
        f"/api/v1/families/{fam_id}/invitations",
        {"role_input": "VIEWER", "invitee_email": "cousin@example.com"},
        format="json",
    )
    assert inv.status_code == 201
    token = inv.data["invite_token"]

    cousin = APIClient()
    r_cousin = _register(cousin, "cousin@example.com", "Cousin Priya")
    cousin.credentials(HTTP_AUTHORIZATION=f"Bearer {r_cousin['access']}")
    acc = cousin.post("/api/v1/invitations/accept", {"token": token}, format="json")
    assert acc.status_code == 200
    assert acc.data["family_id"] == fam_id

    # GEDCOM export works
    ged = owner.post(f"/api/v1/families/{fam_id}/exports", {"format": "GEDCOM"}, format="json")
    assert ged.status_code == 200
    assert b"0 HEAD" in ged.content and b"0 TRLR" in ged.content

    # JSON export works
    jexp = owner.post(f"/api/v1/families/{fam_id}/exports", {"format": "JSON"}, format="json")
    assert jexp.status_code == 200
    assert jexp.data["family"]["id"] == fam_id

    # DPDP account erasure anonymizes profile without hard-deleting structural record
    erase = owner.post("/api/v1/me/delete-account", {"confirm": True}, format="json")
    assert erase.status_code == 200
    erased_user = User.objects.get(id=r_owner["user"]["id"])
    assert erased_user.is_anonymized is True
    assert erased_user.is_active is False
    assert Relationship.objects.filter(family_id=fam_id).count() == 0


@pytest.mark.django_db
def test_password_reset_flow_revokes_existing_sessions():
    import re

    from django.core import mail

    client = APIClient()
    reg = _register(client, "reset_user@example.com", "Reset User")
    old_refresh = reg["refresh"]

    # Non-existent email returns generic 200 (no enumeration)
    unknown = client.post(
        "/api/v1/auth/password-reset/request", {"email": "nobody@example.com"}, format="json"
    )
    assert unknown.status_code == 200
    assert len(mail.outbox) == 0

    req = client.post(
        "/api/v1/auth/password-reset/request", {"email": "reset_user@example.com"}, format="json"
    )
    assert req.status_code == 200
    assert len(mail.outbox) == 1
    body = mail.outbox[0].body
    uid = re.search(r"uid:\s*(\S+)", body).group(1)
    token = re.search(r"token:\s*(\S+)", body).group(1)

    confirm = client.post(
        "/api/v1/auth/password-reset/confirm",
        {"uid": uid, "token": token, "new_password": "BrandNewStrongPass!987"},
        format="json",
    )
    assert confirm.status_code == 200

    # Old refresh token MUST be revoked after password reset
    assert client.post("/api/v1/auth/refresh", {"refresh": old_refresh}, format="json").status_code == 401
    # New password works
    login_ok = client.post(
        "/api/v1/auth/login",
        {"email": "reset_user@example.com", "password": "BrandNewStrongPass!987"},
        format="json",
    )
    assert login_ok.status_code == 200
