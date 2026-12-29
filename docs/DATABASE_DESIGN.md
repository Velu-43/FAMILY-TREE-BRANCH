# Database Design — FAMILY TREE BRANCH

**Engine:** PostgreSQL (16+ recommended)  
**Primary Keys:** UUID (`uuidv7` when available / sortable time-ordered UUID, or `uuidv4` fallback)  
**Extensions:** `pg_trgm` (fuzzy name search), `unaccent` (accent-insensitive search), `pgcrypto`

---

## 1. Key Modeling Principle: One Person, Many Families

The most critical design decision in a connected family network is separating **login accounts**, **real human profiles**, and **family memberships**:

- **`users`**: Authentication account (email/phone/password). Many ancestors and young children have **no** `user` account.
- **`members`**: Canonical real-world person profile. May optionally be linked 1-to-1 to a `user` after claiming.
- **`family_memberships`**: Connects a `member` (and optionally `user`) to a `family` and `family_branch`, carrying **family-scoped roles, branch scope, and family-specific visibility**.
- **`family_connections`**: Explicitly links two `families` (e.g., via marriage across trees) with **mutual admin approval**.

This means a person who marries from Family A into Family B keeps **one canonical `member` identity** without duplicate copies — while **private family notes stay isolated inside each family**.

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| MEMBERS : "claims"
    USERS ||--o{ USER_SESSIONS : "has"
    USERS ||--o{ CONSENT_RECORDS : "grants"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "performs"

    FAMILIES ||--o{ FAMILY_BRANCHES : "contains"
    FAMILIES ||--o{ FAMILY_MEMBERSHIPS : "has"
    FAMILY_BRANCHES ||--o{ FAMILY_MEMBERSHIPS : "groups"
    MEMBERS ||--o{ FAMILY_MEMBERSHIPS : "participates"
    ROLES ||--o{ FAMILY_MEMBERSHIPS : "assigned"
    ROLES ||--o{ ROLE_PERMISSIONS : "includes"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted"

    FAMILIES ||--o{ FAMILY_CONNECTIONS : "links_from"
    FAMILIES ||--o{ FAMILY_CONNECTIONS : "links_to"
    MEMBERS ||--o{ FAMILY_CONNECTIONS : "bridge_member"

    PLACES ||--o{ MEMBERS : "native_or_birth_place"
    MEMBERS ||--o{ MEMBER_NAMES : "known_as"
    MEMBERS ||--o{ GUARDIANSHIPS : "ward"
    USERS ||--o{ GUARDIANSHIPS : "guardian"

    MEMBERS ||--o{ RELATIONSHIPS : "from_member"
    MEMBERS ||--o{ RELATIONSHIPS : "to_member"
    FAMILIES ||--o{ RELATIONSHIPS : "scoped_in"
    RELATIONSHIPS ||--o{ RELATIONSHIP_EVIDENCE : "supported_by"
    RELATIONSHIPS ||--o{ RELATIONSHIP_HISTORY : "audited_by"

    FAMILIES ||--o{ INVITATIONS : "issues"
    MEMBERS ||--o{ INVITATIONS : "for_claiming"

    FAMILIES ||--o{ FAMILY_STORIES : "preserves"
    FAMILIES ||--o{ FAMILY_EVENTS : "hosts"
    FAMILY_EVENTS ||--o{ EVENT_RSVPS : "tracks"
    FAMILIES ||--o{ MEDIA : "archives"
    MEDIA ||--o{ MEDIA_TAGS : "tagged_in"

    FAMILIES ||--o{ VERIFICATION_REQUESTS : "reviews"
    FAMILIES ||--o{ REPORTS : "receives"
    FAMILIES ||--o{ AI_SUGGESTIONS : "receives"
    FAMILIES ||--o{ DATA_JOBS : "runs"

    USERS {
        uuid id PK
        string email UK
        string phone UK
        string password_hash
        string preferred_locale
        bool is_active
        bool is_verified
        timestamptz created_at
    }

    FAMILIES {
        uuid id PK
        string name
        string slug UK
        string visibility
        uuid owner_user_id FK
        uuid successor_user_id FK
        bigint tree_version
        bool is_deleted
    }

    FAMILY_BRANCHES {
        uuid id PK
        uuid family_id FK
        uuid parent_branch_id FK
        string name
        string color_token
    }

    MEMBERS {
        uuid id PK
        uuid claimed_by_user_id FK
        uuid native_place_id FK
        uuid merged_into_member_id FK
        string display_name
        string given_name
        string family_name
        string initials
        string gender
        bool is_living
        bool is_minor
        int birth_year
        int birth_month
        int birth_day
        string birth_date_precision
        int death_year
        string death_date_precision
        string default_visibility
        jsonb cultural_metadata
        bool is_anonymized
        bool is_deleted
    }

    MEMBER_NAMES {
        uuid id PK
        uuid member_id FK
        string script_code
        string lang_code
        string name_type
        string full_name
        string search_normalized
        bool is_primary
    }

    PLACES {
        uuid id PK
        uuid parent_place_id FK
        string name
        string local_name
        string place_type
        string country_code
        decimal latitude
        decimal longitude
    }

    FAMILY_MEMBERSHIPS {
        uuid id PK
        uuid family_id FK
        uuid branch_id FK
        uuid member_id FK
        uuid user_id FK
        uuid role_id FK
        string status
        string visibility_in_family
        timestamptz joined_at
    }

    ROLES {
        uuid id PK
        string code UK
        string name
        string scope_level
    }

    PERMISSIONS {
        uuid id PK
        string code UK
        string description
    }

    ROLE_PERMISSIONS {
        uuid role_id PK
        uuid permission_id PK
    }

    FAMILY_CONNECTIONS {
        uuid id PK
        uuid source_family_id FK
        uuid target_family_id FK
        uuid bridge_member_id FK
        string connection_type
        string status
        uuid requested_by_user_id FK
        uuid approved_by_user_id FK
    }

    RELATIONSHIPS {
        uuid id PK
        uuid family_id FK
        uuid from_member_id FK
        uuid to_member_id FK
        string relation_type
        bool is_biological
        string status
        int start_year
        int end_year
        string verification_status
        bool is_deleted
    }

    RELATIONSHIP_EVIDENCE {
        uuid id PK
        uuid relationship_id FK
        uuid media_id FK
        string source_type
        string citation_text
        uuid submitted_by_user_id FK
    }

    RELATIONSHIP_HISTORY {
        uuid id PK
        uuid relationship_id FK
        string action
        jsonb before_state
        jsonb after_state
        uuid changed_by_user_id FK
        timestamptz created_at
    }

    INVITATIONS {
        uuid id PK
        uuid family_id FK
        uuid branch_id FK
        uuid target_member_id FK
        uuid role_id FK
        string token_hash UK
        string invitee_email
        string status
        timestamptz expires_at
    }

    FAMILY_STORIES {
        uuid id PK
        uuid family_id FK
        uuid author_user_id FK
        string title
        text body_markdown
        string lang_code
        string visibility
        string status
    }

    FAMILY_EVENTS {
        uuid id PK
        uuid family_id FK
        string title
        string event_type
        timestamptz starts_at
        string venue
        string visibility
    }

    EVENT_RSVPS {
        uuid id PK
        uuid event_id FK
        uuid user_id FK
        string response
    }

    MEDIA {
        uuid id PK
        uuid family_id FK
        uuid uploaded_by_user_id FK
        string object_key UK
        string thumbnail_key
        string media_type
        string mime_type
        bigint file_size_bytes
        string status
        string visibility
        bool exif_stripped
    }

    MEDIA_TAGS {
        uuid id PK
        uuid media_id FK
        uuid member_id FK
        uuid story_id FK
        uuid event_id FK
    }

    CONSENT_RECORDS {
        uuid id PK
        uuid user_id FK
        uuid member_id FK
        string purpose_code
        bool granted
        string policy_version
        timestamptz recorded_at
    }

    GUARDIANSHIPS {
        uuid id PK
        uuid ward_member_id FK
        uuid guardian_user_id FK
        string relation_label
        bool is_verified
    }

    VERIFICATION_REQUESTS {
        uuid id PK
        uuid family_id FK
        uuid target_member_id FK
        uuid relationship_id FK
        uuid requester_user_id FK
        string request_type
        string status
        uuid reviewed_by_user_id FK
    }

    REPORTS {
        uuid id PK
        uuid family_id FK
        uuid reporter_user_id FK
        string target_type
        uuid target_id
        string reason_code
        string status
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid family_id FK
        string notification_type
        jsonb payload
        timestamptz read_at
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_user_id FK
        uuid family_id FK
        string action
        string target_type
        uuid target_id
        jsonb metadata
        inet ip_address
        timestamptz created_at
    }

    AI_SUGGESTIONS {
        uuid id PK
        uuid family_id FK
        string suggestion_type
        uuid source_member_id FK
        uuid candidate_member_id FK
        decimal confidence_score
        jsonb explanation
        string status
        uuid reviewed_by_user_id FK
    }

    DATA_JOBS {
        uuid id PK
        uuid family_id FK
        uuid requested_by_user_id FK
        string job_type
        string format
        string status
        string output_object_key
    }

    USER_SESSIONS {
        uuid id PK
        uuid user_id FK
        string refresh_token_hash UK
        string device_label
        timestamptz expires_at
        timestamptz revoked_at
    }
```

---

## 3. Complete Entity Inventory

All **19 prompt-requested entities** are included, plus **9 essential supporting entities** required for production quality:

| Group | Entities |
| --- | --- |
| **Requested (19)** | `users`, `families`, `family_memberships`, `family_branches`, `members`, `relationships`, `relationship_evidence`, `relationship_history`, `invitations`, `family_stories`, `family_events`, `media`, `notifications`, `roles`, `permissions`, `consent_records`, `verification_requests`, `reports`, `audit_logs` |
| **Added (9)** | `role_permissions` (RBAC join), `member_names` (multi-script/alias/maiden names), `places` (ancestral villages/districts), `family_connections` (cross-family bridge links), `guardianships` (minor protection), `media_tags` (flexible tagging), `event_rsvps` (attendance), `ai_suggestions` (human-approved AI staging table), `data_jobs` (async GEDCOM/JSON/PDF import-export), `user_sessions` (refresh token rotation & device logout) |

*(Note: `role_permissions` + the 9 above = 10 physical helper tables; 29 total tables.)*

---

## 4. Relationship Semantics & Critical Constraints

### Canonical Edge Direction (Avoids Duplicate Opposite Rows!)
- **Parent → Child:** `relation_type = 'PARENT_OF'` (`from_member_id` is parent, `to_member_id` is child). We store `is_biological` (`true`/`false`), `parent_kind` (`BIOLOGICAL`, `ADOPTIVE`, `STEP`, `FOSTER`, `GUARDIAN`).
- **Spouse / Partner:** `relation_type = 'PARTNER_OF'` with **canonical ordering constraint** `CHECK (from_member_id < to_member_id)` so A↔B is stored **only once**! Includes `status` (`MARRIED`, `DIVORCED`, `WIDOWED`, `SEPARATED`), `start_year`, `end_year`.
- **Siblings, Grandparents, Uncles/Aunts, Cousins:** **Derived dynamically** from `PARENT_OF` and `PARTNER_OF` edges! Never store redundant `BROTHER_OF` rows that can fall out of sync.

### Key PostgreSQL Constraints
- `CHECK (from_member_id <> to_member_id)` — nobody can be their own parent/partner.
- Unique partial index on `(family_id, from_member_id, to_member_id, relation_type)` `WHERE is_deleted = false`.
- Unique partial index on `(family_id, member_id)` on `family_memberships` `WHERE is_deleted = false`.
- Unique constraint on `invitations.token_hash` (store SHA-256 hash of invite tokens, **never plaintext tokens**!).
- Application + DB transaction **ancestor cycle check** before inserting any `PARENT_OF` edge (locks relevant rows via advisory lock per `family_id` or `SELECT ... FOR UPDATE`).
- `CHECK (birth_year IS NULL OR (birth_year >= 1000 AND birth_year <= 2100))` and `death_year >= birth_year` when both known.
- `is_minor` enforced strictly: if `birth_year` indicates age < 18, `default_visibility` cannot be set to `PUBLIC` by a DB check + policy guard.

---

## 5. Indexing Strategy (For Millions of Rows)

| Table | Index | Purpose |
| --- | --- | --- |
| `relationships` | `(from_member_id, relation_type) WHERE is_deleted = false` | Fast downward traversal (children) |
| `relationships` | `(to_member_id, relation_type) WHERE is_deleted = false` | Fast upward traversal (parents) |
| `relationships` | `(family_id, verification_status)` | Admin review queue |
| `family_memberships` | `(family_id, branch_id, status) WHERE is_deleted = false` | Family directory & branch listing |
| `family_memberships` | `(user_id) WHERE is_deleted = false` | "My Families" dashboard |
| `member_names` | `GIN (search_normalized gin_trgm_ops)` | Fast fuzzy & multi-script name search |
| `places` | `GIN (name gin_trgm_ops)` + `(parent_place_id)` | Ancestral village autocomplete & hierarchy |
| `audit_logs` | `(family_id, created_at DESC)` | Fast admin audit log pagination |
| `notifications` | `(user_id, created_at DESC) WHERE read_at IS NULL` | Instant unread badge & inbox |
| `invitations` | `(token_hash)` + `(family_id, status)` | Token lookup & pending queue |

---

## 6. Tree Traversal Pattern (Cycle-Safe Recursive CTE)

Every tree query fetches a **bounded neighborhood** (e.g., max 3 generations up, 3 down, hard cap 150 nodes) using PostgreSQL Recursive CTEs with a `visited` array to guard against corrupt cycles:

```sql
WITH RECURSIVE ancestors AS (
    SELECT r.to_member_id AS member_id, 0 AS depth, ARRAY[r.to_member_id] AS path
    FROM relationships r
    WHERE r.to_member_id = $root_member_id
      AND r.family_id = $family_id
      AND r.is_deleted = false
    UNION
    SELECT r.from_member_id AS member_id, a.depth + 1, a.path || r.from_member_id
    FROM ancestors a
    JOIN relationships r ON r.to_member_id = a.member_id
    WHERE r.relation_type = 'PARENT_OF'
      AND r.family_id = $family_id
      AND r.is_deleted = false
      AND a.depth < $max_up
      AND NOT (r.from_member_id = ANY(a.path))
)
SELECT DISTINCT member_id, MIN(depth) AS generation_up
FROM ancestors
GROUP BY member_id
LIMIT 150;
```

*(Note: Production selector also handles root members with zero edges using a `UNION` seed and includes partner/sibling expansion on the returned frontier.)*

---

## 7. Soft Delete, Merging & Right to Erasure

- **Soft Delete (`is_deleted`, `deleted_at`, `deleted_by`):** Standard deletes move records to a 30-day recoverable trash.
- **Profile Merging:** When a human approves merging duplicate `Member B` into `Member A`:
  - Re-point `relationships`, `family_memberships`, `media_tags`, and `member_names` inside one `@transaction.atomic` block.
  - Set `B.merged_into_member_id = A.id` so old URLs/UUIDs redirect safely!
  - Store full snapshot in `audit_logs` for potential rollback.
- **Right to Erasure (DPDP Act 2023):** Deleting a `User` account revokes sessions, deletes auth PII, removes private notes/media uploaded exclusively under personal scope, and sets linked `Member` to `is_anonymized = true` (displaying `"Private Relative"` if structural links are needed by other living family members) — preserving tree integrity without retaining deleted personal data!
