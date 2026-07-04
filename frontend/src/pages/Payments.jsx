import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/api';
import Modal from '../components/Modal';

export default function Payments() {
    const [searchParams] = useSearchParams();
    const preselectedInvoice = searchParams.get('invoice') || '';

    const [payments, setPayments] = useState([]);
    const [confirmedInvoices, setConfirmedInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalOpen, setModalOpen] = useState(!!preselectedInvoice);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        invoice_id: preselectedInvoice,
        payment_method: 'Credit Card',
        amount: '',
        payment_date: new Date().toISOString().split('T')[0],
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [paymentsRes, invoicesRes] = await Promise.all([
                api.get('/payments'),
                api.get('/invoices'),
            ]);
            setPayments(paymentsRes.data.payments);
            setConfirmedInvoices(invoicesRes.data.invoices.filter((i) => i.status === 'confirmed'));
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await api.post('/payments', {
                ...form,
                amount: parseFloat(form.amount),
            });
            setModalOpen(false);
            alert(
                res.data.invoice.status === 'paid'
                    ? 'Payment recorded — invoice is now fully paid!'
                    : 'Payment recorded — invoice still has an outstanding balance.'
            );
            fetchData();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to record payment');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Payments</h1>
                <button
                    onClick={() => setModalOpen(true)}
                    className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                    + Record Payment
                </button>
            </div>

            {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

            {loading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : (
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">Invoice #</th>
                                <th className="px-4 py-3 font-medium">Method</th>
                                <th className="px-4 py-3 font-medium">Amount</th>
                                <th className="px-4 py-3 font-medium">Date</th>
                                <th className="px-4 py-3 font-medium">Invoice Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((p) => (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 font-medium text-slate-800">{p.invoice_number}</td>
                                    <td className="px-4 py-3 text-slate-600">{p.payment_method}</td>
                                    <td className="px-4 py-3 text-slate-700">${p.amount}</td>
                                    <td className="px-4 py-3 text-slate-500">
                                        {new Date(p.payment_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 font-medium">
                                            {p.invoice_status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {payments.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                        No payments recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record Payment">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Invoice</label>
                        <select
                            name="invoice_id"
                            value={form.invoice_id}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        >
                            <option value="">Select confirmed invoice</option>
                            {confirmedInvoices.map((inv) => (
                                <option key={inv.id} value={inv.id}>
                                    {inv.invoice_number} — ${inv.total_amount} ({inv.customer_name})
                                </option>
                            ))}
                        </select>
                        {confirmedInvoices.length === 0 && (
                            <p className="text-xs text-slate-400 mt-1">
                                No confirmed invoices available. Confirm one first from the Invoices page.
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Payment Method</label>
                        <select
                            name="payment_method"
                            value={form.payment_method}
                            onChange={handleChange}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        >
                            <option>Credit Card</option>
                            <option>Bank Transfer</option>
                            <option>Cash</option>
                            <option>UPI</option>
                            <option>Cheque</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Amount</label>
                            <input
                                type="number"
                                step="0.01"
                                name="amount"
                                value={form.amount}
                                onChange={handleChange}
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Payment Date</label>
                            <input
                                type="date"
                                name="payment_date"
                                value={form.payment_date}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {saving ? 'Recording...' : 'Record Payment'}
                    </button>
                </form>
            </Modal>
        </div>
    );
}