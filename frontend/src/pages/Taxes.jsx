import { useEffect, useState } from 'react';
import api from '../api/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

const emptyForm = { tax_name: '', percentage: '', tax_type: '' };

export default function Taxes() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [taxes, setTaxes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const fetchTaxes = async () => {
        setLoading(true);
        try {
            const res = await api.get('/taxes');
            setTaxes(res.data.taxes);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load taxes');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTaxes();
    }, []);

    const openCreateModal = () => {
        setForm(emptyForm);
        setEditingId(null);
        setModalOpen(true);
    };

    const openEditModal = (tax) => {
        setForm({ tax_name: tax.tax_name, percentage: tax.percentage, tax_type: tax.tax_type || '' });
        setEditingId(tax.id);
        setModalOpen(true);
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...form, percentage: parseFloat(form.percentage) };
            if (editingId) {
                await api.put(`/taxes/${editingId}`, payload);
            } else {
                await api.post('/taxes', payload);
            }
            setModalOpen(false);
            fetchTaxes();
        } catch (err) {
            alert(err.response?.data?.error || 'Save failed');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this tax?')) return;
        try {
            await api.delete(`/taxes/${id}`);
            fetchTaxes();
        } catch (err) {
            alert(err.response?.data?.error || 'Delete failed');
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Taxes</h1>
                {isAdmin && (
                    <button
                        onClick={openCreateModal}
                        className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                    >
                        + New Tax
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
                                <th className="px-4 py-3 font-medium">Percentage</th>
                                <th className="px-4 py-3 font-medium">Type</th>
                                {isAdmin && <th className="px-4 py-3 font-medium text-right">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {taxes.map((t) => (
                                <tr key={t.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800">{t.tax_name}</td>
                                    <td className="px-4 py-3 text-slate-700">{t.percentage}%</td>
                                    <td className="px-4 py-3 text-slate-500">{t.tax_type || '-'}</td>
                                    {isAdmin && (
                                        <td className="px-4 py-3 text-right space-x-3">
                                            <button onClick={() => openEditModal(t)} className="text-indigo-600 hover:underline">
                                                Edit
                                            </button>
                                            <button onClick={() => handleDelete(t.id)} className="text-red-600 hover:underline">
                                                Delete
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                            {taxes.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                                        No taxes yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Tax' : 'New Tax'}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Tax Name</label>
                        <input
                            name="tax_name"
                            value={form.tax_name}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Percentage</label>
                        <input
                            type="number"
                            step="0.01"
                            name="percentage"
                            value={form.percentage}
                            onChange={handleChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Type</label>
                        <input
                            name="tax_type"
                            value={form.tax_type}
                            onChange={handleChange}
                            placeholder="e.g. GST, VAT"
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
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