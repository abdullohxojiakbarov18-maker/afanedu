function paginateAndSort(items, query = {}, defaultSortBy = 'id') {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(250, Math.max(1, parseInt(query.limit, 10) || 20));
  const sortBy = query.sortBy || defaultSortBy;
  const order = String(query.order || 'asc').toLowerCase() === 'desc' ? -1 : 1;

  const sorted = [...items].sort((a, b) => {
    const valA = getNestedValue(a, sortBy);
    const valB = getNestedValue(b, sortBy);

    if (valA === null || valA === undefined) return 1;
    if (valB === null || valB === undefined) return -1;

    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * order;
    }

    return String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' }) * order;
  });

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const data = sorted.slice(start, start + limit);

  return {
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
}

function getNestedValue(obj, pathStr) {
  return pathStr.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : null), obj);
}

function matchesSearch(item, search, fields) {
  if (!search) return true;
  const q = String(search).trim().toLowerCase();
  if (!q) return true;
  return fields.some((field) => {
    const value = getNestedValue(item, field);
    return value !== null && value !== undefined && String(value).toLowerCase().includes(q);
  });
}

module.exports = { paginateAndSort, matchesSearch };

