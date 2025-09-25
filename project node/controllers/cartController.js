const Cart = require('../models/Cart');
const mongoose = require('mongoose');

// Helper to get or create cart for a user
async function findOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
}

// 1. Add item to cart (upsert quantity if exists)
async function addItemToCart(req, res) {
  try {
    const userId = req.user && req.user._id ? req.user._id : req.body.userId;
    const { productId, quantity, price } = req.body;

    if (!userId || !productId || !quantity || typeof price !== 'number') {
      return res.status(400).json({ message: 'userId, productId, quantity, and price are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid userId or productId' });
    }

    if (quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0' });
    }

    const cart = await findOrCreateCart(userId);

    const existingItemIndex = cart.items.findIndex(
      (item) => item.productId.toString() === productId
    );

    if (existingItemIndex > -1) {
      cart.items[existingItemIndex].quantity += quantity;
      // Optionally update price to latest
      cart.items[existingItemIndex].price = price;
    } else {
      cart.items.push({ productId, quantity, price });
    }

    await cart.save();

    return res.status(200).json(cart);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to add item to cart', error: error.message });
  }
}

// 2. Edit item quantity in cart
async function updateItemQuantity(req, res) {
  try {
    const userId = req.user && req.user._id ? req.user._id : req.body.userId;
    const { productId, quantity } = req.body;

    if (!userId || !productId || typeof quantity !== 'number') {
      return res.status(400).json({ message: 'userId, productId and quantity are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid userId or productId' });
    }

    if (quantity <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0' });
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const item = cart.items.find((i) => i.productId.toString() === productId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    item.quantity = quantity;
    await cart.save();

    return res.status(200).json(cart);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update item quantity', error: error.message });
  }
}

// 3. Delete item from cart
async function deleteItemFromCart(req, res) {
  try {
    const userId = req.user && req.user._id ? req.user._id : req.body.userId;
    const { productId } = req.body;

    if (!userId || !productId) {
      return res.status(400).json({ message: 'userId and productId are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid userId or productId' });
    }

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const initialLength = cart.items.length;
    cart.items = cart.items.filter((i) => i.productId.toString() !== productId);

    if (cart.items.length === initialLength) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    await cart.save();

    return res.status(200).json(cart);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete item from cart', error: error.message });
  }
}

// 4. Get all items in the cart
async function getCartItems(req, res) {
  try {
    const userId = req.user && req.user._id ? req.user._id : req.params.userId || req.query.userId;

    if (!userId) {
      return res.status(400).json({ message: 'userId is required' });
    }
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid userId' });
    }

    const cart = await findOrCreateCart(userId);

    return res.status(200).json(cart);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to get cart items', error: error.message });
  }
}

module.exports = {
  addItemToCart,
  updateItemQuantity,
  deleteItemFromCart,
  getCartItems,
};


