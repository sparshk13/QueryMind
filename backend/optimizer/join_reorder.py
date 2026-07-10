import sqlglot.expressions as exp


def reorder_joins(tree: exp.Expression, table_stats: dict) -> tuple:
    """
    Reorder JOINs smallest-table-first using row count stats.
    Skip pass entirely if stats are empty.
    Returns: (modified_tree, changed)
    """
    # If no stats provided, skip this optimization
    if not table_stats:
        return tree, False
    
    # Get JOINs
    joins = tree.args.get("joins")
    if not joins or len(joins) < 2:
        return tree, False
    
    # Build list of (join_obj, table_name, row_count)
    join_info = []
    for join in joins:
        join_table = join.this
        if isinstance(join_table, exp.Table):
            table_name = join_table.alias or join_table.name
            row_count = table_stats.get(table_name, float("inf"))
            join_info.append((join, table_name, row_count))
        else:
            # Skip joins with complex table expressions
            join_info.append((join, None, float("inf")))
    
    # If no tables in stats, skip
    if all(count == float("inf") for _, _, count in join_info):
        return tree, False
    
    # Store original table order
    original_order = [name for _, name, _ in join_info]
    
    # Sort by row count ascending
    join_info.sort(key=lambda x: x[2])
    
    # Check if already sorted (no change)
    new_order = [name for _, name, _ in join_info]
    
    if original_order == new_order:
        return tree, False
    
    # Create new tree with reordered joins
    new_tree = tree.copy()
    new_joins = [j[0] for j in join_info]
    new_tree.args["joins"] = new_joins
    
    return new_tree, True
