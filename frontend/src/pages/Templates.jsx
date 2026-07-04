import { useEffect, useState } from 'react';
import api from '../api/api';
import Modal from '../components/Modal';

const emptyLine = { product_id: '', quantity: 1, unit_price: '' };

export default function Templates() {
    const [templates, setTemplates] = useState([]);
    const [plans, setPlans] = useState([]);
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [createModalOpen, setCreateModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        template_name: '',
        validity_days: 30,
        plan_id: '',
        lines: [{ ...emptyLine }],
    });

    const [useModalOpen, setUseModalOpen] = useState(false);
    const [useTemplateId, setUseTemplateId] = useState(null);
    const [useForm, setUseForm] = useState({ customer_id: '', start_date: '' });
    const [usingTemplate, setUsingTemplate] = useState(false);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [templatesRes, plansRes, productsRes, usersRes] = await Promise.all([
                api.get('/templates'),
                api.get('/plans'),
                api.get('/products'),
                api.get('/users'),
            ]);
            setTemplates(templatesRes.data.templates);
            setPlans(plansRes.data.plans);
            setProducts(productsRes.data.products);
            setCustomers(usersRes.data.users);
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
        setForm({ template_name: '', validity_days: 30, plan_id: '', lines: [{ ...emptyLine }] });
        setCreateModalOpen(true);
    };

    const handleFormChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const handleLineChange = (index, field, value) => {
        const updated = [...form.lines];
        updated[index][field] = value;
        if (field === 'product_id') {
            const product = products.find((p) => p.id === value);
            if (product) updated[index].unit_price = product.sales_price;
        }
        setForm({ ...form, lines: updated });
    };

    const addLine = () => setForm({ ...form, lines: [...form.lines, { ...emptyLine }] });
    const removeLine = (index) => {
        const updated = form.lines.filter((_, i) => i !== index);
        setForm({ ...form, lines: updated.length ? updated : [{ ...emptyLine }] });
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = {
                template_name: form.template_name,
                validity_days: parseInt(form.validity_days) || 30,
                plan_id: form.plan_id || undefined,
                lines: form.lines.map((l) => ({
                    product_id: l.product_id,
                    quantity: parseInt(l.quantity),
                    unit_price: parseFloat(l.unit_price),
                })),
            };
            await api.post('/templates', payload);
            setCreateModalOpen(false);
            fetchAll();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to create template');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this template?')) return;
        try {
            await api.delete(`/templates/${id}`);
            fetchAll();
        } catch (err) {
            alert(err.response?.data?.error || 'Delete failed');
        }
    };

    const openUseModal = (id) => {
        setUseTemplateId(id);
        setUseForm({ customer_id: '', start_date: '' });
        setUseModalOpen(true);
    };

    const handleUseSubmit = async (e) => {
        e.preventDefault();
        setUsingTemplate(true);
        try {
            const res = await api.post(`/templates/${useTemplateId}/use`, useForm);
            setUseModalOpen(false);
            alert(`Subscription ${res.data.subscription.subscription_number} created from template`);
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to create subscription from template');
        } finally {
            setUsingTemplate(false);
        }
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-semibold text-slate-800">Quotation Templates</h1>
                <button
                    onClick={openCreateModal}
                    className="bg-indigo-600 text-white text-sm font-medium px-4 py-2 rounded-md hover:bg-indigo-700"
                >
                    + New Template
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
                                <th className="px-4 py-3 font-medium">Template Name</th>
                                <th className="px-4 py-3 font-medium">Plan</th>
                                <th className="px-4 py-3 font-medium">Validity (days)</th>
                                <th className="px-4 py-3 font-medium text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {templates.map((t) => (
                                <tr key={t.id} className="border-t border-slate-100">
                                    <td className="px-4 py-3 text-slate-800">{t.template_name}</td>
                                    <td className="px-4 py-3 text-slate-500">{t.plan_name || '-'}</td>
                                    <td className="px-4 py-3 text-slate-600">{t.validity_days}</td>
                                    <td className="px-4 py-3 text-right space-x-3">
                                        <button onClick={() => openUseModal(t.id)} className="text-indigo-600 hover:underline">
                                            Use
                                        </button>
                                        <button onClick={() => handleDelete(t.id)} className="text-red-600 hover:underline">
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {templates.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                                        No templates yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Create Template Modal */}
            <Modal isOpen={createModalOpen} onClose={() => setCreateModalOpen(false)} title="New Template">
                <form onSubmit={handleCreateSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Template Name</label>
                        <input
                            name="template_name"
                            value={form.template_name}
                            onChange={handleFormChange}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Validity (days)</label>
                            <input
                                type="number"
                                name="validity_days"
                                value={form.validity_days}
                                onChange={handleFormChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-600 mb-1">Recurring Plan</label>
                            <select
                                name="plan_id"
                                value={form.plan_id}
                                onChange={handleFormChange}
                                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                            >
                                <option value="">None</option>
                                {plans.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.plan_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-slate-600">Product Lines</label>
                            <button type="button" onClick={addLine} className="text-xs text-indigo-600 hover:underline">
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
                                    <button type="button" onClick={() => removeLine(i)} className="text-red-500 text-xs px-2 py-2">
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
                        {saving ? 'Creating...' : 'Create Template'}
                    </button>
                </form>
            </Modal>

            {/* Use Template Modal */}
            <Modal isOpen={useModalOpen} onClose={() => setUseModalOpen(false)} title="Create Subscription from Template">
                <form onSubmit={handleUseSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-600 mb-1">Customer</label>
                        <select
                            value={useForm.customer_id}
                            onChange={(e) => setUseForm({ ...useForm, customer_id: e.target.value })}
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
                        <label className="block text-sm font-medium text-slate-600 mb-1">Start Date</label>
                        <input
                            type="date"
                            value={useForm.start_date}
                            onChange={(e) => setUseForm({ ...useForm, start_date: e.target.value })}
                            required
                            className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={usingTemplate}
                        className="w-full bg-indigo-600 text-white rounded-md py-2 text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {usingTemplate ? 'Creating...' : 'Create Subscription'}
                    </button>
                </form>
            </Modal>
        </div>
    );
}