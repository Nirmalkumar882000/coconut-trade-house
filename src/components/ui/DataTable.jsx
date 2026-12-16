import React, { useState, useMemo } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Calendar,
  X,
} from 'lucide-react';

function extractRowDate(row, dateField) {
  const candidates = dateField
    ? [dateField]
    : [
        'date',
        'requestDate',
        'orderDate',
        'purchaseDate',
        'dispatchDate',
        'actualHarvestDate',
        'plannedDate',
        'joiningDate',
        'createdAt',
        'updatedAt',
      ];
  for (const key of candidates) {
    const val = row?.[key];
    if (val) {
      const str = String(val);
      // Normalize ISO timestamps to YYYY-MM-DD for date filtering
      if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    }
  }
  return '';
}

function extractSortTimestamp(row, dateField) {
  if (row?.createdAt) return String(row.createdAt);
  const d = extractRowDate(row, dateField);
  if (d) return d;
  return String(row?.id || '');
}

export default function DataTable({
  columns = [],
  data = [],
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  filters = [],
  dateField = null,
  showDateFilter = true,
  showSerialNo = true,
  pageSize = 10,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter, or add a new record.',
  emptyAction = null,
  actions = null,
}) {
  const [search, setSearch] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('desc'); // Default: newest first (DESC)
  const [page, setPage] = useState(1);

  const filteredData = useMemo(() => {
    let rows = [...data];

    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((row) => {
        if (searchKeys.length > 0) {
          return searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q));
        }
        return Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q));
      });
    }

    filters.forEach((f) => {
      const val = filterValues[f.key];
      if (val && val !== 'ALL') {
        rows = rows.filter((r) => (f.match ? f.match(r, val) : String(r[f.key]) === val));
      }
    });

    if (fromDate || toDate) {
      rows = rows.filter((r) => {
        const d = extractRowDate(r, dateField);
        if (!d) return false;
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
      });
    }

    rows.sort((a, b) => {
      if (sortCol) {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      }

      // Default sort: newest data first (DESC) or oldest first (ASC)
      const ta = extractSortTimestamp(a, dateField);
      const tb = extractSortTimestamp(b, dateField);
      const cmp = ta.localeCompare(tb);
      if (cmp !== 0) return sortDir === 'asc' ? cmp : -cmp;

      const ida = String(a.id || '');
      const idb = String(b.id || '');
      return sortDir === 'asc' ? ida.localeCompare(idb) : idb.localeCompare(ida);
    });

    return rows;
  }, [data, search, searchKeys, filters, filterValues, fromDate, toDate, dateField, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredData.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedData = filteredData.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (key) => {
    if (sortCol === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(key);
      setSortDir('asc');
    }
    setPage(1);
  };

  const toggleGlobalOrder = () => {
    setSortCol(null);
    setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    setPage(1);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
            />
          </div>

          {filters.map((f) => (
            <select
              key={f.key}
              value={filterValues[f.key] || 'ALL'}
              onChange={(e) => {
                setFilterValues((prev) => ({ ...prev, [f.key]: e.target.value }));
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition"
            >
              <option value="ALL">All {f.label}</option>
              {f.options.map((opt) => (
                <option key={opt.value ?? opt} value={opt.value ?? opt}>
                  {opt.label ?? opt}
                </option>
              ))}
            </select>
          ))}

          {/* Date Range Filter */}
          {showDateFilter && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
              <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                title="From Date"
                className="bg-transparent text-xs font-mono text-slate-700 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400">–</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                title="To Date"
                className="bg-transparent text-xs font-mono text-slate-700 focus:outline-none"
              />
              {(fromDate || toDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setPage(1);
                  }}
                  title="Clear Date Filter"
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {/* Global Newest / Oldest (DESC / ASC) Sort Toggle */}
          <button
            type="button"
            onClick={toggleGlobalOrder}
            title="Toggle Newest First (DESC) / Oldest First (ASC)"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition"
          >
            {sortDir === 'desc' ? (
              <>
                <ArrowDown className="h-3.5 w-3.5 text-emerald-700" />
                <span>{sortCol ? 'DESC' : 'Newest First'}</span>
              </>
            ) : (
              <>
                <ArrowUp className="h-3.5 w-3.5 text-emerald-700" />
                <span>{sortCol ? 'ASC' : 'Oldest First'}</span>
              </>
            )}
          </button>
        </div>

        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {pagedData.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <Inbox className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">{emptyTitle}</p>
            <p className="mt-1 max-w-sm text-xs text-slate-500">{emptyDescription}</p>
            {emptyAction && <div className="mt-4">{emptyAction}</div>}
          </div>
        ) : (
          <table className="w-full text-left">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                {showSerialNo && <th className="px-4 py-3 whitespace-nowrap w-14">S.No</th>}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => col.sortable !== false && handleSort(col.key)}
                    className={`px-4 py-3 whitespace-nowrap ${
                      col.sortable !== false ? 'cursor-pointer select-none hover:text-slate-800' : ''
                    } ${col.align === 'right' ? 'text-right' : ''}`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {col.label}
                      {col.sortable !== false &&
                        (sortCol === col.key ? (
                          sortDir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-emerald-700" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-emerald-700" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-40" />
                        ))}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {pagedData.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-slate-50/70 transition">
                  {showSerialNo && (
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {(safePage - 1) * pageSize + idx + 1}
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-slate-800 ${col.align === 'right' ? 'text-right' : ''}`}
                    >
                      {col.render ? col.render(row) : row[col.key] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-500 sm:flex-row">
          <span className="font-mono">
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredData.length)} of{' '}
            {filteredData.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-0.5" /> Prev
            </button>
            <span className="px-2 font-mono font-semibold text-slate-800">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
