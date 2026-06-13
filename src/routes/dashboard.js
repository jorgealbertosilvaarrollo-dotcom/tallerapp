const { Router } = require('express');
const db = require('../db');
const router = Router();

router.get('/login', (req, res) => {
  if (req.session.loggedIn) return res.redirect('/');
  res.render('login', { error: null });
});

router.post('/login', (req, res) => {
  const config = db.get('SELECT * FROM config WHERE id = 1');
  if (req.body.pin === config.pin) {
    req.session.loggedIn = true;
    return res.redirect('/');
  }
  res.render('login', { error: 'PIN incorrecto' });
});

router.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/login');
});

router.get('/', (req, res) => {
  const config = db.get('SELECT * FROM config WHERE id = 1');
  const activeOrders = db.all(`SELECT o.*, v.placa, v.marca, v.modelo, c.nombre as cliente_nombre
    FROM ordenes o JOIN vehiculos v ON o.vehiculo_id = v.id JOIN clientes c ON o.cliente_id = c.id
    WHERE o.status != 'entregado' ORDER BY o.created_at DESC`);
  const totalClientes = db.get('SELECT COUNT(*) as count FROM clientes').count;
  const totalVehiculos = db.get('SELECT COUNT(*) as count FROM vehiculos').count;
  const ordenesEsteMes = db.get(`SELECT COUNT(*) as count FROM ordenes
    WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')`).count;
  const ingresoEsteMes = db.get(`SELECT COALESCE(SUM(total_estimado), 0) as total FROM ordenes
    WHERE status = 'entregado' AND strftime('%Y-%m', entregado_at) = strftime('%Y-%m', 'now')`).total;
  const recordatorios = db.all(`SELECT v.id vehiculo_id, v.placa, v.marca, v.modelo, v.kilometraje_actual,
    c.nombre as cliente_nombre, c.telefono, ts.nombre as servicio, ts.intervalo_km, ts.intervalo_dias,
    COALESCE(h.kilometraje, 0) as ultimo_km_servicio, COALESCE(h.fecha, v.created_at) as ultima_fecha_servicio,
    (v.kilometraje_actual - COALESCE(h.kilometraje, 0)) as km_desde_ultimo,
    CAST(julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) AS INTEGER) as dias_desde_ultimo,
    CASE WHEN ts.intervalo_km IS NOT NULL AND (v.kilometraje_actual - COALESCE(h.kilometraje, 0) >= ts.intervalo_km) THEN 1
         WHEN ts.intervalo_dias IS NOT NULL AND (julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) >= ts.intervalo_dias) THEN 1
         ELSE 0 END as vencido
    FROM vehiculos v JOIN clientes c ON v.cliente_id = c.id CROSS JOIN tipos_servicio ts
    LEFT JOIN historial_servicios h ON h.vehiculo_id = v.id AND h.tipo_servicio_id = ts.id
      AND h.id = (SELECT MAX(id) FROM historial_servicios WHERE vehiculo_id = v.id AND tipo_servicio_id = ts.id)
    GROUP BY v.id, ts.id HAVING vencido = 1 ORDER BY v.placa`);

  res.render('dashboard', { config, activeOrders, totalClientes, totalVehiculos,
    ordenesEsteMes, ingresoEsteMes, recordatorios });
});

module.exports = router;
