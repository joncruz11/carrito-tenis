// Actualizar cantidad en el carrito
async function updateCartQuantity(productoId, newQuantity) {
  if (newQuantity < 1) {
    return;
  }

  try {
    const response = await fetch('/cart/update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        producto_id: productoId,
        cantidad: newQuantity
      })
    });

    const data = await response.json();

    if (data.success) {
      // Actualizar subtotal del producto
      const subtotalElement = document.getElementById(`subtotal-${productoId}`);
      if (subtotalElement) {
        subtotalElement.textContent = data.subtotal.toFixed(2);
      }

      // Actualizar total del carrito
      updateCartTotal(data.total);
    } else {
      showNotification(data.message || 'Error al actualizar cantidad', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showNotification('Error al actualizar el carrito', 'error');
  }
}

// Eliminar producto del carrito
async function removeFromCart(productoId) {
  if (!confirm('¿Estás seguro de eliminar este producto del carrito?')) {
    return;
  }

  try {
    const response = await fetch('/cart/remove', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        producto_id: productoId
      })
    });

    const data = await response.json();

    if (data.success) {
      // Eliminar el elemento del DOM
      const cartItem = document.querySelector(`.cart-item[data-id="${productoId}"]`);
      if (cartItem) {
        cartItem.style.opacity = '0';
        cartItem.style.transition = 'opacity 0.3s';
        setTimeout(() => {
          cartItem.remove();

          // Verificar si el carrito está vacío
          const remainingItems = document.querySelectorAll('.cart-item');
          if (remainingItems.length === 0) {
            location.reload();
          }
        }, 300);
      }

      // Actualizar total
      updateCartTotal(data.total);

      // Actualizar contador del carrito
      const cartBadge = document.querySelector('.cart-badge');
      if (cartBadge) {
        cartBadge.textContent = data.cartCount;
      }

      showNotification('Producto eliminado del carrito', 'success');
    } else {
      showNotification(data.message || 'Error al eliminar producto', 'error');
    }
  } catch (error) {
    console.error('Error:', error);
    showNotification('Error al eliminar el producto', 'error');
  }
}

// Actualizar el total del carrito en la interfaz
function updateCartTotal(total) {
  const totalElement = document.getElementById('cart-total');
  const totalFinalElement = document.getElementById('cart-total-final');

  if (totalElement) {
    totalElement.textContent = `$${total.toFixed(2)}`;
  }

  if (totalFinalElement) {
    totalFinalElement.textContent = `$${total.toFixed(2)}`;
  }
}