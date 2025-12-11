import {Router} from 'express';
import CartManager from '../services/CartManager.js';
import ProductManager from '../services/ProductManager.js';
import Cart from '../models/cartSchema.js';
import Product from '../models/productSchema.js';
import {serverSocket} from '../app.js';

const router = Router();
const cartManager = new CartManager();
const productManager = new ProductManager();

router.post('/', async (req, res) => {
    serverSocket.emit('newCart', {message: 'Se ha creado un nuevo carrito'});
    try {
        const newCart = new Cart({
            products: req.body.products || []
        });
        await newCart.save();
        res.status(201).json({ status: 'success', cart: newCart });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.get('/:cid', async (req, res) => {
    try {
        const id = req.params.cid;
        const cart = await Cart.findById(id).populate('products.product');
        
        if(cart){
            res.status(200).json(cart);
        } else {
            res.status(404).json({ status: 'error', message: `Carrito con ID ${id} no encontrado` });
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor', error: err });
    }
});

router.post('/:cid/product/:pid', async (req, res) => {
    try {
        const cartId = req.params.cid;
        const productId = req.params.pid;

        const cart = await Cart.findById(cartId);
        if(!cart){
            return res.status(404).json({ status: 'error', message: `Carrito con ID ${cartId} no encontrado` });
        }

        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({ status: 'error', message: `Producto con ID ${productId} no encontrado` });
        }

        cart.products.push({ product: productId, quantity: 1 });
        await cart.save();
        res.status(200).json({ status: 'success', cart: cart });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.put('/:cid', async (req, res) => {
    try {
        const cartId = req.params.cid;
        const products = req.body.products;
        const cart = await Cart.findById(cartId);
        if(!cart){
            return res.status(404).json({ status: 'error', message: `Carrito con ID ${cartId} no encontrado` });
        }
        cart.products = products;
        await cart.save();
        res.status(200).json({ status: 'success', cart: cart });
    }catch(err){
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.put('/:cid/products/:pid', async (req, res) => {
    try {
        const cartId = req.params.cid;
        const productId = req.params.pid;
        const { quantity } = req.body;
        const cart = await Cart.findById(cartId);

        if(!cart){
            return res.status(404).json({ status: 'error', message: `Carrito con ID ${cartId} no encontrado` });
        }

        const productInCart = cart.products.find(item => item.product.toString() === productId);
        if(!productInCart){
            return res.status(404).json({ status: 'error', message: `Producto con ID ${productId} no encontrado en el carrito` });
        }

        productInCart.quantity = quantity;
        await cart.save();
        res.status(200).json({ status: 'success', cart: cart });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.delete('/:cid/product/:pid', async (req, res) => {
    try {
        const cartId = req.params.cid;
        const productId = req.params.pid;
        
        const cart = await Cart.findById(cartId);
        if(!cart){
            return res.status(404).json({ status: 'error', message: `Carrito con ID ${cartId} no encontrado` });
        }
        const product = await Product.findById(productId);
        if(!product){
            return res.status(404).json({ status: 'error', message: `Producto con ID ${productId} no encontrado` });
        }
        cart.products = cart.products.filter(item => item.product.toString() !== productId);
        await cart.save();
        res.status(200).json({ status: 'success', cart: cart });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.delete('/:cid', async (req, res) => {
    try {
        const id = req.params.cid;
        const deletedCart = await Cart.findByIdAndDelete(id);
        if (!deletedCart) {
            res.status(404).json({ status: 'error', message: 'Carrito no encontrado' });
        } else {
            res.status(200).json({ status: 'success', message: 'Carrito eliminado correctamente' });
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

export default router;