const mongoose = require('mongoose');
const Product = require('../models/Product');
const BusinessSettings = require('../models/BusinessSettings');
const { productSchema } = require('../utils/validation');
const { saveUploadedImage } = require('../middleware/upload');
const { getEarliestAvailableDate } = require('../utils/dateUtils');

function slugify(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

async function ensureUniqueSlug(baseName, excludeId = null) {
  const base = slugify(baseName) || 'item';
  let slug = base;
  let counter = 1;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Product.exists(query);
    if (!exists) return slug;
    slug = `${base}-${counter++}`;
  }
}

async function getProducts(req, res, next) {
  try {
    const {
      search = '',
      category = '',
      featured,
      sort = 'featured',
      includeArchived = 'false',
      onlyAvailable = 'false',
    } = req.query;

    const filter = {};
    if (includeArchived !== 'true') {
      filter.isArchived = false;
    }
    if (onlyAvailable === 'true') {
      filter.isAvailable = true;
      filter.orderingEnabled = true;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (featured === 'true') {
      filter.featured = true;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { shortDescription: regex },
        { description: regex },
        { category: regex },
        { ingredients: regex },
      ];
    }

    let sortSpec = { featured: -1, popularityScore: -1, createdAt: -1 };
    if (sort === 'price_asc') sortSpec = { price: 1 };
    else if (sort === 'price_desc') sortSpec = { price: -1 };
    else if (sort === 'popular') sortSpec = { popularityScore: -1, featured: -1 };
    else if (sort === 'newest') sortSpec = { createdAt: -1 };

    const [products, categories, settings] = await Promise.all([
      Product.find(filter).sort(sortSpec),
      Product.distinct('category', { isArchived: false }),
      BusinessSettings.getOrCreate(),
    ]);

    const now = new Date();
    const enriched = products.map((p) => {
      const obj = p.toObject();
      const availInfo = getEarliestAvailableDate([obj], settings, 'delivery', now);
      return {
        ...obj,
        earliestAvailableDate: availInfo.earliestDate,
      };
    });

    res.json({ products: enriched, categories: categories.sort() });
  } catch (err) {
    next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
    const product = await Product.findOne(query);

    if (!product || product.isArchived) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const settings = await BusinessSettings.getOrCreate();
    const availInfo = getEarliestAvailableDate([product], settings, 'delivery', new Date());

    res.json({
      product: {
        ...product.toObject(),
        earliestAvailableDate: availInfo.earliestDate,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid product data',
      });
    }

    const data = parsed.data;
    if (data.advanceOrderRequired && (!data.advanceOrderDays || data.advanceOrderDays < 1)) {
      data.advanceOrderDays = 1;
    }
    if (!data.advanceOrderRequired) {
      data.advanceOrderDays = 0;
    }

    const slug = await ensureUniqueSlug(data.name);
    const product = await Product.create({ ...data, slug });

    res.status(201).json({ product, message: 'Product created successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await Product.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid product update',
      });
    }

    const updates = parsed.data;
    if (updates.name && updates.name !== existing.name) {
      updates.slug = await ensureUniqueSlug(updates.name, existing._id);
    }
    if (updates.advanceOrderRequired === false) {
      updates.advanceOrderDays = 0;
    } else if (
      updates.advanceOrderRequired === true &&
      (updates.advanceOrderDays === undefined ? existing.advanceOrderDays : updates.advanceOrderDays) < 1
    ) {
      updates.advanceOrderDays = 1;
    }

    Object.assign(existing, updates);
    await existing.save();

    res.json({ product: existing, message: 'Product updated successfully.' });
  } catch (err) {
    next(err);
  }
}

async function updateProductAvailability(req, res, next) {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const fields = ['isAvailable', 'isSoldOut', 'orderingEnabled', 'featured', 'isArchived'];
    for (const f of fields) {
      if (typeof req.body[f] === 'boolean') {
        product[f] = req.body[f];
      }
    }
    if (Array.isArray(req.body.unavailableDates)) {
      product.unavailableDates = req.body.unavailableDates;
    }

    await product.save();
    res.json({ product, message: 'Product availability updated.' });
  } catch (err) {
    next(err);
  }
}

async function archiveProduct(req, res, next) {
  try {
    const { id } = req.params;
    const permanent = req.query.permanent === 'true';

    if (permanent) {
      const deleted = await Product.findByIdAndDelete(id);
      if (!deleted) return res.status(404).json({ message: 'Product not found.' });
      return res.json({ message: 'Product permanently deleted.' });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { isArchived: true, isAvailable: false, orderingEnabled: false },
      { new: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found.' });
    res.json({ product, message: 'Product archived successfully.' });
  } catch (err) {
    next(err);
  }
}

async function uploadProductImages(req, res, next) {
  try {
    const files = req.files || (req.file ? [req.file] : []);
    if (!files.length) {
      return res.status(400).json({ message: 'Please select at least one image file.' });
    }

    const uploaded = await Promise.all(
      files.map((file) => saveUploadedImage(file, 'ghar-ka-khana/products'))
    );
    res.json({ images: uploaded });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  updateProductAvailability,
  archiveProduct,
  uploadProductImages,
};
