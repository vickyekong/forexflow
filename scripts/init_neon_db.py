#!/usr/bin/env python3
"""Apply ForexFlow schema to Neon Postgres."""

from __future__ import annotations

import asyncio
import os
import sys
from pathlib import Path

import asyncpg

ROOT = Path(__file__).resolve().parents[1]
SCHEMA = ROOT / "database" / "schema.sql"


def load_env_file(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        value = value.strip().strip('"').strip("'")
        os.environ.setdefault(key.strip(), value)


def database_url() -> str:
    for key in (
        "DATABASE_URL_UNPOOLED",
        "POSTGRES_URL_NON_POOLING",
        "DATABASE_URL",
        "POSTGRES_URL",
    ):
        raw = os.getenv(key)
        if raw:
            return (
                raw.replace("postgresql+asyncpg://", "postgresql://")
                .replace("postgres://", "postgresql://")
            )
    print("ERROR: Set DATABASE_URL (from Neon / vercel env pull).", file=sys.stderr)
    sys.exit(1)


async def main() -> None:
    env_file = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / ".env.vercel"
    load_env_file(env_file)

    if not SCHEMA.exists():
        print(f"ERROR: Missing schema file: {SCHEMA}", file=sys.stderr)
        sys.exit(1)

    sql = SCHEMA.read_text()
    conn = await asyncpg.connect(database_url(), statement_cache_size=0)
    try:
        await conn.execute(sql)
        print(f"OK: Applied schema from {SCHEMA.name}")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())

