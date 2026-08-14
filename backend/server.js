const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const db = require('./db')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const JWT_SECRET = process.env.JWT_SECRET || 'clave_super_secreta_para_desarrollo'

// solo dejamos entrar a la app desde estos orígenes
const allowedOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173']

app.use(cors({ origin: allowedOrigins }))
app.use(express.json())

// las prioridades y áreas validas, para no guardar cualquier cosa
const VALID_PRIORITIES = ['high', 'medium', 'low']
const VALID_AREAS = ['', 'trabajo', 'personal', 'estudios']

// para verificar que el token sea valido antes de entrar a las rutas
const auth = (req, res, next) => {
  const header = req.headers['authorization'] || ''
  const parts = header.split(' ')

  // el header tiene que venir con el formato "Bearer <token>"
  // si viene distinto, respondemos sin pasar de aca
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Falta el token' })
  }

  jwt.verify(parts[1], JWT_SECRET, (err, decoded) => {
    if (err) return res.status(403).json({ error: 'Token invalido o vencido' })
    req.userId = decoded.id
    next()
  })
}

// registro de usuario
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) return res.status(400).json({ error: 'Faltan datos' })
    if (String(username).length < 3) return res.status(400).json({ error: 'El usuario tiene que tener al menos 3 caracteres' })
    if (String(password).length < 6) return res.status(400).json({ error: 'La contraseña tiene que tener al menos 6 caracteres' })

    const hash = await bcrypt.hash(password, 10)
    db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, hash], function(err) {
      if (err) return res.status(400).json({ error: 'El usuario ya existe' })
      res.json({ success: true, message: 'Usuario creado con exito' })
    })
  } catch (err) {
    res.status(500).json({ error: 'Error interno del servidor' })
  }
})

// login de usuario (devuelve el token)
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) return res.status(400).json({ error: 'Faltan datos' })

    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
      // mismo mensaje para usuario inexistente o contraseña mala,
      // asi no le damos pistas a nadie de que usuario existe
      if (err || !user) return res.status(400).json({ error: 'Usuario o contraseña incorrectos' })

      const valid = await bcrypt.compare(password, user.password)
      if (!valid) return res.status(400).json({ error: 'Usuario o contraseña incorrectos' })

      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '24h' })
      res.json({ token, username: user.username })
    })
  } catch (err) {
    res.status(500).json({ error: 'Error interno del servidor' })
  }
})

// traer todas las tareas del usuario logueado
app.get('/api/tasks', auth, (req, res) => {
  db.all('SELECT * FROM tasks WHERE userId = ?', [req.userId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Error al traer las tareas' })
    res.json(rows)
  })
})

// crear una tarea nueva
app.post('/api/tasks', auth, (req, res) => {
  const { title, description, area, priority, dueDateTime } = req.body
  if (!title || !String(title).trim()) return res.status(400).json({ error: 'El titulo es obligatorio' })

  // validamos que los valores sean de los permitidos
  const finalPriority = priority || 'low'
  const finalArea = area || ''
  if (!VALID_PRIORITIES.includes(finalPriority)) return res.status(400).json({ error: 'Prioridad invalida' })
  if (!VALID_AREAS.includes(finalArea)) return res.status(400).json({ error: 'Area invalida' })

  db.run(
    'INSERT INTO tasks (title, description, area, priority, dueDateTime, userId) VALUES (?, ?, ?, ?, ?, ?)',
    [String(title).trim(), description || '', finalArea, finalPriority, dueDateTime, req.userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al crear la tarea' })
      res.json({ id: this.lastID, title: String(title).trim(), description: description || '', area: finalArea, priority: finalPriority, dueDateTime, completed: 0 })
    }
  )
})

// modificar una tarea (marcar como completada o editar texto)
app.put('/api/tasks/:id', auth, (req, res) => {
  const { title, description, area, priority, dueDateTime, completed } = req.body
  if (!title || !String(title).trim()) return res.status(400).json({ error: 'El titulo es obligatorio' })

  const finalPriority = priority || 'low'
  const finalArea = area || ''
  if (!VALID_PRIORITIES.includes(finalPriority)) return res.status(400).json({ error: 'Prioridad invalida' })
  if (!VALID_AREAS.includes(finalArea)) return res.status(400).json({ error: 'Area invalida' })

  db.run(
    'UPDATE tasks SET title = ?, description = ?, area = ?, priority = ?, dueDateTime = ?, completed = ? WHERE id = ? AND userId = ?',
    [String(title).trim(), description || '', finalArea, finalPriority, dueDateTime, completed ? 1 : 0, req.params.id, req.userId],
    function(err) {
      if (err) return res.status(500).json({ error: 'Error al editar la tarea' })
      res.json({ success: true })
    }
  )
})

// borrar una tarea
app.delete('/api/tasks/:id', auth, (req, res) => {
  db.run('DELETE FROM tasks WHERE id = ? AND userId = ?', [req.params.id, req.userId], function(err) {
    if (err) return res.status(500).json({ error: 'Error al borrar' })
    res.json({ success: true })
  })
})

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`)
})

// atrapa cualquier error que se escape y responde algo prolijo
// en vez de dejar que el servidor se caiga
app.use((err, req, res, next) => {
  console.error('Error inesperado:', err.message)
  res.status(500).json({ error: 'Error interno del servidor' })
})
