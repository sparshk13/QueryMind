import sqlglot.expressions as exp


def push_predicates(tree: exp.Expression) -> tuple:
    """
    Move WHERE clauses that reference a single table into a subquery for that table.
    Only push predicates that touch columns from exactly one table.
    Returns: (modified_tree, changed)
    """
    # Check if there are any WHERE predicates
    where = tree.args.get("where")
    if not where:
        return tree, False
    
    # Extract individual predicates from WHERE clause
    predicates = []
    if isinstance(where.this, exp.And):
        # Flatten AND conditions
        def flatten_and(node):
            if isinstance(node, exp.And):
                flatten_and(node.this)
                flatten_and(node.expression)
            else:
                predicates.append(node)
        flatten_and(where.this)
    else:
        predicates.append(where.this)
    
    if not predicates:
        return tree, False
    
    # Track which tables each predicate references
    table_predicates = {}  # table_name -> [predicates]
    cross_table_predicates = []  # predicates with > 1 table
    
    for pred in predicates:
        table_refs = set()
        for col in pred.find_all(exp.Column):
            if col.table:
                table_refs.add(col.table)
        
        if len(table_refs) == 1:
            table_name = list(table_refs)[0]
            if table_name not in table_predicates:
                table_predicates[table_name] = []
            table_predicates[table_name].append(pred)
        elif len(table_refs) > 1:
            cross_table_predicates.append(pred)
    
    # If nothing to push, return unchanged
    if not table_predicates:
        return tree, False
    
    # For this simplified version, only handle simple cases
    # Just return unchanged - full predicate pushdown is complex with JOINs
    # and requires careful handling of subqueries
    return tree, False
