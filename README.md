# Gestor de Tareas Fullstack (Task Manager)

Aplicación web completa para organizar tareas del día a día, clasificar por categorías, prioridades y estado. Hecha con Vue 3 en el frontend y Node.js con SQLite para persistir todo de forma segura.

## Estructura
```
Task Manager/
├── backend/    # API en Express + SQLite (Base de datos local)
└── frontend/   # SPA en Vue 3 (Vite + TailwindCSS + Pinia)
```

## Funcionalidades para Portfolio (Destacables)
1. **Registro e inicio de sesión seguro**: Autenticación usando JSON Web Tokens (JWT) y cifrado de contraseñas con bcryptjs.
2. **Filtros avanzados**: Filtros dinámicos en tiempo real por categoría (trabajo, personal, estudios) y prioridad (alta, media, baja).
3. **Persistencia de sesión**: Guarda la sesión activa en LocalStorage, por lo que no se pierde al recargar.
4. **Base de Datos Local**: Usa SQLite, lo que facilita el despliegue al no requerir configuraciones complejas externas.

## Requisitos
- Node.js 18+

## Configuración Inicial

Para arrancar el proyecto completo por primera vez con un único comando:

1. **Instalar dependencias de todo el proyecto**:
   ```bash
   npm run install:all
   ```

2. **Configurar el entorno**:
   - Copiar el archivo `.env.example` en la carpeta `backend` a un nuevo archivo `.env`.
   - Modificar la clave secreta o puerto si es necesario.

3. **Iniciar en desarrollo** (Backend + Frontend juntos):
   ```bash
   npm run dev
   ```

El frontend estará listo en: http://localhost:5173
El backend estará listo en: http://localhost:5000

## API Endpoints del Servidor

- **POST** `/api/auth/register` - Crear cuenta
- **POST** `/api/auth/login` - Obtener JWT token
- **GET** `/api/tasks` - Listar tareas del usuario
- **POST** `/api/tasks` - Nueva tarea
- **PUT** `/api/tasks/:id` - Editar o completar tarea
- **DELETE** `/api/tasks/:id` - Borrar tarea
