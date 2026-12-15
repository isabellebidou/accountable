import io

from alembic.migration import MigrationContext
from alembic.operations import Operations
from alembic.util import load_python_file
from sqlalchemy.dialects import postgresql
from sqlalchemy.schema import CreateTable

from backend import db


def migration_sql() -> str:
    """The SQL both migrations would send to Postgres, written out without a server."""
    out = io.StringIO()
    context = MigrationContext.configure(
        dialect_name="postgresql", opts={"as_sql": True, "output_buffer": out}
    )
    with Operations.context(context):
        for path in sorted((db.MIGRATIONS / "versions").glob("0*.py")):
            module = load_python_file(str(path.parent), path.name)
            module.upgrade()
    return out.getvalue()


def test_tables_compile_for_postgres():
    for table in db.metadata.sorted_tables:
        CreateTable(table).compile(dialect=postgresql.dialect())


def test_migrations_compile_for_postgres():
    sql = migration_sql()
    assert "CREATE TABLE deals" in sql
    assert "created_by VARCHAR DEFAULT 'Sample data' NOT NULL" in sql
    assert "+" not in sql.split("ck_activity_one_parent")[1].split(")\n")[0]


def test_deal_value_is_big_enough_for_a_trillion():
    sql = str(CreateTable(db.deals).compile(dialect=postgresql.dialect()))
    assert "value BIGINT" in sql
    assert "value BIGINT" in migration_sql()


def test_connection_strings_use_the_psycopg_driver(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_DB")
    for given in ("postgres://u:p@h/db", "postgresql://u:p@h/db"):
        monkeypatch.setenv("DATABASE_URL", given)
        assert db.database_url() == "postgresql+psycopg://u:p@h/db"


def test_accountable_db_wins_over_database_url(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://u:p@h/db")
    assert db.database_url().startswith("sqlite:///")


def test_row_level_security_is_turned_on_for_every_table_on_postgres():
    sql = migration_sql()
    for table in [*(t.name for t in db.metadata.sorted_tables), "alembic_version"]:
        assert f'ALTER TABLE "{table}" ENABLE ROW LEVEL SECURITY' in sql
