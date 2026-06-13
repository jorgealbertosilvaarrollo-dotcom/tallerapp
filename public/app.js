document.addEventListener('DOMContentLoaded', function () {
  const serviceForm = document.getElementById('serviceForm');
  if (serviceForm) {
    serviceForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const data = Object.fromEntries(formData);
      try {
        const res = await fetch('/api/historial', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (res.ok) {
          location.reload();
        }
      } catch (err) {
        alert('Error al registrar servicio');
      }
    });
  }

  const configForm = document.getElementById('configForm');
  if (configForm) {
    configForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const data = Object.fromEntries(formData);
      try {
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        });
        if (res.ok) {
          const nameEl = document.getElementById('tallerName');
          if (nameEl) nameEl.textContent = data.taller_nombre;
          const success = document.getElementById('configSuccess');
          success.style.display = 'block';
          setTimeout(() => { success.style.display = 'none'; }, 3000);
        }
      } catch (err) {
        alert('Error al guardar configuración');
      }
    });
  }

  const kmInputs = document.querySelectorAll('[name="kilometraje_actual"]');
  kmInputs.forEach(input => {
    input.addEventListener('change', async function () {
      const match = window.location.pathname.match(/\/vehiculos\/(\d+)/);
      if (match) {
        await fetch('/api/vehiculos/' + match[1] + '/km', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kilometraje: this.value }),
        });
      }
    });
  });
});
