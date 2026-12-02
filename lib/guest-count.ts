import { sql, type SQLWrapper } from "drizzle-orm";

export function guestCountForItem(itemType: SQLWrapper, names: SQLWrapper) {
  return sql<number>`case
    when ${itemType} = 'table'
      then greatest(coalesce(cardinality(${names}), 0), 1)
    else 1
  end`;
}
