// routes/orders.js
const express = require("express");
const router = express.Router();
const pdf = require("pdfkit");
const fs = require("fs");
const path = require("path");
const isAuthenticated = require("../middleware/auth");
const db = require("../config/database");

// RUTA: POST /orders/checkout - Crear nueva orden
router.post("/checkout", isAuthenticated, (req, res) => {
  const userId = req.user.id; // viene de req.session.user en el middleware
  const cartItems = req.session.cart || [];

  if (!cartItems || cartItems.length === 0) {
    return res.status(400).render("error", {
      title: "Carrito vacío",
      message: "El carrito está vacío",
    });
  }

  // Calcular total
  const total = cartItems.reduce((sum, item) => {
    return sum + parseFloat(item.precio) * parseInt(item.cantidad);
  }, 0);

  // Insertar en tabla ORDENES (usuario_id, total, fecha_compra)
  db.query(
    "INSERT INTO ordenes (usuario_id, total, fecha_compra) VALUES (?, ?, NOW())",
    [userId, total.toFixed(2)],
    (err, result) => {
      if (err) {
        console.error("[v0] Error al crear orden:", err);
        return res.status(500).render("error", {
          title: "Error",
          message: "Error al crear la orden",
        });
      }

      const orderId = result.insertId;

      // Insertar detalles en ORDEN_DETALLES
      cartItems.forEach((item) => {
        const subtotal = parseFloat(item.precio) * parseInt(item.cantidad);

        db.query(
          "INSERT INTO orden_detalles (orden_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)",
          [
            orderId,
            item.id, // asumimos que en el carrito guardas el id del producto como item.id
            item.cantidad,
            parseFloat(item.precio).toFixed(2),
            subtotal.toFixed(2),
          ],
          (err) => {
            if (err) console.error("[v0] Error al insertar detalles:", err);
          }
        );
      });

      // Vaciar carrito de la sesión
      req.session.cart = [];

      // Redirigir al ticket
      res.redirect(`/orders/ticket/${orderId}`);
    }
  );
});

// RUTA: GET /orders/history - Ver historial de compras
router.get("/history", isAuthenticated, (req, res) => {
  const userId = req.user.id;

  db.query(
    "SELECT * FROM ordenes WHERE usuario_id = ? ORDER BY fecha_compra DESC",
    [userId],
    (err, ordenes) => {
      if (err) {
        console.error("[v0] Error al obtener órdenes:", err);
        return res.status(500).render("error", {
          title: "Error",
          message: "Error al obtener el historial",
        });
      }

      res.render("orders/history", {
        title: "Mis Compras",
        ordenes: ordenes || [],
        user: req.user,
      });
    }
  );
});

// RUTA: GET /orders/ticket/:id - Ver ticket de compra en HTML
router.get("/ticket/:id", isAuthenticated, (req, res) => {
  const orderId = req.params.id;
  const userId = req.user.id;

  db.query(
    `SELECT o.*, u.nombre AS usuario_nombre, u.email AS usuario_email
     FROM ordenes o
     JOIN usuarios u ON o.usuario_id = u.id
     WHERE o.id = ? AND o.usuario_id = ?`,
    [orderId, userId],
    (err, orden) => {
      if (err || !orden || orden.length === 0) {
        console.error("[v0] Error al obtener orden o no autorizado:", err);
        return res.status(404).render("error", {
          title: "Orden no encontrada",
          message: "Orden no encontrada",
        });
      }

      db.query(
        `SELECT od.*, p.nombre AS producto_nombre
         FROM orden_detalles od
         JOIN productos p ON od.producto_id = p.id
         WHERE od.orden_id = ?`,
        [orderId],
        (err, detalles) => {
          if (err) {
            console.error("[v0] Error al obtener detalles:", err);
            return res.status(500).render("error", {
              title: "Error",
              message: "Error al obtener detalles",
            });
          }

          res.render("orders/ticket", {
            title: "Ticket de compra",
            orden: orden[0],
            detalles: detalles || [],
            user: req.user,
          });
        }
      );
    }
  );
});

// RUTA: GET /orders/ticket/:id/pdf - Descargar PDF del ticket
router.get("/ticket/:id/pdf", isAuthenticated, (req, res) => {
  const orderId = req.params.id;
  const userId = req.user.id;

  db.query(
    `SELECT o.*, u.nombre AS usuario_nombre, u.email AS usuario_email
     FROM ordenes o
     JOIN usuarios u ON o.usuario_id = u.id
     WHERE o.id = ? AND o.usuario_id = ?`,
    [orderId, userId],
    (err, orden) => {
      if (err || !orden || orden.length === 0) {
        console.error("[v0] Error: orden no encontrada o no autorizado");
        return res.status(404).send("Orden no encontrada");
      }

      db.query(
        `SELECT od.*, p.nombre AS producto_nombre
         FROM orden_detalles od
         JOIN productos p ON od.producto_id = p.id
         WHERE od.orden_id = ?`,
        [orderId],
        (err, detalles) => {
          if (err) {
            console.error("[v0] Error al obtener detalles del PDF:", err);
            return res.status(500).send("Error al generar PDF");
          }

          const doc = new pdf();
          const filename = `ticket-${orderId}.pdf`;
          const filepath = path.join(__dirname, "../pdfs", filename);

          // Crear directorio si no existe
          const pdfsDir = path.join(__dirname, "../pdfs");
          if (!fs.existsSync(pdfsDir)) {
            fs.mkdirSync(pdfsDir, { recursive: true });
          }

          const stream = fs.createWriteStream(filepath);
          doc.pipe(stream);

          // Header
          doc.fontSize(20).text("TICKET DE COMPRA", { align: "center" });
          doc.fontSize(12).text("TenisShop", { align: "center" });
          doc.moveDown();

          // Información de la orden
          doc.fontSize(10);
          doc.text(`Orden #: ${orden[0].id}`);
          doc.text(`Cliente: ${orden[0].usuario_nombre}`);
          doc.text(`Email: ${orden[0].usuario_email}`);
          doc.text(
            `Fecha: ${new Date(orden[0].fecha_compra).toLocaleString("es-MX")}`
          );
          doc.moveDown();

          // ---------- TABLA ORDENADA DE PRODUCTOS ----------
          doc.moveDown();
          doc.fontSize(11).text("PRODUCTOS", { align: "left", underline: true });
          doc.moveDown(0.5);

          // Encabezados
          let startY = doc.y;
          doc.fontSize(10);
          doc.text("Producto", 50, startY);
          doc.text("Cant.", 300, startY);
          doc.text("P. Unit.", 370, startY);
          doc.text("Subtotal", 460, startY);

          // Línea bajo encabezados
          doc.moveTo(50, startY + 12).lineTo(550, startY + 12).stroke();
          doc.moveDown(1);

          // Filas
          detalles.forEach((item) => {
            const precioUnitario = parseFloat(item.precio_unitario).toFixed(2);
            const subtotal = parseFloat(item.subtotal).toFixed(2);

            const y = doc.y;

            // Nombre del producto
            doc.text(item.producto_nombre, 50, y, { width: 230 });

            // Cant, precio unitario y subtotal alineados por columnas
            doc.text(String(item.cantidad), 300, y);
            doc.text(`$${precioUnitario}`, 370, y);
            doc.text(`$${subtotal}`, 460, y);

            doc.moveDown(1);
          });

          doc.moveDown();
          doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
          doc.moveDown();

          const totalFinal = parseFloat(orden[0].total).toFixed(2);
          doc.fontSize(14).text(`TOTAL: $${totalFinal}`, { align: "right" });

          doc.end();

          stream.on("finish", () => {
            res.download(filepath, filename, (err) => {
              if (err) console.error("[v0] Error en descarga:", err);

              // Eliminar archivo temporal
              fs.unlink(filepath, (err) => {
                if (err)
                  console.error("[v0] Error al eliminar PDF temporal:", err);
              });
            });
          });

          stream.on("error", (err) => {
            console.error("[v0] Error en stream PDF:", err);
            res.status(500).send("Error al generar PDF");
          });
        }
      );
    }
  );
});

module.exports = router;
