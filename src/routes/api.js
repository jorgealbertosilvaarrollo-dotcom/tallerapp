const { Router } = require('express');
const db = require('../db');
const router = Router();

router.post('/vehiculos/:id/km', (req, res) => {
  db.run('UPDATE vehiculos SET kilometraje_actual = ? WHERE id = ?', [req.body.kilometraje, req.params.id]);
  res.json({ ok: true });
});

router.post('/historial', (req, res) => {
  const { vehiculo_id, tipo_servicio_id, kilometraje, costo, notas, fecha } = req.body;
  db.run('INSERT INTO historial_servicios (vehiculo_id, tipo_servicio_id, kilometraje, costo, notas, fecha) VALUES (?, ?, ?, ?, ?, ?)',
    [vehiculo_id, tipo_servicio_id || null, kilometraje || 0, costo || 0, notas, fecha || new Date().toISOString().split('T')[0]]);
  if (kilometraje) {
    const current = db.get('SELECT kilometraje_actual FROM vehiculos WHERE id = ?', [vehiculo_id]);
    if (parseInt(kilometraje) > (current?.kilometraje_actual || 0)) {
      db.run('UPDATE vehiculos SET kilometraje_actual = ? WHERE id = ?', [kilometraje, vehiculo_id]);
    }
  }
  res.json({ ok: true });
});

router.post('/config', (req, res) => {
  const { taller_nombre, pin, whatsapp_number } = req.body;
  db.run('UPDATE config SET taller_nombre = ?, pin = ?, whatsapp_number = ? WHERE id = 1',
    [taller_nombre, pin, whatsapp_number]);
  res.json({ ok: true });
});

router.get('/config', (req, res) => {
  res.json(db.get('SELECT * FROM config WHERE id = 1'));
});

router.get('/ordenes/activas', (req, res) => {
  res.json(db.all(`SELECT o.*, v.placa, v.marca, v.modelo, c.nombre as cliente_nombre
    FROM ordenes o JOIN vehiculos v ON o.vehiculo_id = v.id JOIN clientes c ON o.cliente_id = c.id
    WHERE o.status != 'entregado' ORDER BY o.updated_at DESC`));
});

module.exports = router;
