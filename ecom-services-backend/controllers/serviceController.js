// controllers/serviceController.js
const Service = require('../models/Service');
const Category = require('../models/Category');

// Helper: Validate and sanitize Base64 image
const sanitizeBase64Image = (imageString) => {
  if (!imageString || typeof imageString !== 'string') return null;

  const base64Regex = /^data:image\/(png|jpeg|jpg|gif|webp);base64,[A-Za-z0-9+/=]+$/;

  if (base64Regex.test(imageString)) {
    const sizeInBytes = (imageString.length * 3) / 4 - (imageString.match(/=/g) || []).length;
    if (sizeInBytes > 5 * 1024 * 1024) {
      throw new Error("Image too large. Max 5MB allowed.");
    }
    return imageString;
  }
  return null;
};

// Create a new service
exports.createService = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      serviceType,
      basePrice,
      subServices,
      permanentDetails,
      image,
      images,
      icon,
      tags,
      isFeatured
    } = req.body;

    // Validation
    if (!title || !category || !serviceType || basePrice === undefined) {
      return res.status(400).json({
        message: "Title, category, serviceType, and basePrice are required"
      });
    }

    // Verify category exists
    const categoryExists = await Category.findById(category);
    if (!categoryExists) {
      return res.status(400).json({ message: "Invalid category" });
    }

    // Validate subServices
    let validatedSubServices = [];
    if (subServices && Array.isArray(subServices)) {
      validatedSubServices = subServices.map((sub, index) => {
        if (!sub.name || sub.price === undefined) {
          throw new Error(`Sub-service at index ${index} requires name and price`);
        }
        return {
          name: sub.name.trim(),
          description: sub.description?.trim(),
          price: Number(sub.price),
          discountPrice: sub.discountPrice ? Number(sub.discountPrice) : undefined,
          duration: sub.duration,
          warranty: sub.warranty,
          includes: sub.includes || [],
          excludes: sub.excludes || [],
          isPopular: sub.isPopular || false,
          isActive: sub.isActive !== false,
          order: sub.order || index
        };
      });
    }

    const service = await Service.create({
      title: title.trim(),
      description: description?.trim(),
      category,
      serviceType,
      basePrice: Number(basePrice),
      subServices: validatedSubServices,
      permanentDetails: serviceType === 'permanent' ? permanentDetails : undefined,
      image: sanitizeBase64Image(image),
      images: images?.map(img => sanitizeBase64Image(img)).filter(Boolean),
      icon,
      tags: tags || [],
      isFeatured: isFeatured || false,
      createdBy: req.user._id
    });

    await service.populate('category', 'name slug serviceType');
    res.status(201).json(service);
  } catch (err) {
    console.error("Create Service Error:", err);
    res.status(500).json({
      message: 'Server error',
      error: err.message
    });
  }
};

// List services with filters
exports.listServices = async (req, res) => {
  try {
    const filter = { isActive: true };

    if (req.query.serviceType) {
      filter.serviceType = req.query.serviceType;
    }

    if (req.query.category) {
      if (req.query.category.match(/^[0-9a-fA-F]{24}$/)) {
        filter.category = req.query.category;
      } else {
        const cat = await Category.findOne({ slug: req.query.category });
        if (cat) filter.category = cat._id;
      }
    }

    if (req.query.search) {
      filter.$or = [
        { title: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
        { tags: { $in: [new RegExp(req.query.search, 'i')] } }
      ];
    }

    if (req.query.minPrice || req.query.maxPrice) {
      filter.basePrice = {};
      if (req.query.minPrice) filter.basePrice.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.basePrice.$lte = Number(req.query.maxPrice);
    }

    if (req.query.featured === 'true') {
      filter.isFeatured = true;
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const [services, total] = await Promise.all([
      Service.find(filter)
        .populate('category', 'name slug icon serviceType')
        .select('-__v')
        .sort({ isFeatured: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Service.countDocuments(filter)
    ]);

    res.json({
      services,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error("List Services Error:", err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single service by ID or slug
exports.getService = async (req, res) => {
  try {
    const { id } = req.params;

    let service;
    if (id.match(/^[0-9a-fA-F]{24}$/)) {
      service = await Service.findById(id)
        .populate('category', 'name slug icon serviceType')
        .select('-__v');
    } else {
      service = await Service.findOne({ slug: id })
        .populate('category', 'name slug icon serviceType')
        .select('-__v');
    }

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json(service);
  } catch (err) {
    console.error("Get Service Error:", err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update service
exports.updateService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const {
      title,
      description,
      category,
      serviceType,
      basePrice,
      subServices,
      permanentDetails,
      image,
      images,
      icon,
      tags,
      isActive,
      isFeatured
    } = req.body;

    if (title !== undefined) {
      service.title = title.trim();
      service.slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }
    if (description !== undefined) service.description = description?.trim();
    if (category !== undefined) {
      const categoryExists = await Category.findById(category);
      if (!categoryExists) {
        return res.status(400).json({ message: "Invalid category" });
      }
      service.category = category;
    }
    if (serviceType !== undefined) service.serviceType = serviceType;
    if (basePrice !== undefined) service.basePrice = Number(basePrice);
    if (subServices !== undefined) {
      service.subServices = subServices.map((sub, index) => ({
        name: sub.name?.trim(),
        description: sub.description?.trim(),
        price: Number(sub.price),
        discountPrice: sub.discountPrice ? Number(sub.discountPrice) : undefined,
        duration: sub.duration,
        warranty: sub.warranty,
        includes: sub.includes || [],
        excludes: sub.excludes || [],
        isPopular: sub.isPopular || false,
        isActive: sub.isActive !== false,
        order: sub.order || index
      }));
    }
    if (permanentDetails !== undefined) service.permanentDetails = permanentDetails;
    if (image !== undefined) service.image = sanitizeBase64Image(image);
    if (images !== undefined) {
      service.images = images?.map(img => sanitizeBase64Image(img)).filter(Boolean);
    }
    if (icon !== undefined) service.icon = icon;
    if (tags !== undefined) service.tags = tags;
    if (isActive !== undefined) service.isActive = isActive;
    if (isFeatured !== undefined) service.isFeatured = isFeatured;

    await service.save();
    await service.populate('category', 'name slug serviceType');
    res.json(service);
  } catch (err) {
    console.error("Update Service Error:", err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Delete service
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }
    res.json({ message: 'Service deleted successfully' });
  } catch (err) {
    console.error("Delete Service Error:", err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Add sub-service to a service
exports.addSubService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const { name, description, price, discountPrice, duration, warranty, includes, excludes, isPopular } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    service.subServices.push({
      name: name.trim(),
      description: description?.trim(),
      price: Number(price),
      discountPrice: discountPrice ? Number(discountPrice) : undefined,
      duration,
      warranty,
      includes: includes || [],
      excludes: excludes || [],
      isPopular: isPopular || false,
      order: service.subServices.length
    });

    await service.save();
    res.json(service);
  } catch (err) {
    console.error("Add SubService Error:", err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Update sub-service
exports.updateSubService = async (req, res) => {
  try {
    const { id, subId } = req.params;
    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const subService = service.subServices.id(subId);
    if (!subService) {
      return res.status(404).json({ message: 'Sub-service not found' });
    }

    const { name, description, price, discountPrice, duration, warranty, includes, excludes, isPopular, isActive, order } = req.body;

    if (name !== undefined) subService.name = name.trim();
    if (description !== undefined) subService.description = description?.trim();
    if (price !== undefined) subService.price = Number(price);
    if (discountPrice !== undefined) subService.discountPrice = Number(discountPrice);
    if (duration !== undefined) subService.duration = duration;
    if (warranty !== undefined) subService.warranty = warranty;
    if (includes !== undefined) subService.includes = includes;
    if (excludes !== undefined) subService.excludes = excludes;
    if (isPopular !== undefined) subService.isPopular = isPopular;
    if (isActive !== undefined) subService.isActive = isActive;
    if (order !== undefined) subService.order = order;

    await service.save();
    res.json(service);
  } catch (err) {
    console.error("Update SubService Error:", err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Delete sub-service
exports.deleteSubService = async (req, res) => {
  try {
    const { id, subId } = req.params;
    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    service.subServices.pull(subId);
    await service.save();
    res.json(service);
  } catch (err) {
    console.error("Delete SubService Error:", err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get services by category
exports.getServicesByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    let category;
    if (categoryId.match(/^[0-9a-fA-F]{24}$/)) {
      category = await Category.findById(categoryId);
    } else {
      category = await Category.findOne({ slug: categoryId });
    }

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const services = await Service.find({
      category: category._id,
      isActive: true
    })
      .populate('category', 'name slug icon')
      .select('-__v')
      .sort({ isFeatured: -1, createdAt: -1 })
      .lean();

    res.json({
      category,
      services
    });
  } catch (err) {
    console.error("Get Services By Category Error:", err);
    res.status(500).json({ message: 'Server error' });
  }
};