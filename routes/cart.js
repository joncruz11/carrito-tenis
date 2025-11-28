const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Ver carrito
router.get('/', (req, res) => {
  const cart = req.session.cart || [];
  res.render('cart/index', {
    title: 'Carrito de Compras',
    cart: cart
  });
});

// Agregar producto al carrito
router.post('/add', (req, res) => {
  const { producto_id, cantidad } = req.body;

  db.query('SELECT * FROM productos WHERE id = ?', [producto_id], (err, results) => {
    if (err || results.length === 0) {
      return res.json({ success: false, message: 'Producto no encontrado' });
    }

    const producto = results[0];

    // Inicializar carrito si no existe
    if (!req.session.cart) {
      req.session.cart = [];
    }

    // Verificar si el producto ya está en el carrito
    const existingItem = req.session.cart.find(item => item.id === parseInt(producto_id));

    if (existingItem) {
      existingItem.cantidad += parseInt(cantidad);
    } else {
      req.session.cart.push({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        imagen: producto.imagen,
        cantidad: parseInt(cantidad)
      });
    }

    res.json({
      success: true,
      message: 'Producto agregado al carrito',
      cartCount: req.session.cart.length
    });
  });
});

// Actualizar cantidad
router.post('/update', (req, res) => {
  const { producto_id, cantidad } = req.body;

  if (!req.session.cart) {
    return res.json({ success: false, message: 'Carrito vacío' });
  }

  const item = req.session.cart.find(item => item.id === parseInt(producto_id));

  if (item) {
    item.cantidad = parseInt(cantidad);
    
    const total = req.session.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    
    res.json({
      success: true,
      subtotal: item.precio * item.cantidad,
      total: total
    });
  } else {
    res.json({ success: false, message: 'Producto no encontrado en el carrito' });
  }
});

// Eliminar producto del carrito
router.post('/remove', (req, res) => {
  const { producto_id } = req.body;

  if (!req.session.cart) {
    return res.json({ success: false, message: 'Carrito vacío' });
  }

  req.session.cart = req.session.cart.filter(item => item.id !== parseInt(producto_id));

  const total = req.session.cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);

  res.json({
    success: true,
    message: 'Producto eliminado',
    total: total,
    cartCount: req.session.cart.length
  });
});

// Limpiar carrito
router.post('/clear', (req, res) => {
  req.session.cart = [];
  res.json({ success: true, message: 'Carrito vaciado' });
});

module.exports = router;