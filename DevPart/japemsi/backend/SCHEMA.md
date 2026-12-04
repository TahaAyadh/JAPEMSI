# SQL backup findings

Reference inspected as text only from Serv_Save/SQL/japemsi_backup.sql. The backup was produced by PostgreSQL 18.6. These findings describe the snapshot, not a live catalog inspection.

## Tables

All columns below are NOT NULL except those explicitly marked nullable. All timestamp columns are timestamp with time zone.

| Table | Columns |
|---|---|
| users | id_user bigint GENERATED ALWAYS AS IDENTITY; cin varchar(20); nom varchar(100); prenom varchar(100); email varchar(255); num_tel varchar(20) nullable; date_creation timestamp default CURRENT_TIMESTAMP |
| demande | id_demande bigint GENERATED ALWAYS AS IDENTITY; id_user bigint; status varchar(20) default PENDING; date_demande timestamp default CURRENT_TIMESTAMP; date_decision timestamp nullable |
| membres | id_user bigint; date_adhesion timestamp; actif boolean default true |
| roles | id_role bigint GENERATED ALWAYS AS IDENTITY; nom_role varchar(50) |
| membre_roles | id_user bigint; id_role bigint; date_attribution timestamp default CURRENT_TIMESTAMP |
| comptes_staff | id_user bigint; password_hash text; actif boolean default true; date_creation timestamp default CURRENT_TIMESTAMP; derniere_connexion timestamp nullable |

Primary keys are users(id_user), demande(id_demande), membres(id_user), roles(id_role), comptes_staff(id_user), and membre_roles(id_user,id_role). Unique constraints cover users(cin), users(email), and roles(nom_role).

Foreign keys are demande.id_user → users, membres.id_user → users, membre_roles.id_user → membres, membre_roles.id_role → roles, and comptes_staff.id_user → membres. No cascading actions are specified.

chk_demande_status permits PENDING only with a null date_decision, and ACCEPTED/REJECTED only with a non-null date_decision on or after date_demande. No other CHECK constraints appear.

The three identity sequences start at 1, increment by 1 and cache 1. The dump sets users and demande sequences to 1 with is_called=false and roles to 5 with is_called=true. Primary and unique constraints imply their indexes. The only additional explicit index is uq_demande_pending on demande(id_user) WHERE status='PENDING'. It is an ordinary non-unique btree index despite its name.

## Trigger functions

| Trigger | Exact scope and effect |
|---|---|
| trg_ajt_demande / ajt_demande | AFTER INSERT on users inserts demande(id_user), using request defaults |
| trg_date_decision / set_date_decision | BEFORE UPDATE OF status on demande, only when old/new differ. Allows PENDING → ACCEPTED or REJECTED and sets CURRENT_TIMESTAMP. Raises on other changed-status transitions |
| trg_ajt_membre / ajt_membre | AFTER UPDATE OF status on demande when PENDING → ACCEPTED, inserts membres(id_user,date_adhesion) from the decision |
| trg_verif_demande / verif_demande | BEFORE INSERT on demande requires status PENDING |
| trg_verif_membre / verif_membre | BEFORE INSERT OR UPDATE OF id_user on membres requires an accepted request |
| trg_verif_staff / verif_staff | BEFORE INSERT OR UPDATE OF id_user on comptes_staff requires an active member and at least one assigned role |

The functions use unqualified relation names and default invoker security. Functions and tables are owned by postgres. No function-specific search_path or SECURITY DEFINER clauses appear.

The staff trigger does not continuously recheck eligibility when member activation or role assignments change. Same-status updates bypass the decision trigger's WHEN condition. A later phase must query current membership, role and account state for authorization. Multiple pending applications per user are possible in this snapshot. A second acceptance for an existing member can collide with the membres primary key. Direct updates to a decision timestamp are constrained by the CHECK, without the changed-status trigger executing.

Registration must rely on the user-insert trigger for initial demande creation. Acceptance must rely on the decision/member triggers. Registration now inserts users and verifies the trigger-created demande inside one transaction. Acceptance remains outside this phase.

## Roles, privileges and data

The roles table contains PRESIDENT, VICE-PRESIDENT, SECRETAIRE, TRESORIER and RESEAUX. Other table data sections are empty. These are application role rows, separate from PostgreSQL login roles.

japemsi_app receives USAGE on public and ALL table privileges on all six tables. The dump contains no CREATE ROLE statements, role attributes, database CONNECT grant, sequence grants, or altered default privileges. Current effective permissions and inherited privileges require separate verification. Explicit nextval access has separate sequence privileges. Identity-generated values are handled by PostgreSQL internally and must be assessed with the actual identity insertion path. No privilege changes were applied.

## Differences from the earlier audit

The previously unverified SQL types are now known from the backup. User IDs are generated numeric identities. The public form submits CIN and omits id_user. PostgreSQL bigint values should retain precision across future API boundaries, for example as decimal strings. Telephone length is 20 and nullable, matching the registration validation. CIN is mandatory and collected by the public form. All dates here are timezone-aware timestamps. There is no clubs or memberships table.

Read-only checks during registration integration confirmed live TCP connectivity, PostgreSQL authentication, SELECT 1, the users/demande column definitions, the enabled user-insert trigger, and SELECT/INSERT table privileges. Direct sequence USAGE was false for both identity sequences. Identity generation uses PostgreSQL's internal sequence path, so this result alone does not establish a registration blocker. No privilege changes were made. Trigger execution through an actual insert and a committed live registration remain unverified. Staff password hash format and unrelated role permissions remain outside this phase.
