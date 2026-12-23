import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Check, X, Plus, ExternalLink, Search } from 'lucide-react';
import api, { formatUZS, resolveFileUrl } from '../../api/axios';
import Badge from '../../components/Badge';
import FileUploader from '../../components/FileUploader';

export default function Payments() {
  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ paid: 0, pending: 0, unpaid: 0, overdue: 0, collectedAmount: 0 });
  const [students, setStudents] = useState([]);
  const [filters, setFilters] = useState({ search: '', month: defaultMonth, status: '' });
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [receiptFile, setReceiptFile] = useState(null);
  const [form, setForm] = useState({
    studentId: '',
    month: defaultMonth,
    amount: 1000000,
    status: 'paid',
    method: 'Click',
    notes: '',
  });

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      const res = await api.get('/payments', { params: { ...params, limit: 100 } });
      setPayments(res.data.data || []);
      setSummary(res.data.summary || { paid: 0, pending: 0, unpaid: 0, overdue: 0, collectedAmount: 0 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    api.get('/students?limit=200').then((res) => {
      const list = res.data.data || [];
      setStudents(list);
      if (list.length > 0) setForm((f) => ({ ...f, studentId: String(list[0].id), amount: list[0].monthlyFee }));
    });
  }, []);

  const handleStatus = async (id, status) => {
    await api.patch(`/payments/${id}/status`, { status });
    fetchPayments();
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    if (receiptFile) data.append('receipt', receiptFile);

    await api.post('/payments', data, { headers: { 'Content-Type': 'multipart/form-data' } });
    setShowModal(false);
    setReceiptFile(null);
    fetchPayments();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-m3-text flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-m3-primary" />
            Monthly Payments Tracker
          </h1>
          <p className="text-sm text-m3-textSecondary">Verify uploaded Multer receipts and manage student tuition</p>
        </div>
        <button onClick={() => setShowModal(true)} className="m3-btn-primary">
          <Plus className="w-4 h-4" /> Record Payment
        </button>
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="Paid" value={summary.paid} tone="text-m3-success" />
        <SummaryCard label="Pending" value={summary.pending} tone="text-m3-warning" />
        <SummaryCard label="Unpaid" value={summary.unpaid} tone="text-m3-textSecondary" />
        <SummaryCard label="Overdue" value={summary.overdue} tone="text-m3-danger" />
        <SummaryCard label="Collected" value={formatUZS(summary.collectedAmount)} tone="text-m3-primary" compact />
      </div>

      {/* Filters */}
      <div className="m3-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-m3-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            className="m3-input pl-10"
            placeholder="Search student, passport, method..."
            value={filters.search}
            onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
          />
        </div>
        <input
          type="month"
          className="m3-input !w-auto"
          value={filters.month}
          onChange={(e) => setFilters((p) => ({ ...p, month: e.target.value }))}
        />
        <select
          className="m3-input !w-auto"
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
        >
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="unpaid">Unpaid</option>
          <option value="overdue">Overdue</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="m3-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-m3-surfaceVariant text-xs uppercase text-m3-textSecondary border-b border-m3-borderLight">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Student</th>
                <th className="px-4 py-3 text-left font-medium">Month</th>
                <th className="px-4 py-3 text-left font-medium">Amount</th>
                <th className="px-4 py-3 text-left font-medium">Method / Receipt</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-m3-borderLight">
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-m3-textSecondary">Loading payments...</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-m3-textMuted">No payment records found.</td></tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-m3-surfaceVariant/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-m3-text">{p.studentName}</p>
                      <p className="text-xs text-m3-textMuted">{p.groupName} • {p.passportId}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-m3-text">{p.month}</td>
                    <td className="px-4 py-3 font-semibold text-m3-text">{formatUZS(p.amount)}</td>
                    <td className="px-4 py-3 text-xs">
                      <span className="text-m3-textSecondary">{p.method}</span>
                      {p.receiptUrl && (
                        <a
                          href={resolveFileUrl(p.receiptUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="ml-2 inline-flex items-center gap-1 text-m3-primary font-medium hover:underline"
                        >
                          View Receipt <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3"><Badge status={p.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      {p.status !== 'paid' && (
                        <button
                          onClick={() => handleStatus(p.id, 'paid')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-m3-successContainer text-m3-success text-xs font-medium hover:bg-m3-success hover:text-white transition"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                      )}
                      {p.status !== 'overdue' && (
                        <button
                          onClick={() => handleStatus(p.id, 'overdue')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-m3-dangerContainer text-m3-danger text-xs font-medium hover:bg-m3-danger hover:text-white transition"
                        >
                          <X className="w-3.5 h-3.5" /> Overdue
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-[#111827] border border-m3-border rounded-3xl max-w-md w-full p-6 shadow-m3-3 space-y-4 max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-m3-text">Record Manual Payment</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="m3-label">Student</label>
                <select
                  className="m3-input"
                  value={form.studentId}
                  onChange={(e) => {
                    const st = students.find((s) => String(s.id) === e.target.value);
                    setForm({ ...form, studentId: e.target.value, amount: st?.monthlyFee || form.amount });
                  }}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.fullName} ({s.passportId})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="m3-label">Month</label>
                  <input type="month" required className="m3-input" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
                </div>
                <div>
                  <label className="m3-label">Amount (UZS)</label>
                  <input type="number" required className="m3-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="m3-label">Method</label>
                  <select className="m3-input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                    <option value="Click">Click</option>
                    <option value="Payme">Payme</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>
                <div>
                  <label className="m3-label">Status</label>
                  <select className="m3-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </div>
              </div>
              <FileUploader
                label="Payment Receipt (Optional)"
                helperText="JPG, PNG, or PDF (max 5MB)"
                selectedFile={receiptFile}
                onFileSelect={setReceiptFile}
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="m3-btn-outlined">Cancel</button>
                <button type="submit" className="m3-btn-primary">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, tone, compact = false }) {
  return (
    <div className="m3-card p-4">
      <p className="text-[11px] font-medium text-m3-textSecondary uppercase">{label}</p>
      <p className={`${compact ? 'text-base' : 'text-xl'} font-bold mt-1 ${tone}`}>{value}</p>
    </div>
  );
}

