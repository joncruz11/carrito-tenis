const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/database');

// Mostrar formulario de registro
router.get('/register', (req, res) => {
  res.render('auth/register', { title: 'Registro' });
});

// Procesar registro
router.post('/register', async (req, res) => {
  const { nombre, email, password, password2 } = req.body;

  // Validaciones
  if (!nombre || !email || !password || !password2) {
    req.flash('error_msg', 'Por favor completa todos los campos');
    return res.redirect('/auth/register');
  }

  if (password !== password2) {
    req.flash('error_msg', 'Las contraseñas no coinciden');
    return res.redirect('/auth/register');
  }

  if (password.length < 6) {
    req.flash('error_msg', 'La contraseña debe tener al menos 6 caracteres');
    return res.redirect('/auth/register');
  }

  try {
    // Verificar si el email ya existe
    db.query('SELECT * FROM usuarios WHERE email = ?', [email], async (err, results) => {
      if (err) throw err;

      if (results.length > 0) {
        req.flash('error_msg', 'El email ya está registrado');
        return res.redirect('/auth/register');
      }

      // Encriptar contraseña
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insertar usuario
      db.query(
        'INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)',
        [nombre, email, hashedPassword],
        (err, result) => {
          if (err) throw err;
          req.flash('success_msg', 'Registro exitoso. Ahora puedes iniciar sesión');
          res.redirect('/auth/login');
        }
      );
    });
  } catch (error) {
    console.error(error);
    req.flash('error_msg', 'Error al registrar usuario');
    res.redirect('/auth/register');
  }
});

// Mostrar formulario de login
router.get('/login', (req, res) => {
  res.render('auth/login', { title: 'Iniciar Sesión' });
});

// Procesar login
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    req.flash('error_msg', 'Por favor completa todos los campos');
    return res.redirect('/auth/login');
  }

  db.query('SELECT * FROM usuarios WHERE email = ?', [email], async (err, results) => {
    if (err) {
      console.error(err);
      req.flash('error_msg', 'Error al iniciar sesión');
      return res.redirect('/auth/login');
    }

    if (results.length === 0) {
      req.flash('error_msg', 'Email o contraseña incorrectos');
      return res.redirect('/auth/login');
    }

    const user = results[0];

    // Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      req.flash('error_msg', 'Email o contraseña incorrectos');
      return res.redirect('/auth/login');
    }

    // Crear sesión
    req.session.user = {
      id: user.id,
      nombre: user.nombre,
      email: user.email
    };

    req.flash('success_msg', `Bienvenido ${user.nombre}`);
    res.redirect('/products');
  });
});

// Cerrar sesión
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) console.error(err);
    res.redirect('/auth/login');
  });
});

module.exports = router;