import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/api';

const FLOW = ['draft', 'quotation', 'confirmed', 'active', 'closed'];

export default function SubscriptionDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [subscription, setSubscription] = useState(null);
    const [lines, setLines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/subscriptions/${id}`);
            setSubscription(res.data.subscription);
            setLines(res.data.lines);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load subscription');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [id]);

    const advanceStatus = async (nextStatus) => {
        setUpdating(true);
        try {
            await api.patch(`/subscriptions/${id}/status`, { status: nextStatus });
            fetchData();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to update status');
        } finally {
            setUpdating(false);
        }
    };

    const generateInvoice = async () => {
        try {
            const res = await api.post('/invoices/generate', { subscription_id: id });
            alert(`Invoice ${res.data.invoice.invoice_number} generated`);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to generate invoice');
        }
    };

    if (loading) return <p className="text-sm text-slate-500">Loading...</p>;
    if (error) return <p className="text-sm text-red-600">{error}</p>;
    if (!subscription) return null;

    const currentIndex = FLOW.indexOf(subscription.status);
    const nextStatus = FLOW[currentIndex + 1];

    const total = lines.reduce((sum, l) => sum + parseFloat(l.amount), 0);

    return (
        <div>
            <Link to="/subscriptions" className="text-sm text-indigo-600 hover:underline">
                &larr; Back to Subscriptions
            </Link>

            <div className="bg-white rounded-lg shadow-sm p-6 mt-4">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <h1 className="text-xl font-semibold text-slate-800">
                            {subscription.subscription_number}
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            Start: {new Date(subscription.start_date).toLocaleDateString()}
                            {subscription.expiration_date &&
                                ` • Expires: ${new Date(subscription.expiration_date).toLocaleDateString()}`}
                        </p>
                    </div>
                    <span className="text-xs px-3 py-1.5 rounded-full font-medium bg-indigo-50 text-indigo-700 capitalize">
                        {subscription.status}
                    </span>
                </div>

                {/* Status flow visual */}
                <div className="flex items-center gap-2 mb-6">
                    {FLOW.map((step, i) => (
                        <div key={step} className="flex items-center gap-2">
                            <span
                                className={`text-xs px-2 py-1 rounded-full capitalize ${
                                    i <= currentIndex ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
                                }`}
                            >
                                {step}
                            </span>
                            {i < FLOW.length - 1 && <span className="text-slate-300">&rarr;</span>}
                        </div>
                    ))}
                </div>

                {nextStatus && (
                    <button
                        onClick={() => advanceStatus(nextStatus)}
                        disabled={updating}
                        className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700 disabled:opacity-50 mb-6"
                    >
                        {updating ? 'Updating...' : `Move to "${nextStatus}"`}
                    </button>
                )}

                {['confirmed', 'active'].includes(subscription.status) && (
                    <button
                        onClick={generateInvoice}
                        className="ml-3 bg-white border border-indigo-600 text-indigo-600 text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-50 mb-6"
                    >
                        Generate Invoice
                    </button>
                )}

                <h2 className="text-sm font-semibold text-slate-700 mb-2 mt-4">Order Lines</h2>
                <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500 text-left">
                        <tr>
                            <th className="px-3 py-2 font-medium">Product</th>
                            <th className="px-3 py-2 font-medium">Qty</th>
                            <th className="px-3 py-2 font-medium">Unit Price</th>
                            <th className="px-3 py-2 font-medium">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lines.map((l) => (
                            <tr key={l.id} className="border-t border-slate-100">
                                <td className="px-3 py-2">{l.product_name}</td>
                                <td className="px-3 py-2">{l.quantity}</td>
                                <td className="px-3 py-2">${l.unit_price}</td>
                                <td className="px-3 py-2">${l.amount}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="border-t border-slate-200 font-medium">
                            <td colSpan={3} className="px-3 py-2 text-right">Total</td>
                            <td className="px-3 py-2">${total.toFixed(2)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}