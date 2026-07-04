import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/api';
import Modal from '../components/Modal';

const emptyLine = { product_id: '', quantity: 1, unit_price: '' };

const statusColors = {
    draft: 'bg-slate-100 text-slate-600',
    quotation: 'bg-amber-50 text-amber-700',
    confirmed: 'bg-blue-50 text-blue-700',
    active: 'bg-emerald-50 text-emerald-700',
    closed: 'bg-slate-200 text-slate-500',
};

export default function Subscriptions() {
    const [subscriptions, setSubscriptions] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        customer_id: '',
        plan_id: '',
        start_date: '',
        expiration_date: '',
        payment_terms: '',
        lines: [{ ...emptyLine }],
    });

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [subsRes, usersRes, plansRes, productsRes] = await Promise.all([
                api.get('/subscriptions'),
                api.get('/users'),
                api.get('/plans'),
                api.get('/products'),
            ]);
            setSubscriptions(subsRes.data.subscriptions);
            setCustomers(usersRes.data.users);
            setPlans(plansRes.data.plans);
            setProducts(productsRes.data.products);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAll();
    }, []);

    const openCreateModal = () => {
        setForm({
            customer_id: '',
            plan_id: '',
            start_date: '',
            expiration_date: '',
            payment_terms: '',
            lines: [{ ...emptyLine }],
        });
        setModalOpen(true);
    };

    const handleFormChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleLineChange = (index, field, value) => {
        const updatedLines = [...form.lines];
        updatedLines[index][field] = value;

        // Auto-fill unit price from product's sales price
        if (field === 'product_id') {
            const product = products.find((p) => p.id === value);
            if (product) updatedLines[index].unit_price = product.sales_price;
        }

        setForm({ ...form, lines: updatedLines });
    };

    const addLine = () => setForm({ ...form, lines: [...form.lines, { ...emptyLine }] });

    const removeLine = (index) => {
        const updatedLines = form.lines.filter((_, i) => i !== index);
        setForm({ ...form, lines: updatedLines.length ? updatedLines : [{ ...emptyLine }] });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...form,
                expiration_date: form.expiration_date || undefined,
                payment_terms: form.payment_terms || undefined,
                lines: form.lines.map((l) => ({
                    product_id: l.product_id,
                    quantity: parseInt(l.quantity),
                    unit_price: parseFloat(l.unit_price),
                })),
            };
            await api.post('/subscriptions', payload);
            setModalOpen(false);
            fetchAll();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to create subscription');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Subscriptions</h1>
                <button
                    onClick={openCreateModal}
                    className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                    + New Subscription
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
                                <th className="px-4 py-3 font-medium">Number</th>
                                <th className="px-4 py-3 font-medium">Customer</th>
                                <th className="px-4 py-3 font-medium">Plan</th>
                                <th className="px-4 py-3 font-medium">Start Date</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 font-medium text-right">Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {subscriptions.map((s) => (
                                <tr key={s.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800 font-medium">{s.subscription_number}</td>
                                    <td className="px-4 py-3 text-slate-600">{s.customer_name}</td>
                                    <td className="px-4 py-3 text-slate-600">{s.plan_name}</td>
                                    <td className="px-4 py-3 text-slate-500">
                                        {new Date(s.start_date).toLocaleDateString()}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColors[s.status]}`}>
                                            {s.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <Link to={`/subscriptions/${s.id}`} className="text-indigo-600 hover:underline">
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                            {subscriptions.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                                        No subscriptions yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Subscription">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Customer</label>
                        <select
                            name="customer_id"
                            value={form.customer_id}
                            onChange={handleFormChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        >
                            <option value="">Select customer</option>
                            {customers.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name} ({c.email})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Plan</label>
                        <select
                            name="plan_id"
                            value={form.plan_id}
                            onChange={handleFormChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        >
                            <option value="">Select plan</option>
                            {plans.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.plan_name} (${p.price}/{p.billing_period})
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                            <input
                                type="date"
                                name="start_date"
                                value={form.start_date}
                                onChange={handleFormChange}
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Expiration Date</label>
                            <input
                                type="date"
                                name="expiration_date"
                                value={form.expiration_date}
                                onChange={handleFormChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Payment Terms</label>
                        <input
                            name="payment_terms"
                            value={form.payment_terms}
                            onChange={handleFormChange}
                            placeholder="e.g. Net 30"
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-slate-600">Order Lines</label>
                            <button
                                type="button"
                                onClick={addLine}
                                className="text-xs text-indigo-600 hover:underline"
                            >
                                + Add line
                            </button>
                        </div>
                        <div className="space-y-2">
                            {form.lines.map((line, i) => (
                                <div key={i} className="flex gap-2 items-start">
                                    <select
                                        value={line.product_id}
                                        onChange={(e) => handleLineChange(i, 'product_id', e.target.value)}
                                        required
                                        className="flex-1 border border-slate-300 rounded-md px-2 py-2 text-xs"
                                    >
                                        <option value="">Product</option>
                                        {products.map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.product_name}
                                            </option>
                                        ))}
                                    </select>
                                    <input
                                        type="number"
                                        min="1"
                                        value={line.quantity}
                                        onChange={(e) => handleLineChange(i, 'quantity', e.target.value)}
                                        placeholder="Qty"
                                        className="w-16 border border-slate-300 rounded-md px-2 py-2 text-xs"
                                    />
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={line.unit_price}
                                        onChange={(e) => handleLineChange(i, 'unit_price', e.target.value)}
                                        placeholder="Price"
                                        className="w-20 border border-slate-300 rounded-md px-2 py-2 text-xs"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeLine(i)}
                                        className="text-red-500 text-xs px-2 py-2"
                                    >
                                        &times;
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {saving ? 'Creating...' : 'Create Subscription'}
                    </button>
                </form>
            </Modal>
        </div>
    );
}