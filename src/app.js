import express from 'express';
import productsRouter from './routes/products.router.js';
import cartsRouter from './routes/carts.router.js';
import viewRouter from './routes/view.router.js'
import path from 'node:path';
import handlebars from 'express-handlebars';
import {Server} from 'socket.io';
import ProductManager from './services/ProductManager.js';
import http from 'http';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/productSchema.js';

dotenv.config();

const dbInitTest = false; // Cambiar a true para ejecutar explain al iniciar la app

// const user = process.env.DB_USER;
// const db_password = process.env.DB_PASSWORD;
// Dejo las credenciales hardcodeadas para facilitar las pruebas
const user = 'rodrigogmez14_db_user'
const db_password = 12348765

const app = express();

app.engine('handlebars', handlebars.engine());
app.set('views', path.join(process.cwd(), '/src/views'));
app.set('view engine', 'handlebars');

const PORT = 8080;
const productManager = new ProductManager();

const httpServer = http.createServer(app);
const serverSocket = new Server(httpServer);

// app.set('serverSocket', serverSocket);

app.use((req, res, next) => {
    req.serverSocket = serverSocket;
    next();
});

app.use(express.json());
app.use(express.urlencoded({extended:true}));

const enviroment = async () => {
    try{
        await mongoose.connect(`mongodb+srv://${user}:${db_password}@cluster0.dinb9xq.mongodb.net/ecommerce?appName=Cluster0`);
        let response = await Product.find().explain("executionStats");
        console.log(response);
    }catch(err){
        console.log('Error en la conexión a la base de datos:', err);
    }
}

if(dbInitTest){
    enviroment();
}else{
    console.log('Intentado conectar con MongoDB');
    try {
        await mongoose.connect(`mongodb+srv://${user}:${db_password}@cluster0.dinb9xq.mongodb.net/ecommerce?appName=Cluster0`);
        console.log('Conexión exitosa a MongoDB');
    } catch (err) {
        console.error(`Error al intentar conectar a MongoDB: ${err}`);
    }
}

app.use('/public', express.static(path.join(process.cwd(),'src','public')));

app.use('/api/products', productsRouter);
app.use('/api/carts', cartsRouter);
app.use('/realtimeproducts', viewRouter);

app.get('/', async (req, res) => {
    try{
        const items = await Product.find();
        res.status(200).json({status: 'success', payload: items});
    } catch(err){
        res.status(500).json({status: 'error', message: 'Error interno del servidor'});
    }
});

//Endpoint para cargar productos desde un json local (db/products.json) a la base de datos MongoDB

app.get('/load', async (req, res) => {
    let count = 0;
    try {
        const products = await productManager.getProducts();
        if (products.length > 0) {
            console.log('Se han encontrado productos, procediendo a cargar:');

            for(const prod of products) {
                try {
                    const newProduct = new Product({
                        title: prod.title,
                        description: prod.description,
                        code: prod.code,
                        price: prod.price,
                        status: prod.status,
                        stock: prod.stock,
                        category: prod.category,
                        thumbnails: prod.thumbnails
                    });
                    if(!await Product.findOne({code: prod.code})){
                        await newProduct.save();
                        count++;
                    }else{
                        console.log(`Ya existe un producto con código ${prod.code}, se omitirá su carga.`);
                    }
                } catch (err) {
                    console.error({ status: 'error', message: `Error al cargar el producto con código ${prod.code}` });
                }
            };
            console.log(`Carga finalizada, productos cargados: ${count}`);
            res.status(200).send(`Carga finalizada, productos cargados: ${count}`);
        } else {
            console.log('No se encontraron productos para cargar.');
            res.status(200).send('No se encontraron productos para cargar.');
        }
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'Error interno del servidor', error: err });
    }
});

serverSocket.on('connection', async (socket) => {
    console.log('Cliente conectado con Socket.io - ', socket.id);

    socket.on('products_updated', () => {
        console.log('Lista actualizada');
    })

    socket.on('mensaje', (data) => {
        console.log(data);
    });
        
    socket.on('disconnect', (reason) => {
        console.log(`Cliente desconcetado, reason: ${reason}`);

    });
});

httpServer.listen(PORT, () => {
    console.log(`Server ejecutándose en http://localhost:${PORT}`);
});

export {app, serverSocket}
