// middleware/auth.js

function isAuthenticated(req, res, next) {
  // Aquí verificamos si hay un usuario en la sesión
  if (req.session && req.session.user) {
    // Hacemos accesible el usuario como req.user para que coincida con tus rutas
    req.user = req.session.user
    return next()
  }

  // Si no está logueado:
  if (req.flash) {
    req.flash('error_msg', 'Debes iniciar sesión para continuar')
  }

  return res.redirect('/auth/login')
}

module.exports = isAuthenticated
