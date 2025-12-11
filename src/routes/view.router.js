import { Router } from "express";
import ProductManager from "../services/ProductManager.js";
import Product from "../models/productSchema.js";

const productManager = new ProductManager();
const listaProductos = await productManager.getProducts();

const router = Router();

router.get('/', (req, res) => {
    res.status(200).render('realTimeProducts', {
        title: 'Productos en tiempo real con Socket.io'
    })
});


export default router;