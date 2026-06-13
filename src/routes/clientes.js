const { Router } = require('express');
const db = require('../db');
const router = Router();

router.get('/', (req, res) => {
  const clientes = db.all('SELECT c.*, (SELECT COUNT(*) FROM vehiculos WHERE cliente_id = c.id) as total_vehiculos FROM clientes c ORDER BY c.nombre');
  res.render('clientes/index', { clientes });
});

router.get('/nuevo', (req, res) => {
  res.render('clientes/new', { cliente: null });
});

router.post('/', (req, res) => {
  const { nombre, telefono, email } = req.body;
  db.run('INSERT INTO clientes (nombre, telefono, email) VALUES (?, ?, ?)', [nombre, telefono, email]);
  res.redirect('/clientes');
});

router.get('/:id', (req, res) => {
  const cliente = db.get('SELECT * FROM clientes WHERE id = ?', [req.params.id]);
  if (!cliente) return res.redirect('/clientes');
  const vehiculos = db.all('SELECT * FROM vehiculos WHERE cliente_id = ? ORDER BY created_at DESC', [cliente.id]);
  const ordenes = db.all(`SELECT o.*, v.placa, v.marca, v.modelo FROM ordenes o
    JOIN vehiculos v ON o.vehiculo_id = v.id WHERE o.cliente_id = ? ORDER BY o.created_at DESC LIMIT 20`, [cliente.id]);
  res.render('clientes/show', { cliente, vehiculos, ordenes });
});

router.get('/:id/editar', (req, res) => {
  const cliente = db.get('SELECT * FROM clientes WHERE id = ?', [req.params.id]);
  if (!cliente) return res.redirect('/clientes');
  res.render('clientes/new', { cliente });
});

router.post('/:id', (req, res) => {
  const { nombre, telefono, email } = req.body;
  db.run('UPDATE clientes SET nombre = ?, telefono = ?, email = ? WHERE id = ?', [nombre, telefono, email, req.params.id]);
  res.redirect('/clientes/' + req.params.id);
});

router.post('/:id/eliminar', (req, res) => {
  db.run('DELETE FROM clientes WHERE id = ?', [req.params.id]);
  res.redirect('/clientes');
});

module.exports = router;
