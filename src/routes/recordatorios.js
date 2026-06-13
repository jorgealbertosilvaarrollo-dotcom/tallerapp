const { Router } = require('express');
const db = require('../db');
const router = Router();

router.get('/', (req, res) => {
  const config = db.get('SELECT * FROM config WHERE id = 1');
  const rows = db.all(`SELECT v.id as vehiculo_id, v.placa, v.marca, v.modelo, v.kilometraje_actual,
    c.id as cliente_id, c.nombre as cliente_nombre, c.telefono,
    ts.id as servicio_id, ts.nombre as servicio, ts.intervalo_km, ts.intervalo_dias,
    COALESCE(h.kilometraje, 0) as ultimo_km, COALESCE(h.fecha, v.created_at) as ultima_fecha,
    (v.kilometraje_actual - COALESCE(h.kilometraje, 0)) as km_desde_ultimo,
    CAST(julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) AS INTEGER) as dias_desde_ultimo,
    CASE WHEN ts.intervalo_km IS NOT NULL AND (v.kilometraje_actual - COALESCE(h.kilometraje, 0) >= ts.intervalo_km) THEN 1
         WHEN ts.intervalo_dias IS NOT NULL AND (julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) >= ts.intervalo_dias) THEN 1
         ELSE 0 END as vencido
    FROM vehiculos v JOIN clientes c ON v.cliente_id = c.id CROSS JOIN tipos_servicio ts
    LEFT JOIN historial_servicios h ON h.vehiculo_id = v.id AND h.tipo_servicio_id = ts.id
      AND h.id = (SELECT MAX(id) FROM historial_servicios WHERE vehiculo_id = v.id AND tipo_servicio_id = ts.id)
    GROUP BY v.id, ts.id
    HAVING vencido = 1 OR (
      (ts.intervalo_km IS NOT NULL AND (v.kilometraje_actual - COALESCE(h.kilometraje, 0) >= ts.intervalo_km * 0.8)) OR
      (ts.intervalo_dias IS NOT NULL AND (julianday('now') - julianday(COALESCE(h.fecha, v.created_at)) >= ts.intervalo_dias * 0.8))
    )
    ORDER BY vencido DESC, v.placa`);

  res.render('recordatorios/index', {
    vencidos: rows.filter(r => r.vencido),
    proximos: rows.filter(r => !r.vencido),
    config,
  });
});

module.exports = router;
