const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./db');
const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '..', 'views'));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(session({
  secret: 'taller-app-secret-key-2026',
  resave: false,
  saveUninitialized: false,
}));

app.use((req, res, next) => {
  try {
    const config = db.get('SELECT taller_nombre FROM config WHERE id = 1');
    res.locals.taller = { nombre: config ? config.taller_nombre : 'Mi Taller' };
  } catch (e) {
    res.locals.taller = { nombre: 'Mi Taller' };
  }
  res.locals.path = req.path;
  next();
});

const authMiddleware = (req, res, next) => {
  if (!req.session.loggedIn && req.path !== '/login') return res.redirect('/login');
  next();
};
app.use(authMiddleware);

app.use('/', require('./routes/dashboard'));
app.use('/clientes', require('./routes/clientes'));
app.use('/vehiculos', require('./routes/vehiculos'));
app.use('/ordenes', require('./routes/ordenes'));
app.use('/recordatorios', require('./routes/recordatorios'));
app.use('/api', require('./routes/api'));

db.ensureDB().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ TallerApp corriendo en http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Error initializing DB:', err);
});
