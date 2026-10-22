"""authz: permissions catalog for the smart-home model

Revision ID: 0013
Revises: 0012
Create Date: 2026-10-17

Справочник прав приводится к модели умного дома. Права узла — `view`/`edit`
(совпадают с `roles.can_view`/`roles.can_edit`). Устаревшие seed-права вехи 1
(`admin.*` из workspace-модели, `mail.*` — модуль исключён из каталога)
удаляются. `role_permissions` не заполняется: единственный источник истины —
`roles.can_view`/`roles.can_edit`.
"""

from __future__ import annotations

from alembic import op

revision = "0013"
down_revision = "0012"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("DELETE FROM authz.permissions WHERE module_code = 'mail' OR code LIKE 'admin.%'")
    op.execute(
        """INSERT INTO authz.permissions (code, description, module_code) VALUES
             ('resource.view', 'Просмотр узла (view)',       'authorization'),
             ('resource.edit', 'Редактирование узла (edit)', 'authorization')
           ON CONFLICT (code) DO NOTHING"""
    )


def downgrade() -> None:
    op.execute(
        "DELETE FROM authz.permissions WHERE code IN ('resource.view', 'resource.edit')"
    )
    op.execute(
        """INSERT INTO authz.permissions (code, description, module_code) VALUES
             ('admin.read',         'Видеть все модули, workspace и grants', 'authorization'),
             ('admin.grant',        'Выдавать доступ к модулям',             'authorization'),
             ('mail.template.read', 'Читать шаблоны писем',                  'mail'),
             ('mail.template.manage', 'Управлять шаблонами писем',           'mail'),
             ('mail.send',          'Отправлять письма',                     'mail'),
             ('mail.send.read',     'Читать историю отправок',               'mail')
           ON CONFLICT (code) DO NOTHING"""
    )
