import { useEffect, useState } from 'react';
import api from '../api/api';

export default function Reports() {
    const [summary, setSummary] = useState(null);
    const [subStatus, setSubStatus] = useState([]);
    const [overdue, setOverdue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [summaryRes, statusRes, overdueRes] = await Promise.all([
                    api.get('/reports/summary'),
                    api.get('/reports/subscriptions'),
                    api.get('/reports/overdue-invoices'),
                ]);
                setSummary(summaryRes.data);
                setSubStatus(statusRes.data.subscriptions_by_status);
                setOverdue(overdueRes.data.overdue_invoices);
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load reports');
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    if (loading) return <p className="text-sm text-slate-500">Loading...</p>;
    if (error) return <p className="text-sm text-red-600">{error}</p>;

    const cards = [
        { label: 'Active Subscriptions', value: summary.active_subscriptions },
        { label: 'Total Revenue Collected', value: `$${summary.total_revenue_collected.toFixed(2)}` },
        { label: 'Total Payments', value: `${summary.total_payments.count} ($${summary.total_payments.amount.toFixed(2)})` },
        {
            label: 'Overdue Invoices',
            value: `${summary.overdue_invoices.count} ($${summary.overdue_invoices.outstanding_amount.toFixed(2)})`,
            alert: summary.overdue_invoices.count > 0,
        },
    ];

    return (
        <div>
            <h1 className="text-xl font-semibold text-slate-800 mb-6">Reports</h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                {cards.map((c) => (
                    <div
                        key={c.label}
                        className={`bg-white rounded-lg shadow-sm p-5 ${c.alert ? 'border border-red-200' : ''}`}
                    >
                        <p className="text-xs text-slate-500 mb-1">{c.label}</p>
                        <p className={`text-2xl font-semibold ${c.alert ? 'text-red-600' : 'text-slate-800'}`}>
                            {c.value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow-sm p-5">
                    <h2 className="text-sm font-semibold text-slate-700 mb-4">Subscriptions by Status</h2>
                    <div className="space-y-2">
                        {subStatus.map((s) => (
                            <div key={s.status} className="flex justify-between items-center text-sm">
                                <span className="capitalize text-slate-600">{s.status}</span>
                                <span className="font-medium text-slate-800">{s.count}</span>
                            </div>
                        ))}
                        {subStatus.length === 0 && <p className="text-sm text-slate-400">No data yet.</p>}
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow-sm p-5">
                    <h2 className="text-sm font-semibold text-slate-700 mb-4">Overdue Invoices</h2>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {overdue.map((inv) => (
                            <div key={inv.id} className="flex justify-between items-center text-sm border-b border-slate-100 pb-2">
                                <div>
                                    <p className="text-slate-800">{inv.invoice_number}</p>
                                    <p className="text-xs text-slate-400">{inv.customer_name}</p>
                                </div>
                                <span className="font-medium text-red-600">${inv.total_amount}</span>
                            </div>
                        ))}
                        {overdue.length === 0 && <p className="text-sm text-slate-400">No overdue invoices. 🎉</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}