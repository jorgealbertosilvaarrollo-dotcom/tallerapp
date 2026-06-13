const { Router } = require('express');
const db = require('../db');
const router = Router();

router.get('/', (req, res) => {
  const vehiculos = db.all(`SELECT v.*, c.nombre as cliente_nombre,
    (SELECT status FROM ordenes WHERE vehiculo_id = v.id AND status != 'entregado' ORDER BY created_at DESC LIMIT 1) as orden_activa
    FROM vehiculos v JOIN clientes c ON v.cliente_id = c.id ORDER BY v.created_at DESC`);
  res.render('vehiculos/index', { vehiculos });
});

router.get('/nuevo', (req, res) => {
  const clientes = db.all('SELECT * FROM clientes ORDER BY nombre');
  res.render('vehiculos/new', { clientes, selectedCliente: req.query.cliente_id || '', vehiculo: null });
});

router.post('/', (req, res) => {
  const { cliente_id, placa, marca, modelo, año, kilometraje_actual, notas } = req.body;
  db.run('INSERT INTO vehiculos (cliente_id, placa, marca, modelo, año, kilometraje_actual, notas) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [cliente_id, placa.toUpperCase(), marca, modelo, año || null, kilometraje_actual || 0, notas]);
  res.redirect('/vehiculos');
});

router.get('/:id', (req, res) => {
  const vehiculo = db.get(`SELECT v.*, c.nombre as cliente_nombre, c.telefono, c.email
    FROM vehiculos v JOIN clientes c ON v.cliente_id = c.id WHERE v.id = ?`, [req.params.id]);
  if (!vehiculo) return res.redirect('/vehiculos');
  const ordenes = db.all(`SELECT o.*, c.nombre as cliente_nombre FROM ordenes o
    JOIN clientes c ON o.cliente_id = c.id WHERE o.vehiculo_id = ? ORDER BY o.created_at DESC LIMIT 20`, [vehiculo.id]);
  const historial = db.all(`SELECT h.*, ts.nombre as servicio_nombre
    FROM historial_servicios h LEFT JOIN tipos_servicio ts ON h.tipo_servicio_id = ts.id
    WHERE h.vehiculo_id = ? ORDER BY h.fecha DESC`, [vehiculo.id]);
  const tiposServicio = db.all('SELECT * FROM tipos_servicio ORDER BY nombre');
  const recordatorios = db.all(`SELECT ts.id as ts_id, ts.nombre as servicio, ts.intervalo_km, ts.intervalo_dias,
    COALESCE(h.kilometraje, 0) as ultimo_km_servicio, COALESCE(h.fecha, v.created_at) as ultima_fecha_servicio,
    CASE WHEN ts.intervalo_km IS NOT NULL AND (v.kilometraje_actual - COALESCE(h.kilometraje, 0) >= ts.intervalo_km) THEN 1
         WHEN ts.intervalo_dias IS NOT NULL AND (julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) >= ts.intervalo_dias) THEN 1
         ELSE 0 END as vencido
    FROM tipos_servicio ts, (SELECT * FROM vehiculos WHERE id = ?) v
    LEFT JOIN historial_servicios h ON h.vehiculo_id = v.id AND h.tipo_servicio_id = ts.id
      AND h.id = (SELECT MAX(id) FROM historial_servicios WHERE vehiculo_id = v.id AND tipo_servicio_id = ts.id)
    GROUP BY ts.id ORDER BY vencido DESC, ts.nombre`, [vehiculo.id]);
  res.render('vehiculos/show', { vehiculo, ordenes, historial, tiposServicio, recordatorios });
});

router.get('/:id/editar', (req, res) => {
  const vehiculo = db.get('SELECT * FROM vehiculos WHERE id = ?', [req.params.id]);
  if (!vehiculo) return res.redirect('/vehiculos');
  const clientes = db.all('SELECT * FROM clientes ORDER BY nombre');
  res.render('vehiculos/new', { vehiculo, clientes, selectedCliente: vehiculo.cliente_id });
});

router.post('/:id', (req, res) => {
  const { cliente_id, placa, marca, modelo, año, kilometraje_actual, notas } = req.body;
  db.run('UPDATE vehiculos SET cliente_id=?, placa=?, marca=?, modelo=?, año=?, kilometraje_actual=?, notas=? WHERE id=?',
    [cliente_id, placa.toUpperCase(), marca, modelo, año || null, kilometraje_actual || 0, notas, req.params.id]);
  res.redirect('/vehiculos/' + req.params.id);
});

router.post('/:id/eliminar', (req, res) => {
  db.run('DELETE FROM vehiculos WHERE id = ?', [req.params.id]);
  res.redirect('/vehiculos');
});

module.exports = router;
