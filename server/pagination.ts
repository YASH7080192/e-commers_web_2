function boundedInteger(value: unknown, fallback: number, max: number): number {
  if (typeof value !== 'string' && typeof value !== 'number') return fallback;
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) return fallback;
  return Math.min(max, Math.max(1, Math.floor(number)));
}

export function pagination(query: { page?: unknown; pageSize?: unknown; limit?: unknown }, defaultSize: number) {
  return {
    page: boundedInteger(query.page, 1, 100000),
    pageSize: boundedInteger(query.pageSize ?? query.limit, defaultSize, 100),
  };
}
