import Transaction from '../models/Transaction.js';
import Product from '../models/Product.js';
import Contact from '../models/Contact.js';
import { Request, Response } from 'express';


export const getInventoryReport = async (req: Request, res: Response) => {
    try {
      const { lowStock } = req.query;
      const query : {
        businessId : string | undefined,
        stock? : {
          $lte : number
        }
      } = { businessId: req.user?.id };
      
      if (lowStock) {
        query.stock = { $lte: parseInt(lowStock as string) };
      }
  
      const products = await Product.find(query)
        .select('name category price stock')
        .sort({ stock: 1 });
  
      const totalProducts = await Product.countDocuments({ businessId: req.user?.id });
      const lowStockCount = await Product.countDocuments({
        businessId: req.user?.id,
        stock: { $lte: 10 }
      });
  
      const totalValue = await Product.aggregate([
        { $match: { businessId: req.user?.id } },
        { $group: { 
            _id: null, 
            total: { $sum: { $multiply: ['$price', '$stock'] } }
          }
        }
      ]);
  
      res.json({
        products,
        summary: {
          totalProducts,
          lowStockCount,
          totalInventoryValue: totalValue[0]?.total || 0
        }
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }



  export const getTransactionReport = async (req: Request, res: Response) => {
    try {
      let { 
        type, 
        startDate, 
        endDate, 
        groupBy = 'day' 
      } = req.query;
      
      const matchQuery: {
        businessId : string | undefined,
        type?: string | undefined,
        date?: {
          $gte? : Date,
          $lte? : Date
        },
      } = { businessId: req.user?.id };

      type = type as string
      startDate = startDate as string
      endDate = endDate as string
      
      if (type && ['sale', 'purchase'].includes(type)) {
        matchQuery.type = type;
      }

      // let a = new Date(startDate)
      
      if (startDate || endDate) {
        matchQuery.date = {};
        if (startDate) matchQuery.date.$gte = new Date(startDate);
        if (endDate) matchQuery.date.$lte = new Date(endDate);
      }

      const summary = await Transaction.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$totalAmount' },
            count: { $sum: 1 }
          }
        }
      ]);
  
      let groupByFormat;
      switch (groupBy) {
        case 'month':
          groupByFormat = { $dateToString: { format: '%Y-%m', date: '$date' } };
          break;
        case 'week':
          groupByFormat = { $dateToString: { format: '%Y-W%U', date: '$date' } };
          break;
        case 'day':
        default:
          groupByFormat = { $dateToString: { format: '%Y-%m-%d', date: '$date' } };
          break;
      }
  
      const timeSeriesData = await Transaction.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: {
              period: groupByFormat,
              type: '$type'
            },
            total: { $sum: '$totalAmount' },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.period': 1 } }
      ]);
  
      //@ts-ignore
      const recentTransactions = await Transaction.find(matchQuery)
        .populate('customerId', 'name')
        .populate('vendorId', 'name')
        .sort({ date: -1 })
        .limit(10);
  
      res.json({
        summary: {
          sales: summary.find(s => s._id === 'sale') || { total: 0, count: 0 },
          purchases: summary.find(s => s._id === 'purchase') || { total: 0, count: 0 }
        },
        timeSeriesData,
        recentTransactions
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }





export const getContactHistoryById = async (req: Request, res: Response) => {
    try {
      const { contactId } = req.params;
      let { startDate, endDate } = req.query;
  
      const contact = await Contact.findOne({
        _id: contactId,
        businessId: req.user?.id
      });
  
      if (!contact) {
        return res.status(404).json({ error: 'Contact not found' });
      }
  
      const query : {
        businessId : string | undefined,
        date? : {
          $gte : Date ,
          $lte : Date
        }
      } = { 
        businessId: req.user?.id,
        [contact.type === 'customer' ? 'customerId' : 'vendorId']: contactId
      };

      startDate = startDate as string
      endDate = endDate as string
  
      if (startDate || endDate) {
        //@ts-ignore
        query.date = {};
        //@ts-ignore
        if (startDate) query.date.$gte = new Date(startDate);
        //@ts-ignore
        if (endDate) query.date.$lte = new Date(endDate);
      }
  
      const transactions = await Transaction.find(query)
        .populate('products.productId', 'name')
        .sort({ date: -1 });
  
      const summary = await Transaction.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$totalAmount' },
            transactionCount: { $sum: 1 }
          }
        }
      ]);
  
      res.json({
        contact,
        transactions,
        summary: summary[0] || { totalAmount: 0, transactionCount: 0 }
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }




  export const getProductPerformace = async (req: Request, res: Response) => {
    try {
      let { startDate, endDate, limit = 10 } = req.query;
      
      const matchQuery : {
        businessId : string | undefined,
        type : 'sale' | 'purchase',
        date? : {
          $gte? : Date,
          $lte? : Date
        }

      } = { 
        businessId: req.user?.id,
        type: 'sale' 
      };
      

      limit = limit as string
      startDate = startDate as string
      endDate = endDate as string

      if (startDate || endDate) {
        matchQuery.date = {};
        if (startDate) matchQuery.date.$gte = new Date(startDate as string);
        if (endDate) matchQuery.date.$lte = new Date(endDate as string);
      }
  
      const productPerformance = await Transaction.aggregate([
        { $match: matchQuery },
        { $unwind: '$products' },
        {
          $group: {
            _id: '$products.productId',
            totalQuantitySold: { $sum: '$products.quantity' },
            totalRevenue: { $sum: { $multiply: ['$products.quantity', '$products.price'] } },
            transactionCount: { $sum: 1 },
            averagePrice: { $avg: '$products.price' }
          }
        },
        {
          $lookup: {
            from: 'products',
            localField: '_id',
            foreignField: '_id',
            as: 'product'
          }
        },
        { $unwind: '$product' },
        {
          $project: {
            productName: '$product.name',
            category: '$product.category',
            currentStock: '$product.stock',
            totalQuantitySold: 1,
            totalRevenue: 1,
            transactionCount: 1,
            averagePrice: 1
          }
        },
        { $sort: { totalRevenue: -1 } },
        { $limit: parseInt(limit) }
      ]);
  
      res.json({
        topPerformingProducts: productPerformance
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }


  export const getDashBoardData = async (req : Request, res: Response) => {
    try {
      const businessId = req.user?.id
      const today = new Date();
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      
      const todayStats = await Transaction.aggregate([
        {
          $match: {
            businessId,
            date: { $gte: startOfDay }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$totalAmount' },
            count: { $sum: 1 }
          }
        }
      ]);


      const monthStats = await Transaction.aggregate([
        {
          $match: {
            businessId,
            date: { $gte: startOfMonth }
          }
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$totalAmount' },
            count: { $sum: 1 }
          }
        }
      ]);


    
      const inventorySummary = await Product.aggregate([
        { $match: { businessId } },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            lowStockProducts: {
              $sum: { $cond: [{ $lte: ['$stock', 10] }, 1, 0] }
            },
            totalValue: { $sum: { $multiply: ['$price', '$stock'] } }
          }
        }
      ]);


      const recentTransactions = await Transaction.find({ businessId })
        .populate('customerId', 'name')
        .populate('vendorId', 'name')
        .sort({ date: -1 })
        .limit(5);
  
      const totalCustomers = await Contact.countDocuments({
        businessId,
        type: 'customer'
      });
  
      const totalVendors = await Contact.countDocuments({
        businessId,
        type: 'vendor'
      });
  
      res.json({
        today: {
          sales: todayStats.find(s => s._id === 'sale') || { total: 0, count: 0 },
          purchases: todayStats.find(s => s._id === 'purchase') || { total: 0, count: 0 }
        },
        thisMonth: {
          sales: monthStats.find(s => s._id === 'sale') || { total: 0, count: 0 },
          purchases: monthStats.find(s => s._id === 'purchase') || { total: 0, count: 0 }
        },
        inventory: inventorySummary[0] || { 
          totalProducts: 0, 
          lowStockProducts: 0, 
          totalValue: 0 
        },
        contacts: {
          totalCustomers,
          totalVendors
        },
        recentTransactions
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  }