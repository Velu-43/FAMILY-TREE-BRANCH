from .models import Permission, Role, RolePermission

DEFAULT_PERMISSIONS = [
    ("family.view", "View family dashboard and directory"),
    ("family.manage", "Update family settings and branches"),
    ("family.delete", "Archive or delete the family"),
    ("family.transfer", "Transfer family ownership"),
    ("member.view", "View authorized family members"),
    ("member.create", "Create new member profiles"),
    ("member.edit", "Edit member profiles"),
    ("member.delete", "Soft delete or restore members"),
    ("member.merge", "Approve profile merges"),
    ("relationship.edit", "Create, edit, or delete relationships"),
    ("relationship.approve", "Verify or approve disputed relationships"),
    ("invite.manage", "Create or revoke invitations and approve join requests"),
    ("connection.manage", "Propose or approve connected family links"),
    ("content.write", "Create stories, events, and upload media"),
    ("content.moderate", "Moderate or remove family stories and media"),
    ("export.run", "Export family tree data"),
    ("ai.review", "Approve or dismiss AI suggestions"),
    ("audit.view", "View family audit logs"),
]

ROLE_PERMISSION_MAP = {
    "FAMILY_OWNER": [code for code, _ in DEFAULT_PERMISSIONS],
    "FAMILY_ADMIN": [
        "family.view",
        "family.manage",
        "member.view",
        "member.create",
        "member.edit",
        "member.delete",
        "member.merge",
        "relationship.edit",
        "relationship.approve",
        "invite.manage",
        "connection.manage",
        "content.write",
        "content.moderate",
        "export.run",
        "ai.review",
        "audit.view",
    ],
    "BRANCH_ADMIN": [
        "family.view",
        "member.view",
        "member.create",
        "member.edit",
        "relationship.edit",
        "invite.manage",
        "content.write",
        "audit.view",
    ],
    "EDITOR": [
        "family.view",
        "member.view",
        "member.create",
        "member.edit",
        "relationship.edit",
        "content.write",
    ],
    "CONTRIBUTOR": [
        "family.view",
        "member.view",
        "member.create",
        "content.write",
    ],
    "VIEWER": [
        "family.view",
        "member.view",
    ],
}

ROLE_LABELS = {
    "FAMILY_OWNER": ("Family Owner", "family"),
    "FAMILY_ADMIN": ("Family Admin", "family"),
    "BRANCH_ADMIN": ("Branch Admin", "branch"),
    "EDITOR": ("Editor", "family"),
    "CONTRIBUTOR": ("Contributor", "family"),
    "VIEWER": ("Viewer", "family"),
}


def ensure_default_roles() -> None:
    perms = {}
    for code, desc in DEFAULT_PERMISSIONS:
        obj, _ = Permission.objects.get_or_create(code=code, defaults={"description": desc})
        perms[code] = obj

    for role_code, perm_codes in ROLE_PERMISSION_MAP.items():
        name, scope = ROLE_LABELS[role_code]
        role, _ = Role.objects.get_or_create(
            code=role_code,
            defaults={"name": name, "scope_level": scope},
        )
        for pcode in perm_codes:
            RolePermission.objects.get_or_create(role=role, permission=perms[pcode])
