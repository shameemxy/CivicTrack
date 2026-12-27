import os
from contextlib import contextmanager

from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

_pool = None


def _get_pool():
    global _pool
    if _pool is None:
        _pool = ConnectionPool(
            os.environ["DATABASE_URL"],
            min_size=0,
            max_size=5,
            timeout=15,
            max_idle=60,
            # The database suspends when idle, so test a connection before reusing it.
            check=ConnectionPool.check_connection,
            # The pooled endpoint runs in transaction mode: no server-side prepared statements.
            kwargs={"row_factory": dict_row, "prepare_threshold": None},
            open=True,
        )
    return _pool


@contextmanager
def connection():
    """A pooled connection; commits on success and rolls back on error."""
    with _get_pool().connection() as conn:
        yield conn
