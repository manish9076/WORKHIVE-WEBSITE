// src/pages/admin/AdminCategories.jsx
import React, { useState, useEffect } from "react";
import { Plus, Edit2, Trash2, X, AlertCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { validators } from "../../utils/validation";

const API_BASE = import.meta.env.VITE_SERVER_ROUTE || "http://localhost:8800/";

export default function AdminCategories() {
    const { token } = useAuth();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(false);

    const [categoryForm, setCategoryForm] = useState({
        name: "",
        description: "",
        icon: "Wrench",
        serviceType: "instant"
    });
    const [editingCategory, setEditingCategory] = useState(null);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const iconOptions = ["Wrench", "Zap", "Droplets", "Sparkles", "Hammer", "Bug", "ChefHat", "Car", "Home", "Shield", "Users"];

    const validateField = (field, value) => {
        switch (field) {
            case 'name':
                if (!value || !value.trim()) return 'Category name is required';
                if (value.length < 2) return 'Name must be at least 2 characters';
                if (value.length > 50) return 'Name cannot exceed 50 characters';
                return null;
            case 'description':
                if (value && value.length > 200) return 'Description cannot exceed 200 characters';
                return null;
            default:
                return null;
        }
    };

    const handleChange = (field, value) => {
        setCategoryForm(prev => ({ ...prev, [field]: value }));
        if (touched[field]) {
            setErrors(prev => ({ ...prev, [field]: validateField(field, value) }));
        }
    };

    const handleBlur = (field) => {
        setTouched(prev => ({ ...prev, [field]: true }));
        setErrors(prev => ({ ...prev, [field]: validateField(field, categoryForm[field]) }));
    };

    const getInputClass = (field) => {
        const base = "w-full px-3 py-2 border rounded-lg focus:ring-2 transition";
        if (errors[field] && touched[field]) return `${base} border-red-500 focus:ring-red-500`;
        if (touched[field] && !errors[field]) return `${base} border-green-500 focus:ring-green-500`;
        return `${base} border-gray-300 focus:ring-blue-500`;
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const fetchCategories = async () => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}api/categories`);
            const data = await res.json();
            setCategories(data);
        } catch (err) {
            toast.error("Failed to load categories");
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!window.confirm("Delete this category?")) return;
        try {
            const res = await fetch(`${API_BASE}api/categories/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!res.ok) throw new Error("Failed to delete");
            toast.success("Category deleted");
            fetchCategories();
        } catch (err) {
            toast.error("Failed to delete category");
        }
    };

    const handleSaveCategory = async (e) => {
        e.preventDefault();

        // Validate form
        const nameError = validateField('name', categoryForm.name);
        const descError = validateField('description', categoryForm.description);

        if (nameError || descError) {
            setErrors({ name: nameError, description: descError });
            setTouched({ name: true, description: true });
            toast.error('Please fix the errors in the form');
            return;
        }

        setLoading(true);
        try {
            const url = editingCategory
                ? `${API_BASE}api/categories/${editingCategory._id}`
                : `${API_BASE}api/categories`;

            const res = await fetch(url, {
                method: editingCategory ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(categoryForm),
            });

            if (!res.ok) throw new Error("Failed to save");
            toast.success(editingCategory ? "Category updated" : "Category added");
            setIsCategoryModalOpen(false);
            setEditingCategory(null);
            setCategoryForm({ name: "", description: "", icon: "Wrench", serviceType: "instant" });
            fetchCategories();
        } catch (err) {
            toast.error("Failed to save category");
        } finally {
            setLoading(false);
        }
    };

    const openCategoryModal = (category = null) => {
        setErrors({});
        setTouched({});
        if (category) {
            setEditingCategory(category);
            setCategoryForm({
                name: category.name,
                description: category.description || "",
                icon: category.icon || "Wrench",
                serviceType: category.serviceType || "instant"
            });
        } else {
            setEditingCategory(null);
            setCategoryForm({ name: "", description: "", icon: "Wrench", serviceType: "instant" });
        }
        setIsCategoryModalOpen(true);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Manage Categories</h1>
                <button
                    onClick={() => openCategoryModal()}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                    <Plus className="w-4 h-4" />
                    Add Category
                </button>
            </div>

            {loading && !isCategoryModalOpen ? (
                <div className="flex justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-blue-500"></div>
                </div>
            ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((cat) => (
                        <div key={cat._id} className="bg-white p-4 rounded-xl shadow">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="font-semibold text-lg">{cat.name}</h3>
                                    <span className={`text-xs px-2 py-1 rounded ${cat.serviceType === "instant"
                                        ? "bg-blue-100 text-blue-700"
                                        : "bg-green-100 text-green-700"
                                        }`}>
                                        {cat.serviceType}
                                    </span>
                                </div>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => openCategoryModal(cat)}
                                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                                    >
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteCategory(cat._id)}
                                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                            {cat.description && (
                                <p className="text-gray-600 text-sm mt-2">{cat.description}</p>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Category Modal */}
            {isCategoryModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl w-full max-w-md">
                        <div className="flex justify-between items-center p-4 border-b">
                            <h2 className="text-lg font-semibold">
                                {editingCategory ? "Edit Category" : "Add Category"}
                            </h2>
                            <button onClick={() => setIsCategoryModalOpen(false)} className="text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSaveCategory} className="p-4 space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">
                                    Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={categoryForm.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    onBlur={() => handleBlur('name')}
                                    className={getInputClass('name')}
                                    maxLength={50}
                                    placeholder="Enter category name"
                                />
                                {errors.name && touched.name && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.name}
                                    </p>
                                )}
                                <p className="text-xs text-gray-400 mt-1">{categoryForm.name.length}/50</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Description</label>
                                <textarea
                                    value={categoryForm.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    onBlur={() => handleBlur('description')}
                                    className={getInputClass('description')}
                                    rows={2}
                                    maxLength={200}
                                    placeholder="Optional description"
                                />
                                {errors.description && touched.description && (
                                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                                        <AlertCircle size={12} /> {errors.description}
                                    </p>
                                )}
                                <p className="text-xs text-gray-400 mt-1">{categoryForm.description.length}/200</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Service Type</label>
                                <select
                                    value={categoryForm.serviceType}
                                    onChange={(e) => setCategoryForm({ ...categoryForm, serviceType: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg"
                                >
                                    <option value="instant">Instant</option>
                                    <option value="permanent">Permanent</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Icon</label>
                                <select
                                    value={categoryForm.icon}
                                    onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                                    className="w-full px-3 py-2 border rounded-lg"
                                >
                                    {iconOptions.map(icon => (
                                        <option key={icon} value={icon}>{icon}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {editingCategory ? "Update" : "Add"} Category
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsCategoryModalOpen(false)}
                                    className="px-4 py-2 border rounded-lg"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
