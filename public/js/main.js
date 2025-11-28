// Función para agregar producto al carrito
async function agregarAlCarrito(productoId) {
  const cantidadInput = document.getElementById(`cantidad-${productoId}`);
  const cantidad = parseInt(cantidadInput.value);

  if (cantidad < 1) {
    alert('La cantidad debe ser al menos 1');
    return;
  }

  try {
    const response = await fetch('/cart/add', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        producto_id: productoId,
        cantidad: cantidad
      })
    });

    const data = await response.json();

    if (data.success) {
      // Actualizar contador del carrito
      const cartBadge = document.querySelector('.cart-badge');
      if (cartBadge) {
        cartBadge.textContent = data.cartCount;
      }

      // Mostrar mensaje de éxito
      showNotification('Producto agregado al carrito', 'success');

      // Resetear cantidad a 1
      cantidadInput.value = 1;
    } else {
      showNotification(data.message || 'Error al agregar producto', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showNotification('Error al agregar producto al carrito', 'error');
  }
}

// Función para incrementar cantidad
function incrementQuantity(productoId) {
  const input = document.getElementById(`cantidad-${productoId}`);
  const max = parseInt(input.max);
  const currentValue = parseInt(input.value);

  if (currentValue < max) {
    input.value = currentValue + 1;
  }
}

// Función para decrementar cantidad
function decrementQuantity(productoId) {
  const input = document.getElementById(`cantidad-${productoId}`);
  const currentValue = parseInt(input.value);

  if (currentValue > 1) {
    input.value = currentValue - 1;
  }
}

// Función para mostrar notificaciones
function showNotification(message, type) {
  // Crear elemento de notificación
  const notification = document.createElement('div');
  notification.className = `alert alert-${type}`;
  notification.textContent = message;
  notification.style.position = 'fixed';
  notification.style.top = '80px';
  notification.style.left = '50%';
  notification.style.transform = 'translateX(-50%)';
  notification.style.zIndex = '1000';
  notification.style.minWidth = '300px';
  notification.style.maxWidth = '500px';

  document.body.appendChild(notification);

  // Eliminar después de 3 segundos
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transition = 'opacity 0.5s';
    setTimeout(() => {
      document.body.removeChild(notification);
    }, 500);
  }, 3000);
}

// Ocultar alertas automáticamente después de 5 segundos
document.addEventListener('DOMContentLoaded', () => {
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      alert.style.transition = 'opacity 0.5s';
      setTimeout(() => {
        alert.remove();
      }, 500);
    }, 5000);
  });
});