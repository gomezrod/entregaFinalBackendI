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
import product from './models/productSchema.js';

import dotenv from 'dotenv';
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

app.set('serverSocket', serverSocket);

app.use(express.json());
app.use(express.urlencoded({extended:true}));

const enviroment = async () => {
    try{
        await mongoose.connect(`mongodb+srv://${user}:${db_password}@cluster0.dinb9xq.mongodb.net/ecommerce?appName=Cluster0`);
        let response = await product.find().explain("executionStats");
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
        const items = await product.find();
        res.status(200).json({status: 'success', payload: items});
    } catch(err){
        res.status(500).json({status: 'error', message: 'Error interno del servidor'});
    }
});

httpServer.listen(PORT, () => {
    console.log(`Server ejecutándose en http://localhost:${PORT}`);
});

serverSocket.on('connection', (socket) => {
    console.log('Cliente conectado con Socket.io - ', socket.id);

    productManager.getProducts().then( products => {
        socket.emit('listaActualizada', products);
    });

    socket.on('disconnect', (reason) => {
        console.log(`Cliente desconcetado, reason: ${reason}`);
        
    });
});

export {app, serverSocket}
