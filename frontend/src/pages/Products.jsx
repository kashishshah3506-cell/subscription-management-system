import { useEffect, useState } from 'react';
import api from '../api/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = { product_name: '', product_type: '', sales_price: '', cost_price: '' };

export default function Products() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchProducts = async () => {
        setLoading(true);
        try {
            const res = await api.get('/products');
            setProducts(res.data.products);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load products');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
    }, []);

    const openCreateModal = () => {
        setForm(emptyForm);
        setEditingId(null);
        setModalOpen(true);
    };

    const openEditModal = (product) => {
        setForm({
            product_name: product.product_name,
            product_type: product.product_type || '',
            sales_price: product.sales_price,
            cost_price: product.cost_price,
        });
        setEditingId(product.id);
        setModalOpen(true);
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                product_name: form.product_name,
                product_type: form.product_type,
                sales_price: parseFloat(form.sales_price),
                cost_price: parseFloat(form.cost_price),
            };
            if (editingId) {
                await api.put(`/products/${editingId}`, payload);
            } else {
                await api.post('/products', payload);
            }
            setModalOpen(false);
            fetchProducts();
        } catch (err) {
            alert(err.response?.data?.error || 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this product?')) return;
        try {
            await api.delete(`/products/${id}`);
            fetchProducts();
        } catch (err) {
            alert(err.response?.data?.error || 'Delete failed');
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Products</h1>
                {isAdmin && (
                    <button
                        onClick={openCreateModal}
                        className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                    >
                        + New Product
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
                                <th className="px-4 py-3 font-medium">Sales Price</th>
                                <th className="px-4 py-3 font-medium">Cost Price</th>
                                {isAdmin && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {products.map((p) => (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800">{p.product_name}</td>
                                    <td className="px-4 py-3 text-slate-500">{p.product_type || '-'}</td>
                                    <td className="px-4 py-3 text-slate-700">${p.sales_price}</td>
                                    <td className="px-4 py-3 text-slate-700">${p.cost_price}</td>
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
                            {products.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-6 text-center text-slate-400">
                                        No products yet.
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
                title={editingId ? 'Edit Product' : 'New Product'}
            >
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Product Name</label>
                        <input
                            name="product_name"
                            value={form.product_name}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Product Type</label>
                        <input
                            name="product_type"
                            value={form.product_type}
                            onChange={handleChange}
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Sales Price</label>
                            <input
                                type="number"
                                step="0.01"
                                name="sales_price"
                                value={form.sales_price}
                                onChange={handleChange}
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Cost Price</label>
                            <input
                                type="number"
                                step="0.01"
                                name="cost_price"
                                value={form.cost_price}
                                onChange={handleChange}
                                required
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            />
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