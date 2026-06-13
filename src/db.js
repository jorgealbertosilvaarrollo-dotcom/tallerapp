const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '..', 'data', 'taller.db');

let _db = null;
let _ready = null;

function saveDB() {
  try {
    const data = _db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (e) {
    console.error('Error saving DB:', e.message);
  }
}

async function ensureDB() {
  if (_ready) return _ready;
  _ready = (async () => {
    const SQL = await initSqlJs();
    let buf = null;
    if (fs.existsSync(dbPath)) {
      buf = fs.readFileSync(dbPath);
    }
    _db = new SQL.Database(buf);
    _db.run('PRAGMA foreign_keys = ON');

    _db.run(`CREATE TABLE IF NOT EXISTS config (
      id INTEGER PRIMARY KEY, taller_nombre TEXT NOT NULL DEFAULT 'Mi Taller',
      pin TEXT NOT NULL DEFAULT '1234', whatsapp_number TEXT
    )`);
    _db.run(`CREATE TABLE IF NOT EXISTS clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL,
      telefono TEXT, email TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    _db.run(`CREATE TABLE IF NOT EXISTS vehiculos (
      id INTEGER PRIMARY KEY AUTOINCREMENT, cliente_id INTEGER NOT NULL,
      placa TEXT NOT NULL, marca TEXT, modelo TEXT, año INTEGER,
      kilometraje_actual INTEGER DEFAULT 0, notas TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
    )`);
    _db.run(`CREATE TABLE IF NOT EXISTS tipos_servicio (
      id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT NOT NULL UNIQUE,
      intervalo_km INTEGER, intervalo_dias INTEGER, descripcion TEXT
    )`);
    _db.run(`CREATE TABLE IF NOT EXISTS ordenes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, vehiculo_id INTEGER NOT NULL,
      cliente_id INTEGER NOT NULL, kilometraje_ingreso INTEGER, descripcion TEXT,
      status TEXT NOT NULL DEFAULT 'recibido', total_estimado REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, entregado_at DATETIME,
      FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id),
      FOREIGN KEY (cliente_id) REFERENCES clientes(id)
    )`);
    _db.run(`CREATE TABLE IF NOT EXISTS historial_servicios (
      id INTEGER PRIMARY KEY AUTOINCREMENT, vehiculo_id INTEGER NOT NULL,
      tipo_servicio_id INTEGER, kilometraje INTEGER, fecha DATE DEFAULT CURRENT_DATE,
      costo REAL DEFAULT 0, notas TEXT, orden_id INTEGER,
      FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id),
      FOREIGN KEY (tipo_servicio_id) REFERENCES tipos_servicio(id),
      FOREIGN KEY (orden_id) REFERENCES ordenes(id)
    )`);

    const c = _db.exec('SELECT COUNT(*) as count FROM config');
    if (!c.length || !c[0].values.length || c[0].values[0][0] === 0) {
      _db.run("INSERT INTO config (id, taller_nombre, pin) VALUES (1, 'Mi Taller', '1234')");
    }

    const t = _db.exec('SELECT COUNT(*) as count FROM tipos_servicio');
    if (!t.length || !t[0].values.length || t[0].values[0][0] === 0) {
      const tipos = [
        ['Cambio de aceite', 5000, 180, 'Cambio de aceite y filtro'],
        ['Rotación de llantas', 10000, 365, 'Rotación y balanceo de llantas'],
        ['Revisión de frenos', 20000, 365, 'Inspección de pastillas y discos'],
        ['Afinación', 30000, 730, 'Afinación completa del motor'],
        ['Cambio de líquido de frenos', 40000, 730, 'Purga y cambio de líquido de frenos'],
        ['Cambio de bujías', 60000, 1095, 'Reemplazo de bujías'],
        ['Cambio de filtro de aire', 15000, 365, 'Reemplazo de filtro de aire'],
        ['Alineación y balanceo', 10000, 365, 'Alineación y balanceo de llantas'],
      ];
      for (const t2 of tipos) {
        _db.run('INSERT INTO tipos_servicio (nombre, intervalo_km, intervalo_dias, descripcion) VALUES (?, ?, ?, ?)', t2);
      }
    }
    saveDB();
  })();
  return _ready;
}

function sanitize(v) { return v === undefined ? null : v; }

function run(sql, params = []) {
  _db.run(sql, params.map(sanitize));
  if (!sql.trim().toUpperCase().startsWith('SELECT')) saveDB();
}
function get(sql, params = []) {
  const stmt = _db.prepare(sql);
  stmt.bind(params.map(sanitize));
  if (stmt.step()) { const r = stmt.getAsObject(); stmt.free(); return r; }
  stmt.free(); return undefined;
}
function all(sql, params = []) {
  const r = []; const stmt = _db.prepare(sql);
  stmt.bind(params.map(sanitize));
  while (stmt.step()) r.push(stmt.getAsObject());
  stmt.free(); return r;
}
function exec(sql) { _db.exec(sql); saveDB(); }

module.exports = { ensureDB, get, all, run, exec };
