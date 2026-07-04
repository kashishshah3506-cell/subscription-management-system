import { useEffect, useState } from 'react';
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    Legend,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    ResponsiveContainer,
} from 'recharts';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

const STATUS_COLORS = {
    draft: '#94a3b8',
    quotation: '#f59e0b',
    confirmed: '#3b82f6',
    active: '#10b981',
    closed: '#64748b',
};

export default function Dashboard() {
    const { user } = useAuth();
    const [summary, setSummary] = useState(null);
    const [subStatus, setSubStatus] = useState([]);
    const [revenue, setRevenue] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [summaryRes, statusRes, revenueRes] = await Promise.all([
                    api.get('/reports/summary'),
                    api.get('/reports/subscriptions'),
                    api.get('/reports/revenue'),
                ]);
                setSummary(summaryRes.data);
                setSubStatus(
                    statusRes.data.subscriptions_by_status.map((s) => ({
                        name: s.status,
                        value: parseInt(s.count),
                    }))
                );
                setRevenue(
                    revenueRes.data.revenue_by_month.map((r) => ({
                        month: new Date(r.month).toLocaleDateString(undefined, {
                            month: 'short',
                            year: '2-digit',
                        }),
                        total: parseFloat(r.total),
                    }))
                );
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    if (loading) return <p className="text-sm text-slate-500">Loading dashboard...</p>;

    return (
        <div>
            <h1 className="text-xl font-semibold text-slate-800 mb-1">Dashboard</h1>
            <p className="text-sm text-slate-500 mb-6">Welcome back, {user?.name}.</p>

            {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

            {summary && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <SummaryCard label="Active Subscriptions" value={summary.active_subscriptions} />
                    <SummaryCard
                        label="Revenue Collected"
                        value={`$${summary.total_revenue_collected.toFixed(2)}`}
                    />
                    <SummaryCard
                        label="Payments"
                        value={`${summary.total_payments.count} ($${summary.total_payments.amount.toFixed(2)})`}
                    />
                    <SummaryCard
                        label="Overdue Invoices"
                        value={summary.overdue_invoices.count}
                        alert={summary.overdue_invoices.count > 0}
                    />
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow-sm p-5">
                    <h2 className="text-sm font-semibold text-slate-700 mb-4">Subscriptions by Status</h2>
                    {subStatus.length === 0 ? (
                        <p className="text-sm text-slate-400">No subscriptions yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                                <Pie
                                    data={subStatus}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={90}
                                    label={(entry) => `${entry.name} (${entry.value})`}
                                >
                                    {subStatus.map((entry) => (
                                        <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#8884d8'} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </div>

                <div className="bg-white rounded-lg shadow-sm p-5">
                    <h2 className="text-sm font-semibold text-slate-700 mb-4">Revenue by Month</h2>
                    {revenue.length === 0 ? (
                        <p className="text-sm text-slate-400">No payments recorded yet.</p>
                    ) : (
                        <ResponsiveContainer width="100%" height={260}>
                            <BarChart data={revenue}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                                <Bar dataKey="total" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </div>
            </div>
        </div>
    );
}

function SummaryCard({ label, value, alert }) {
    return (
        <div className={`bg-white rounded-lg shadow-sm p-5 ${alert ? 'border border-red-200' : ''}`}>
            <p className="text-xs text-slate-500 mb-1">{label}</p>
            <p className={`text-2xl font-semibold ${alert ? 'text-red-600' : 'text-slate-800'}`}>{value}</p>
        </div>
    );
}