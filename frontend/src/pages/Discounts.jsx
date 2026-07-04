import { useEffect, useState } from 'react';
import api from '../api/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = {
    discount_name: '',
    discount_type: 'percentage',
    minimum_purchase: '',
    minimum_quantity: '',
    start_date: '',
    end_date: '',
    limit_usage: '',
    product_ids: [],
};

export default function Discounts() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [discounts, setDiscounts] = useState([]);
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [discRes, prodRes] = await Promise.all([api.get('/discounts'), api.get('/products')]);
            setDiscounts(discRes.data.discounts);
            setProducts(prodRes.data.products);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const openCreateModal = () => {
        setForm(emptyForm);
        setModalOpen(true);
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const toggleProduct = (id) => {
        setForm((f) => ({
            ...f,
            product_ids: f.product_ids.includes(id)
                ? f.product_ids.filter((p) => p !== id)
                : [...f.product_ids, id],
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                ...form,
                minimum_purchase: form.minimum_purchase ? parseFloat(form.minimum_purchase) : undefined,
                minimum_quantity: form.minimum_quantity ? parseInt(form.minimum_quantity) : undefined,
                limit_usage: form.limit_usage ? parseInt(form.limit_usage) : undefined,
                start_date: form.start_date || undefined,
                end_date: form.end_date || undefined,
            };
            await api.post('/discounts', payload);
            setModalOpen(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.error || 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this discount?')) return;
        try {
            await api.delete(`/discounts/${id}`);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.error || 'Delete failed');
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Discounts</h1>
                {isAdmin && (
                    <button
                        onClick={openCreateModal}
                        className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                    >
                        + New Discount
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
                                <th className="px-4 py-3 font-medium">Name</th>
                                <th className="px-4 py-3 font-medium">Type</th>
                                <th className="px-4 py-3 font-medium">Min Purchase</th>
                                <th className="px-4 py-3 font-medium">Valid</th>
                                {isAdmin && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {discounts.map((d) => (
                                <tr key={d.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800">{d.discount_name}</td>
                                    <td className="px-4 py-3 text-slate-600 capitalize">{d.discount_type}</td>
                                    <td className="px-4 py-3 text-slate-500">${d.minimum_purchase}</td>
                                    <td className="px-4 py-3 text-slate-500">
                                        {d.start_date ? new Date(d.start_date).toLocaleDateString() : '-'}
                                        {' → '}
                                        {d.end_date ? new Date(d.end_date).toLocaleDateString() : '-'}
                                    </td>
                                    {isAdmin && (
                                        <td className="px-4 py-3 text-right">
                                            <button onClick={() => handleDelete(d.id)} className="text-red-600 hover:underline">
                                                Delete
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {discounts.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                        No discounts yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="New Discount">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Discount Name</label>
                        <input
                            name="discount_name"
                            value={form.discount_name}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Type</label>
                            <select
                                name="discount_type"
                                value={form.discount_type}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            >
                                <option value="percentage">Percentage</option>
                                <option value="fixed">Fixed</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Min Purchase</label>
                            <input
                                type="number"
                                step="0.01"
                                name="minimum_purchase"
                                value={form.minimum_purchase}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                            <input
                                type="date"
                                name="start_date"
                                value={form.start_date}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">End Date</label>
                            <input
                                type="date"
                                name="end_date"
                                value={form.end_date}
                                onChange={handleChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Usage Limit</label>
                        <input
                            type="number"
                            name="limit_usage"
                            value={form.limit_usage}
                            onChange={handleChange}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Applies to Products</label>
                        <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-md p-2 space-y-1">
                            {products.map((p) => (
                                <label key={p.id} className="flex items-center gap-2 text-sm text-slate-600">
                                    <input
                                        type="checkbox"
                                        checked={form.product_ids.includes(p.id)}
                                        onChange={() => toggleProduct(p.id)}
                                        className="rounded border-slate-300"
                                    />
                                    {p.product_name}
                                </label>
                            ))}
                        </div>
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