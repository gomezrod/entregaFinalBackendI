console.log('usando sockets');
const socket = io();

const entrada = document.querySelector('#entrada');
const listaProductos = document.querySelector('#listaProductos');
const mensajes = document.querySelector('#mensajes');
const cantidadProductos = document.querySelector('#cantidadProductos');
const botonPrev = document.querySelector('#Boton-prev');
const botonNext = document.querySelector('#Boton-next');
const pageNumber = document.querySelector('#pageNumber');

if(!botonPrev.dataset.link){
    botonPrev.disabled = true;
}else{
    
}
if (!botonNext.dataset.link) {
    botonNext.disabled = true;
}

socket.on('products_updated', data => {

    socket.emit('mensaje', `Datos obtenidos: ${JSON.stringify(data)}`);
    
    if(!data || !data.docs){
        console.log('Sin datos');
        return
    }
    const productos = data.docs.map( u => `<li>${u.title}</li>`).join('');
    listaProductos.innerHTML = productos;
    
    if(data.nextLink!== null){
        botonNext.setAttribute('data-link', data.nextLink);
    } else {
        botonNext.disabled = true;
    }

    if (data.prevLink !== null) {
        botonPrev.setAttribute('data-link', data.prevLink);
    } else {
        botonPrev.disabled = true;
    }

    window.location.href = 'products?page=' + pageNumber.dataset.page;
    
});

botonPrev.addEventListener('click', () => {
    // socket.emit('products_updated', {docs: [{title: 'producto nuevo desde el cliente'}], nextLink: '#'});
    console.log('pulsado');
    const url = botonPrev.dataset.link;
    if(url){
        window.location.href = url;
    }else {
        console.log("No hay previo");
        botonPrev.disabled = true;
    }
});

botonNext.addEventListener('click', () => {
    // socket.emit('products_updated', {docs: [{title: 'producto nuevo desde el cliente'}], nextLink: '#'});
    console.log('pulsado');
    const url = botonNext.dataset.link;
    if (url) {
        window.location.href = url;
    } else {
        console.log("No hay siguiente");
        botonNext.disabled = true;
    }
});