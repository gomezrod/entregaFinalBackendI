import {Router} from 'express';
import ProductManager from '../services/ProductManager.js';
import Product from '../models/productSchema.js';

const router = Router();
const productManager = new ProductManager();

const getPaginated = async (limit=10, page=1, sort=null, category=null, status=null) => {
    const sortOptions = {};
    const queryOptions = {};
    const linkBase = `/api/products?${sort ? `sort=${sort}&` : ''}${category ? `category=${category}&` : ''}${status ? `status=${status}&` : ''}`

    if (sort === 'asc') {
        sortOptions.price = 1;
    } else if (sort === 'desc') {
        sortOptions.price = -1;
    }

    if (category) {
        queryOptions.category = category
    }

    if (status) {
        queryOptions.status = status === 'true';
    }

    try {
        const items = await Product.paginate(queryOptions, {
            limit: limit,
            page: page,
            sort: sortOptions,
            lean: true
        });

        const response = {
            ...items,
            prevLink: page > 1 ? `${linkBase}limit=${limit}&page=${page - 1}` : null,
            nextLink: page * limit < items.totalDocs ? `${linkBase}limit=${limit}&page=${page + 1}` : null
        }
    
        return response;
        }catch (err) {
        console.error('Error al paginar productos:', err);
        return null;
    }
}

router.get('/', async(req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const sort = req.query.sort || null;
    const category = req.query.category || null;
    const status = req.query.status || null;

    try{
        const response = await getPaginated(limit, page, sort, category, status);
        res.status(200).render('products', {
            products: response.docs, 
            prevLink: response.prevLink, 
            nextLink: response.nextLink,
            page: response.page
        });
    }catch(err){
        res.status(500).json({status: 'error', message: 'Error interno del servidor'});
    }
});

router.get('/:pid', async (req, res) => {
    try {
        const id = req.params.pid;
        const productItem = await Product.findById(id);

        if(productItem){
            res.status(200).json(productItem);
        }else{
            res.status(404).json({ status: 'error', message: `Producto con ID ${id} no encontrado` });
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

router.post('/', async (req, res) => {

    const { title, description, code, price, status, stock, category, thumbnails } = req.body;

        try {
            const newProduct = new Product({
                title: title,
                description: description,
                code: code,
                price: price,
                status: status,
                stock: stock,
                category: category,
                thumbnails: thumbnails
            });
            await newProduct.save();

            try {
                const response = await getPaginated();
                // const item = await Product.find({code: 'ALIM019'});
                // const response = {
                //     docs: item,
                //     prevLink: null,
                //     nextLink: null
                // }
                req.serverSocket.emit('products_updated', response);
            } catch (err) {
                console.error('Error al paginar productos después de agregar uno nuevo:', err);
            }
            res.status(201).json({ status: 'success', product: newProduct });
        } catch (err) {
            console.error(`Error al cargar el producto con código ${code}:`, err);
            res.status(500).json({ status: 'error', message: `Error al cargar el producto con código ${code}` });
        }
    });

router.put('/:pid', async (req, res) => {
    try{
        const id = req.params.pid;
        const updateData = req.body;
        const updatedProduct = await Product.findByIdAndUpdate(id, updateData, { new: true });
        if(!updatedProduct){
            res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
        }else{
            res.status(200).json({ status: 'success', product: updatedProduct });
        }
    }catch(err){
        res.status(500).json({ status: 'error', message: 'Error interno del servidor', error: err });

        }
    });

router.delete('/:pid', async (req, res) => {
    try {
        const id = req.params.pid;
        const deletedProduct = await Product.findByIdAndDelete(id);
        if(!deletedProduct){
            res.status(404).json({ status: 'error', message: 'Producto no encontrado' });
        }else{
            res.status(200).json({ status: 'success', message: 'Producto eliminado correctamente' });
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor' });
    }
});

export default router;