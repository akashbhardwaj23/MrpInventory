import { Request, Response } from 'express';
import Product from '../models/Product.js';
import { productSchema } from '../validations/schema.js';



export const getProducts = async (req: Request, res: Response) => {
    try {
      let { search, category, page = 1, limit = 10 } = req.query;
      const query: {
        businessId: string | undefined,
        category?: RegExp,
        $text?: {
          $search: string
        },
      } = { businessId: req.user?.id };
      
      if (search) {
        query.$text = { $search: search as string };
      }
      
      if (category) {
        query.category = new RegExp(category as string, 'i');
      }

      limit = limit as number
      page = page as number
  
      const products = await Product.find(query)
        .limit(limit * 1)
        .skip((page - 1) * limit)
        .sort({ createdAt: -1 });
  
      const total = await Product.countDocuments(query);
  
      res.json({
        products,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }


export const getProductById = async (req: Request, res: Response) => {
    try {
      const product = await Product.findOne({
        _id: req.params.id,
        businessId: req.user?.id
      });
  
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
  
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }



export const createProducts = async (req: Request, res: Response) => {
    try {
      const validatedData = productSchema.parse(req.body);
      
      const product = new Product({
        ...validatedData,
        businessId: req.user?.id
      });
  
      await product.save();
      res.status(201).json(product);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: 'Server error' });
    }
  }

export const updateProduct = async (req: Request, res: Response) => {
    try {
      const validatedData = productSchema.parse(req.body);
      
      const product = await Product.findOneAndUpdate(
        { _id: req.params.id, businessId: req.user?.id },
        validatedData,
        { new: true, runValidators: true }
      );
  
      if (!product) {
        return res.status(404).json({ error: 'Product not found' });
      }
  
      res.json(product);
    } catch (error: any) {
      if (error.name === 'ZodError') {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: 'Server error' });
    }
  }

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      businessId: req.user?.id
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
}