import pytest
from rest_framework.test import APIClient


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


@pytest.mark.django_db
def test_story_and_event_edit_soft_delete_and_cross_family_isolation():
    owner = _reg_auth("story_owner@example.com", "Story Owner")
    fam_id = owner.post("/api/v1/families", {"name": "Story Family"}, format="json").data["id"]

    other = _reg_auth("outsider@example.com", "Outsider")

    story = owner.post(
        f"/api/v1/families/{fam_id}/stories",
        {"title": "Old House", "body_markdown": "Built in 1945."},
        format="json",
    )
    assert story.status_code == 201
    sid = story.data["id"]

    # Outsider cannot edit or delete
    assert other.patch(f"/api/v1/families/{fam_id}/stories/{sid}", {"title": "Hacked"}, format="json").status_code == 403
    assert other.delete(f"/api/v1/families/{fam_id}/stories/{sid}").status_code == 403

    # Owner edits & soft-deletes
    patched = owner.patch(
        f"/api/v1/families/{fam_id}/stories/{sid}", {"title": "Ancestral Home (1945)"}, format="json"
    )
    assert patched.status_code == 200
    assert patched.data["title"] == "Ancestral Home (1945)"
    assert owner.delete(f"/api/v1/families/{fam_id}/stories/{sid}").status_code == 204
    assert owner.get(f"/api/v1/families/{fam_id}/stories").data["results"] == []

    # Event create, edit, soft-delete
    ev = owner.post(
        f"/api/v1/families/{fam_id}/events",
        {"title": "Reunion", "starts_at": "2027-01-14T10:00:00Z", "venue": "Madurai"},
        format="json",
    )
    assert ev.status_code == 201
    eid = ev.data["id"]
    assert owner.patch(f"/api/v1/families/{fam_id}/events/{eid}", {"venue": "Chennai"}, format="json").status_code == 200
    assert owner.delete(f"/api/v1/families/{fam_id}/events/{eid}").status_code == 204
    assert owner.get(f"/api/v1/families/{fam_id}/events").data["results"] == []


@pytest.mark.django_db
def test_member_soft_delete_trash_and_restore():
    owner = _reg_auth("trash_owner@example.com", "Trash Owner")
    fam_id = owner.post("/api/v1/families", {"name": "Trash Family"}, format="json").data["id"]

    m = owner.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Accidentally Removed"},
        format="json",
    )
    assert m.status_code == 201
    mid = m.data["id"]

    # Soft delete -> hidden from normal list, visible in trash
    assert owner.delete(f"/api/v1/families/{fam_id}/members/{mid}").status_code == 204
    trash = owner.get(f"/api/v1/families/{fam_id}/members/trash")
    assert trash.status_code == 200
    assert trash.data["count"] == 1
    assert trash.data["results"][0]["id"] == mid

    # Restore -> back in normal list, trash empty
    restored = owner.post(f"/api/v1/families/{fam_id}/members/{mid}/restore")
    assert restored.status_code == 200
    assert restored.data["display_name"] == "Accidentally Removed"
    assert owner.get(f"/api/v1/families/{fam_id}/members/trash").data["count"] == 0


@pytest.mark.django_db
def test_minor_guardianship_controls_and_security():
    owner = _reg_auth("guard_owner@example.com", "Guard Owner")
    fam_id = owner.post("/api/v1/families", {"name": "Guardian Family"}, format="json").data["id"]
    outsider = _reg_auth("guard_out@example.com", "Outsider")

    adult = owner.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Adult Relative", "is_minor": False},
        format="json",
    ).data["id"]
    minor = owner.post(
        f"/api/v1/families/{fam_id}/members",
        {"display_name": "Minor Child", "is_minor": True, "birth_year": 2019},
        format="json",
    ).data["id"]

    # Reject assigning guardian to non-minor
    assert (
        owner.post(
            f"/api/v1/families/{fam_id}/members/{adult}/guardianships",
            {"guardian_email": "guard_owner@example.com"},
            format="json",
        ).status_code
        == 400
    )

    # Reject outsider user not in family
    assert (
        owner.post(
            f"/api/v1/families/{fam_id}/members/{minor}/guardianships",
            {"guardian_email": "guard_out@example.com"},
            format="json",
        ).status_code
        == 400
    )
    assert (
        outsider.post(
            f"/api/v1/families/{fam_id}/members/{minor}/guardianships",
            {"guardian_email": "guard_owner@example.com"},
            format="json",
        ).status_code
        == 403
    )

    # Valid assignment & removal
    assigned = owner.post(
        f"/api/v1/families/{fam_id}/members/{minor}/guardianships",
        {"guardian_email": "guard_owner@example.com", "relation_label": "Mother"},
        format="json",
    )
    assert assigned.status_code == 201
    gid = assigned.data["id"]
    assert assigned.data["is_verified"] is True

    listing = owner.get(f"/api/v1/families/{fam_id}/members/{minor}/guardianships")
    assert listing.status_code == 200 and len(listing.data) == 1

    assert owner.delete(f"/api/v1/families/{fam_id}/members/{minor}/guardianships/{gid}").status_code == 204
    assert owner.get(f"/api/v1/families/{fam_id}/members/{minor}/guardianships").data == []
