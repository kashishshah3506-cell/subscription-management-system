import { useEffect, useState } from 'react';
import api from '../api/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
    plan_name: '',
    price: '',
    billing_period: 'monthly',
    minimum_quantity: 1,
    start_date: '',
    end_date: '',
    auto_close: false,
    closable: true,
    pausable: true,
    renewable: true,
};

export default function Plans() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [plans, setPlans] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchPlans = async () => {
        setLoading(true);
        try {
            const res = await api.get('/plans');
            setPlans(res.data.plans);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load plans');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPlans();
    }, []);

    const openCreateModal = () => {
        setForm(emptyForm);
        setEditingId(null);
        setModalOpen(true);
    };

    const openEditModal = (plan) => {
        setForm({
            plan_name: plan.plan_name,
            price: plan.price,
            billing_period: plan.billing_period,
            minimum_quantity: plan.minimum_quantity,
            start_date: plan.start_date ? plan.start_date.split('T')[0] : '',
            end_date: plan.end_date ? plan.end_date.split('T')[0] : '',
            auto_close: plan.auto_close,
            closable: plan.closable,
            pausable: plan.pausable,
            renewable: plan.renewable,
        });
        setEditingId(plan.id);
        setModalOpen(true);
    };

    const handleChange = (e) => {
        const { name, type, checked, value } = e.target;
        setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...form,
                price: parseFloat(form.price),
                minimum_quantity: parseInt(form.minimum_quantity) || 1,
                start_date: form.start_date || undefined,
                end_date: form.end_date || undefined,
            };
            if (editingId) {
                await api.put(`/plans/${editingId}`, payload);
            } else {
                await api.post('/plans', payload);
            }
            setModalOpen(false);
            fetchPlans();
        } catch (err) {
            alert(err.response?.data?.error || 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this plan?')) return;
        try {
            await api.delete(`/plans/${id}`);
            fetchPlans();
        } catch (err) {
            alert(err.response?.data?.error || 'Delete failed');
        }
    };

    const badge = (label, active) => (
        <span
            className={`inline-block text-xs px-2 py-0.5 rounded-full mr-1 ${
                active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
            }`}
        >
            {label}
        </span>
    );

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Recurring Plans</h1>
                {isAdmin && (
                    <button
                        onClick={openCreateModal}
                        className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                    >
                        + New Plan
                    </button>
                )}
            </div>

            {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

            {loading ? (
                <p className="text-sm text-slate-500">Loading...</p>
            ) : (
                <div className="bg-white rounded-lg shadow-sm overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-slate-50 text-slate-500 text-left">
                            <tr>
                                <th className="px-4 py-3 font-medium">Plan Name</th>
                                <th className="px-4 py-3 font-medium">Price</th>
                                <th className="px-4 py-3 font-medium">Billing Period</th>
                                <th className="px-4 py-3 font-medium">Options</th>
                                {isAdmin && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {plans.map((p) => (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800">{p.plan_name}</td>
                                    <td className="px-4 py-3 text-slate-700">${p.price}</td>
                                    <td className="px-4 py-3 text-slate-500 capitalize">{p.billing_period}</td>
                                    <td className="px-4 py-3">
                                        {badge('Auto-close', p.auto_close)}
                                        {badge('Closable', p.closable)}
                                        {badge('Pausable', p.pausable)}
                                        {badge('Renewable', p.renewable)}
                                    </td>
                                    {isAdmin && (
                                        <td className="px-4 py-3 text-right space-x-3">
                                            <button
                                                onClick={() => openEditModal(p)}
                                                className="text-indigo-600 hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(p.id)}
                                                className="text-red-600 hover:underline"
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {plans.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                        No plans yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? 'Edit Plan' : 'New Plan'}
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Plan Name</label>
                        <input
                            name="plan_name"
                            value={form.plan_name}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Price</label>
                            <input
                                type="number"
                                step="0.01"
                                name="price"
                                value={form.price}
                                onChange={handleChange}
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Billing Period</label>
                            <select
                                name="billing_period"
                                value={form.billing_period}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            >
                                <option value="daily">Daily</option>
                                <option value="weekly">Weekly</option>
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Min Quantity</label>
                            <input
                                type="number"
                                name="minimum_quantity"
                                value={form.minimum_quantity}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                            <input
                                type="date"
                                name="start_date"
                                value={form.start_date}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">End Date</label>
                            <input
                                type="date"
                                name="end_date"
                                value={form.end_date}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-y-2">
                        {['auto_close', 'closable', 'pausable', 'renewable'].map((key) => (
                            <label key={key} className="flex items-center gap-2 text-sm text-slate-600 capitalize">
                                <input
                                    type="checkbox"
                                    name={key}
                                    checked={form[key]}
                                    onChange={handleChange}
                                    className="rounded border-slate-300"
                                />
                                {key.replace('_', ' ')}
                            </label>
                        ))}
                    </div>
                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {saving ? 'Saving...' : 'Save'}
                    </button>
                </form>
            </Modal>
        </div>
    );
}