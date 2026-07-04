import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';

const statusColors = {
    draft: 'bg-slate-100 text-slate-600',
    confirmed: 'bg-blue-50 text-blue-700',
    paid: 'bg-emerald-50 text-emerald-700',
    cancelled: 'bg-red-50 text-red-600',
};

export default function Invoices() {
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [updatingId, setUpdatingId] = useState(null);

    const fetchInvoices = async () => {
        setLoading(true);
        try {
            const res = await api.get('/invoices');
            setInvoices(res.data.invoices);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load invoices');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchInvoices();
    }, []);

    const confirmInvoice = async (id) => {
        setUpdatingId(id);
        try {
            await api.patch(`/invoices/${id}/status`, { status: 'confirmed' });
            fetchInvoices();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to confirm invoice');
        } finally {
            setUpdatingId(null);
        }
    };

    const cancelInvoice = async (id) => {
        if (!confirm('Cancel this invoice?')) return;
        setUpdatingId(id);
        try {
            await api.patch(`/invoices/${id}/status`, { status: 'cancelled' });
            fetchInvoices();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to cancel invoice');
        } finally {
            setUpdatingId(null);
        }
    };

    const handlePrint = async (id) => {
        try {
            const res = await api.get(`/invoices/${id}/print`);
            const { invoice, lines } = res.data;

            const rows = lines
                .map(
                    (l) =>
                        `<tr><td>${l.product_name}</td><td>${l.quantity}</td><td>$${l.unit_price}</td><td>$${l.amount}</td></tr>`
                )
                .join('');

            const html = `
                <html>
                <head>
                    <title>${invoice.invoice_number}</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; color: #1e293b; }
                        h1 { font-size: 20px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; font-size: 14px; }
                        th { background: #f8fafc; }
                    </style>
                </head>
                <body>
                    <h1>Invoice ${invoice.invoice_number}</h1>
                    <p>Customer: ${invoice.customer_name} (${invoice.customer_email})</p>
                    <p>Status: ${invoice.status}</p>
                    <table>
                        <thead><tr><th>Product</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead>
                        <tbody>${rows}</tbody>
                    </table>
                    <h3>Total: $${invoice.total_amount}</h3>
                </body>
                </html>
            `;

            const printWindow = window.open('', '_blank');
            printWindow.document.write(html);
            printWindow.document.close();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to load invoice for printing');
        }
    };

    return (
        <div>
            <h1 className="text-xl font-semibold text-slate-800 mb-6">Invoices</h1>

            {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

            {loading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : (
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">Invoice #</th>
                                <th className="px-4 py-3 font-medium">Customer</th>
                                <th className="px-4 py-3 font-medium">Subscription</th>
                                <th className="px-4 py-3 font-medium">Total</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map((inv) => (
                                <tr key={inv.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 font-medium text-slate-800">{inv.invoice_number}</td>
                                    <td className="px-4 py-3 text-slate-600">{inv.customer_name}</td>
                                    <td className="px-4 py-3 text-slate-500">{inv.subscription_number || '-'}</td>
                                    <td className="px-4 py-3 text-slate-700">${inv.total_amount}</td>
                                    <td className="px-4 py-3">
                                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[inv.status]}`}>
                                            {inv.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-3">
                                        {inv.status === 'draft' && (
                                            <>
                                                <button
                                                    onClick={() => confirmInvoice(inv.id)}
                                                    disabled={updatingId === inv.id}
                                                    className="text-indigo-600 hover:underline"
                                                >
                                                    Confirm
                                                </button>
                                                <button
                                                    onClick={() => cancelInvoice(inv.id)}
                                                    disabled={updatingId === inv.id}
                                                    className="text-red-600 hover:underline"
                                                >
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                        {inv.status === 'confirmed' && (
                                            <Link to={`/payments?invoice=${inv.id}`} className="text-indigo-600 hover:underline">
                                                Record Payment
                                            </Link>
                                        )}
                                        <button
                                            onClick={() => handlePrint(inv.id)}
                                            className="text-slate-500 hover:underline"
                                        >
                                            Print
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {invoices.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                                        No invoices yet. Generate one from a confirmed subscription.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}