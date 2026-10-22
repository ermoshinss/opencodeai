# opencodeai

Платформа с подключаемыми бизнес-модулями. Модульный монолит в одном репозитории,
каждый бизнес-модуль живёт в своей папке и имеет свою схему PostgreSQL.

Репозиторий: `git@github.com:ermoshinss/opencodeai.git` (приватный, доступ по deploy key).

## Структура

```text
opencodeai/
├── apps/
│   ├── api/                    # backend (FastAPI + SQLAlchemy + Alembic)
│   │   ├── app/
│   │   │   ├── core/           # инфраструктура: config, db, logging, errors, security
│   │   │   └── modules/        # бизнес-модули: identity, tenancy, authorization, registry, audit
│   │   └── migrations/         # миграции Alembic (единый каталог, новая ревизия = новый файл)
│   └── web/                    # frontend (React + Vite + TypeScript)
├── packages/
│   └── contracts/              # общие DTO/типы API между клиентом и сервером
├── infra/                      # Docker, окружения, развёртывание
├── docs/
│   ├── architecture/           # схемы: модули, схемы БД, ключевые решения
│   └── agent-logs/             # журнал решений по датам
├── .github/workflows/          # CI: lint, typecheck, test, build
├── .env.example                # шаблон окружения (секреты сюда не попадают)
└── pyproject.toml              # tooling: ruff, mypy, pytest
```

## Правила архитектуры

- **`core`** — только инфраструктура и общие примитивы: настройки, подключение к БД,
  ошибки, логирование, авторизация. Бизнес-логика в `core` не попадает.
- **`modules/<name>`** — один бизнес-модуль: домен, API, таблицы. Модули общаются
  через сервисы и контракты, а не через прямое обращение к чужим моделям.
- **База данных** — одна БД, отдельная PostgreSQL-схема на модуль (`platform` для ядра).
- **Дом → Модуль → Подмодуль**: дом — корневая единица изоляции; модуль —
  система в доме (Климат, Освещение, Безопасность, Энергия); подмодуль —
  конкретное устройство/зона. Дерево узлов — `tenancy.resources`.
- **Права** — `просмотр`/`редактирование` на каждый узел; роль = шаблон прав,
  назначение = (пользователь, роль, узел), наследование вниз по дереву.
  Роли и владельцы живут в БД (`authz`), хардкодов нет.
- **Миграции** не переписываются: каждое изменение — новая ревизия Alembic.
- Секреты — только в файле окружения с правами `600`; в репозиторий попадает
  только `.env.example`.

## Разработка

```bash
# backend (venv на хосте: /home/ermoshinss/.venvs/opencodeai)
VENV=/home/ermoshinss/.venvs/opencodeai
$VENV/bin/pip install -r apps/api/requirements.txt   # или: pip install ".[dev]"

# миграции
ENV_FILE=~/.config/opencodeai/.env $VENV/bin/alembic -c apps/api/alembic.ini upgrade head

# api (из корня репозитория)
PYTHONPATH=apps/api ENV_FILE=~/.config/opencodeai/.env \
  $VENV/bin/uvicorn app.main:app --reload

# проверки
ruff check apps/api/app apps/api/tests
mypy apps/api/app
pytest

# frontend
npm --prefix apps/web install
npm --prefix apps/web run dev      # http://localhost:5173 (проксирует /api на :8000)
```

Секреты хранятся в `~/.config/opencodeai/.env` (права `600`); в репозитории
только `.env.example`. Архитектура — `docs/architecture/overview.md`,
журнал решений — `docs/agent-logs/`.

**Продукт**: платформа «Умный дом». Иерархия **Дом → Модуль → Подмодуль**;
доступ к каждому узлу — по роли (права `просмотр`/`редактирование`),
роли и владельцы хранятся в БД. Админ-владелец управляет всем, жилец через
веб/мобильное приложение получает статус дома по API.

## Проверка работы

API запускается на `0.0.0.0:8000`:

- Swagger со всеми эндпоинтами — `http://localhost:8000/docs`
- Health — `http://localhost:8000/api/v1/health`
- Каталог модулей — `http://localhost:8000/api/v1/modules`

Сквозной сценарий ниже — от этапа «семья/workspace» и будет заменён на
`/api/v1/homes` после включения аутентификации и RBAC (этап 3):

1. `POST /api/v1/users` — создать пользователя (`email`, `name`).
2. `POST /api/v1/workspaces` — создать workspace (`created_by` = id пользователя).
3. `POST /api/v1/workspaces/{id}/projects` — создать проект.
4. `POST /api/v1/admin/workspaces/{id}/modules` — включить модуль (`mail`).
5. `GET /api/v1/admin/grants` — увидеть выданный доступ.

Схема прав создана (`authz`), проверка ролей включается вместе с RBAC
(этап 3: /auth, /homes, дерево «Дом → Модуль → Подмодуль»).
