const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Listar todos los productos
router.get('/', (req, res) => {
  db.query('SELECT * FROM productos ORDER BY id', (err, productos) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener productos');
    }

    res.render('index', {
      title: 'Tienda de Tenis',
      productos: productos
    });
  });
});

// Ver detalle de un producto
router.get('/:id', (req, res) => {
  const { id } = req.params;

  db.query('SELECT * FROM productos WHERE id = ?', [id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error al obtener producto');
    }

    if (results.length === 0) {
      req.flash('error_msg', 'Producto no encontrado');
      return res.redirect('/products');
    }

    res.render('products/detail', {
      title: results[0].nombre,
      producto: results[0]
    });
  });
});

module.exports = router;