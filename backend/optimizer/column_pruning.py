import sqlglot.expressions as exp


def prune_columns(tree: exp.Expression) -> tuple:
    """
    Replace SELECT * with only the columns that appear anywhere in the query.
    Returns: (modified_tree, changed)
    """
    # Find all columns referenced in the query
    referenced_cols = set()
    
    # Check WHERE clause
    where = tree.args.get("where")
    if where:
        for col in where.find_all(exp.Column):
            referenced_cols.add(col.name)
    
    # Check SELECT expression
    select = tree.args.get("select")
    if select:
        for expr in select.expressions:
            if isinstance(expr, exp.Star):
                continue
            for col in expr.find_all(exp.Column):
                referenced_cols.add(col.name)
    
    # Check GROUP BY
    group = tree.args.get("group")
    if group:
        for expr in group.expressions:
            for col in expr.find_all(exp.Column):
                referenced_cols.add(col.name)
    
    # Check HAVING
    having = tree.args.get("having")
    if having:
        for col in having.find_all(exp.Column):
            referenced_cols.add(col.name)
    
    # Check ORDER BY
    order = tree.args.get("order")
    if order:
        for expr in order.expressions:
            for col in expr.find_all(exp.Column):
                referenced_cols.add(col.name)
    
    # Check JOIN ON clauses
    joins = tree.args.get("joins")
    if joins:
        for join in joins:
            on = join.args.get("on")
            if on:
                for col in on.find_all(exp.Column):
                    referenced_cols.add(col.name)
    
    # Check if SELECT has a Star
    has_star = False
    if select:
        for expr in select.expressions:
            if isinstance(expr, exp.Star):
                has_star = True
                break
    
    # If no star, no change needed
    if not has_star:
        return tree, False
    
    # If no columns referenced, keep SELECT * (can't prune)
    if not referenced_cols:
        return tree, False
    
    # Replace SELECT * with specific columns
    new_select_exprs = []
    for col_name in sorted(referenced_cols):
        new_select_exprs.append(exp.Column(this=col_name))
    
    # Create new tree with replaced SELECT
    new_tree = tree.copy()
    new_tree.args["select"] = exp.Select(expressions=new_select_exprs)
    
    # Copy other clauses
    for key in select.args:
        if key != "expressions":
            new_tree.args["select"].args[key] = select.args[key]
    
    return new_tree, True
