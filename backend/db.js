// aca se arma la conexion con la base de datos y se crean las tablas
// la base de datos es un archivo local llamado database.sqlite
// sqlite guarda todo en un solo archivo, no hace falta levantar un servidor aparte

const sqlite3 = require('sqlite3').verbose()
const path = require('path')

// armamos la ruta completa del archivo de la base de datos
// __dirname es la carpeta donde esta este archivo (la carpeta backend)
const dbPath = path.resolve(__dirname, 'database.sqlite')

// abrimos la conexion con ese archivo
// si el archivo no existe, sqlite lo crea solo en ese momento
const db = new sqlite3.Database(dbPath)

// db.serialize hace que las operaciones de arriba se ejecuten una atras de la otra
// sin esto, podrian correr al mismo tiempo y darnos resultados raros
db.serialize(() => {

  // crea la tabla de usuarios si no existe todavia
  // IF NOT EXISTS evita errores cuando el programa arranca varias veces
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,  -- numero unico de cada usuario, sube solo
    username TEXT UNIQUE NOT NULL,          -- el nombre de usuario, no puede repetirse
    password TEXT NOT NULL                  -- la contraseña, se guarda encriptada
  )`)

  // crea la tabla de tareas si no existe todavia
  // aca cada fila es una tarea de algun usuario
  db.run(`CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,   -- numero unico de cada tarea
    title TEXT NOT NULL,                    -- el nombre de la tarea, no puede estar vacio
    description TEXT,                       -- detalles extra de la tarea, puede estar vacio
    area TEXT DEFAULT 'trabajo',            -- en que area va (trabajo, personal, etc)
    priority TEXT DEFAULT 'low',            -- que tan urgente es (alta, media, baja)
    completed INTEGER DEFAULT 0,            -- si esta lista o no (0 es no, 1 es si)
    dueDateTime TEXT,                       -- fecha y hora de vencimiento, ej "2026-08-15T09:00"
    userId INTEGER,                         -- el id del usuario que creo esta tarea
    FOREIGN KEY (userId) REFERENCES users (id) ON DELETE CASCADE
  )`)

  // cuando el proyecto ya estaba funcionando, las tareas no tenian
  // las columnas de fecha y de area. esto son las migraciones, sirven
  // para que una base vieja se actualice sin tener que borrarla
  db.all(`PRAGMA table_info(tasks)`, (err, rows) => {
    // PRAGMA table_info nos devuelve la lista de columnas de la tabla
    // es como preguntarle a sqlite que columnas tiene hoy la tabla
    if (err) return
    const cols = rows.map(c => c.name)

    // si falta la columna de fecha, la agregamos
    // un campo nuevo arranca vacio para las tareas viejas
    if (!cols.includes('dueDateTime')) {
      db.run(`ALTER TABLE tasks ADD COLUMN dueDateTime TEXT`)
    }

    // al principio la columna se llamaba category, despues le cambiamos
    // el nombre a area. si la base vieja todavia tiene category,
    // la renombramos para que el codigo nuevo la entienda
    if (cols.includes('category') && !cols.includes('area')) {
      db.run(`ALTER TABLE tasks RENAME COLUMN category TO area`)
    }

    // si no existe la columna de area, la creamos con trabajo por defecto
    if (!cols.includes('area')) {
      db.run(`ALTER TABLE tasks ADD COLUMN area TEXT DEFAULT 'trabajo'`)
    }
  })
})

// exportamos la conexion para que server.js pueda usarla
module.exports = db
