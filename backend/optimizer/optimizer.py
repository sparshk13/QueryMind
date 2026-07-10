import sqlglot
import sqlglot.expressions as exp
from dataclasses import dataclass


@dataclass
class OptimizationResult:
    original_sql: str
    optimized_sql: str
    passes_applied: list
    changed: bool


class QueryOptimizer:
    def __init__(self, table_stats: dict = None):
        self.table_stats = table_stats or {}

    def optimize(self, sql: str) -> OptimizationResult:
        original = sql
        passes_applied = []

        try:
            tree = sqlglot.parse_one(sql, dialect="sqlite")
        except Exception:
            return OptimizationResult(sql, sql, [], False)

        tree, p1 = self._predicate_pushdown(tree)
        if p1:
            passes_applied.append({
                "name": "Predicate Pushdown",
                "description": "Moved WHERE filters before JOIN to reduce rows processed"
            })

        tree, p2 = self._column_pruning(tree)
        if p2:
            passes_applied.append({
                "name": "Column Pruning",
                "description": "Replaced SELECT * with only the columns referenced in the query"
            })

        tree, p3 = self._join_reorder(tree)
        if p3:
            passes_applied.append({
                "name": "Join Reordering",
                "description": "Reordered JOINs smallest-table-first to reduce nested loop cost"
            })

        optimized = tree.sql(dialect="sqlite")
        return OptimizationResult(
            original_sql=original,
            optimized_sql=optimized,
            passes_applied=passes_applied,
            changed=original.strip() != optimized.strip()
        )

    def _predicate_pushdown(self, tree):
        from .predicate_pushdown import push_predicates
        return push_predicates(tree)

    def _column_pruning(self, tree):
        from .column_pruning import prune_columns
        return prune_columns(tree)

    def _join_reorder(self, tree):
        from .join_reorder import reorder_joins
        return reorder_joins(tree, self.table_stats)
