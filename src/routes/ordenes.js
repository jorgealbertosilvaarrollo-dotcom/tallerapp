const { Router } = require('express');
const db = require('../db');
const router = Router();

router.get('/', (req, res) => {
  const status = req.query.status || '';
  let sql = `SELECT o.*, v.placa, v.marca, v.modelo, v.kilometraje_actual, c.nombre as cliente_nombre, c.telefono
    FROM ordenes o JOIN vehiculos v ON o.vehiculo_id = v.id JOIN clientes c ON o.cliente_id = c.id`;
  const params = [];
  if (status) { sql += ' WHERE o.status = ?'; params.push(status); }
  sql += ' ORDER BY o.created_at DESC';
  const ordenes = db.all(sql, params);
  const counts = db.all("SELECT status, COUNT(*) as count FROM ordenes WHERE status != 'entregado' GROUP BY status");
  res.render('ordenes/index', { ordenes, counts, statusFiltro: status });
});

router.get('/nueva', (req, res) => {
  const vehiculos = db.all(`SELECT v.*, c.nombre as cliente_nombre FROM vehiculos v
    JOIN clientes c ON v.cliente_id = c.id ORDER BY c.nombre`);
  res.render('ordenes/new', { vehiculos, selectedVehiculo: req.query.vehiculo_id || '', orden: null });
});

router.post('/', (req, res) => {
  const { vehiculo_id, descripcion, kilometraje_ingreso, total_estimado } = req.body;
  const vehiculo = db.get('SELECT * FROM vehiculos WHERE id = ?', [vehiculo_id]);
  if (!vehiculo) return res.redirect('/ordenes');
  db.run('INSERT INTO ordenes (vehiculo_id, cliente_id, kilometraje_ingreso, descripcion, total_estimado) VALUES (?, ?, ?, ?, ?)',
    [vehiculo_id, vehiculo.cliente_id, kilometraje_ingreso || vehiculo.kilometraje_actual, descripcion, total_estimado || 0]);
  res.redirect('/ordenes');
});

router.get('/:id', (req, res) => {
  const orden = db.get(`SELECT o.*, v.placa, v.marca, v.modelo, v.año, v.kilometraje_actual, c.nombre as cliente_nombre, c.telefono
    FROM ordenes o JOIN vehiculos v ON o.vehiculo_id = v.id JOIN clientes c ON o.cliente_id = c.id WHERE o.id = ?`, [req.params.id]);
  if (!orden) return res.redirect('/ordenes');
  res.render('ordenes/show', { orden, statuses: ['recibido', 'diagnostico', 'espera_piezas', 'reparacion', 'listo', 'entregado'] });
});

router.post('/:id/status', (req, res) => {
  const { status } = req.body;
  const extra = status === 'entregado' ? ', entregado_at = CURRENT_TIMESTAMP' : '';
  db.run(`UPDATE ordenes SET status = ?, updated_at = CURRENT_TIMESTAMP${extra} WHERE id = ?`, [status, req.params.id]);
  res.redirect('/ordenes/' + req.params.id);
});

router.post('/:id/editar', (req, res) => {
  const { descripcion, total_estimado } = req.body;
  db.run('UPDATE ordenes SET descripcion = ?, total_estimado = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [descripcion, total_estimado, req.params.id]);
  res.redirect('/ordenes/' + req.params.id);
});

router.post('/:id/eliminar', (req, res) => {
  db.run('DELETE FROM ordenes WHERE id = ?', [req.params.id]);
  res.redirect('/ordenes');
});

module.exports = router;
