// controllers/categoryController.js
const Category = require('../models/Category');

// Create a new category
exports.createCategory = async (req, res) => {
    try {
        const { name, description, icon, image, serviceType, order } = req.body;

        if (!name || !serviceType) {
            return res.status(400).json({
                message: 'Name and serviceType are required'
            });
        }

        // Check if category already exists
        const existing = await Category.findOne({
            name: { $regex: new RegExp(`^${name}$`, 'i') }
        });
        if (existing) {
            return res.status(400).json({ message: 'Category already exists' });
        }

        const category = await Category.create({
            name: name.trim(),
            description: description?.trim(),
            icon,
            image,
            serviceType,
            order: order || 0,
            createdBy: req.user._id
        });

        res.status(201).json(category);
    } catch (err) {
        console.error('Create Category Error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// Get all categories
exports.listCategories = async (req, res) => {
    try {
        const filter = { isActive: true };

        // Filter by serviceType (instant/permanent)
        if (req.query.serviceType) {
            filter.serviceType = req.query.serviceType;
        }

        const categories = await Category.find(filter)
            .select('-__v')
            .sort({ order: 1, name: 1 })
            .lean();

        res.json(categories);
    } catch (err) {
        console.error('List Categories Error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get single category by ID or slug
exports.getCategory = async (req, res) => {
    try {
        const { id } = req.params;

        // Try to find by ID first, then by slug
        let category;
        if (id.match(/^[0-9a-fA-F]{24}$/)) {
            category = await Category.findById(id).select('-__v');
        } else {
            category = await Category.findOne({ slug: id }).select('-__v');
        }

        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json(category);
    } catch (err) {
        console.error('Get Category Error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update category
exports.updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, icon, image, serviceType, isActive, order } = req.body;

        const category = await Category.findById(id);
        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        // Update fields
        if (name !== undefined) category.name = name.trim();
        if (description !== undefined) category.description = description?.trim();
        if (icon !== undefined) category.icon = icon;
        if (image !== undefined) category.image = image;
        if (serviceType !== undefined) category.serviceType = serviceType;
        if (isActive !== undefined) category.isActive = isActive;
        if (order !== undefined) category.order = order;

        // Regenerate slug if name changed
        if (name) {
            category.slug = name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
        }

        await category.save();
        res.json(category);
    } catch (err) {
        console.error('Update Category Error:', err);
        res.status(500).json({ message: 'Server error', error: err.message });
    }
};

// Delete category
exports.deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        const category = await Category.findByIdAndDelete(id);
        if (!category) {
            return res.status(404).json({ message: 'Category not found' });
        }

        res.json({ message: 'Category deleted successfully' });
    } catch (err) {
        console.error('Delete Category Error:', err);
        res.status(500).json({ message: 'Server error' });
    }
};
