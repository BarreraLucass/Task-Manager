<script setup>
import { ref, onMounted, computed } from 'vue'
import { useTaskStore } from '../stores/taskStore'
import { useRouter } from 'vue-router'
import TaskForm from '../components/TaskForm.vue'
import ThemeToggle from '../components/ThemeToggle.vue'

const store = useTaskStore()
const router = useRouter()

onMounted(() => {
  store.fetchTasks().catch(() => {})
})

const searchQuery = ref('')
const filterStats = ref('') // filtra desde las tarjetas
const showForm = ref(false)
const showCompleted = ref(false)
const editingTask = ref(null) // tarea que se esta editando
const taskToDelete = ref(null) // tarea esperando confirmacion para borrar
const toast = ref(null) // mensaje que aparece arriba a la derecha
const timeFilter = ref('all') // filtro de hora: all, morning, afternoon, evening

// los rangos de hora del filtro
const timeFilters = [
  { value: 'all', label: 'Todas' },
  { value: 'morning', label: 'Mañana' },
  { value: 'afternoon', label: 'Tarde' },
  { value: 'evening', label: 'Noche' }
]

// muestra un toast por un ratito y lo saca solo
const showToast = (type, message) => {
  toast.value = { type, message }
  setTimeout(() => { toast.value = null }, 3000)
}

const priorityColors = {
  high: { badge: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400', label: 'Alta' },
  medium: { badge: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-400', label: 'Media' },
  low: { badge: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400', label: 'Baja' }
}

const priorityLabel = (p) => priorityColors[p]?.label || p

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  const date = d.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  return `${date} ${time}`
}

const isOverdue = (task) => {
  if (!task.dueDateTime || task.completed) return false
  return new Date(task.dueDateTime) < new Date()
}

// en que franja horaria cae la tarea
const getTimeBand = (task) => {
  if (!task.dueDateTime) return 'all'
  const h = new Date(task.dueDateTime).getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}

const timeBandLabel = (band) => timeFilters.find(t => t.value === band)?.label || ''

// si hay algun filtro activo (busqueda, prioridad o hora)
const hasActiveFilters = computed(() =>
  searchQuery.value.trim() !== '' || filterStats.value !== '' || timeFilter.value !== 'all'
)

// las pendientes se muestran en la lista principal
const pendingTasks = computed(() => {
  return store.sortedTasks.filter(task => !task.completed).filter(task => {
    const q = searchQuery.value.trim().toLowerCase()
    const matchSearch = !q ||
      task.title.toLowerCase().includes(q) ||
      (task.description && task.description.toLowerCase().includes(q)) ||
      (task.area && task.area.toLowerCase().includes(q))
    let matchStats = true
    if (filterStats.value === 'high') matchStats = task.priority === 'high'
    let matchTime = true
    if (timeFilter.value !== 'all') matchTime = getTimeBand(task) === timeFilter.value
    return matchSearch && matchStats && matchTime
  })
})

// las completadas van a su propia vista
const completedTasks = computed(() => {
  return store.sortedTasks.filter(task => task.completed)
})

const completeTask = async (task) => {
  try {
    await store.updateTask({ ...task, completed: 1 })
    showToast('success', 'Tarea completada')
  } catch (err) {
    showToast('error', 'No se pudo completar la tarea')
  }
}

const confirmDelete = (task) => {
  taskToDelete.value = task
}

const cancelDelete = () => {
  taskToDelete.value = null
}

const deleteTask = async () => {
  if (!taskToDelete.value) return
  const id = taskToDelete.value.id
  try {
    await store.deleteTask(id)
    showToast('success', 'Tarea borrada')
  } catch (err) {
    showToast('error', 'No se pudo borrar la tarea')
  }
  taskToDelete.value = null
}

// arranca a editar una tarea, cerrando el formulario de crear
const startEdit = (task) => {
  showForm.value = false
  editingTask.value = task
}

const cancelEdit = () => {
  editingTask.value = null
}

const onCreated = () => {
  showForm.value = false
  showToast('success', 'Tarea creada')
}

const onUpdated = () => {
  editingTask.value = null
  showToast('success', 'Cambios guardados')
}

// las tarjetas de arriba eligen que mostrar
const filterPending = () => {
  showCompleted.value = false
  filterStats.value = filterStats.value === 'pending' ? '' : 'pending'
}

const filterHigh = () => {
  showCompleted.value = false
  filterStats.value = filterStats.value === 'high' ? '' : 'high'
}

const toggleCompletedView = () => {
  showCompleted.value = !showCompleted.value
  filterStats.value = ''
}

const logout = () => {
  store.logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors">
    <header class="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-10 transition-colors">
      <div class="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
        <div class="flex items-center gap-3">
          <div class="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-600 text-white font-bold">T</div>
          <div>
            <h1 class="font-bold text-gray-900 dark:text-white leading-tight">Mis Tareas</h1>
            <p class="text-xs text-gray-500 dark:text-gray-400">Hola, {{ store.user }}</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <ThemeToggle />
          <button @click="logout" class="text-red-500 dark:text-red-400 hover:text-red-700 text-sm font-medium transition">
            Salir
          </button>
        </div>
      </div>
    </header>

    <main class="max-w-4xl mx-auto px-4 py-8">

      <!-- tarjetas de estadisticas, tambien sirven para filtrar -->
      <div class="grid grid-cols-3 gap-4 mb-8">
        <button
          @click="filterPending()"
          :class="['p-5 rounded-2xl shadow-sm border-2 transition cursor-pointer text-center',
                   filterStats === 'pending' && !showCompleted ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900']"
        >
          <p class="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{{ store.pendingTasksCount }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Pendientes</p>
        </button>

        <button
          @click="toggleCompletedView()"
          :class="['p-5 rounded-2xl shadow-sm border-2 transition cursor-pointer text-center',
                   showCompleted ? 'border-green-500 bg-green-50 dark:bg-green-950/40' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900']"
        >
          <p class="text-3xl font-bold text-green-600 dark:text-green-400">{{ store.completedTasksCount }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Completadas</p>
        </button>

        <button
          @click="filterHigh()"
          :class="['p-5 rounded-2xl shadow-sm border-2 transition cursor-pointer text-center',
                   filterStats === 'high' && !showCompleted ? 'border-red-500 bg-red-50 dark:bg-red-950/40' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900']"
        >
          <p class="text-3xl font-bold text-red-600 dark:text-red-400">{{ store.highPriorityCount }}</p>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Alta Prioridad</p>
        </button>
      </div>

      <!-- vista de completadas -->
      <template v-if="showCompleted">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-gray-800 dark:text-white">Tareas Completadas</h2>
          <button @click="toggleCompletedView()" class="text-sm text-gray-500 dark:text-gray-400 hover:underline">Volver a pendientes</button>
        </div>
        <div v-if="completedTasks.length === 0" class="text-center py-16 text-gray-400 dark:text-gray-500">
          <p class="text-4xl mb-3">✅</p>
          <p>Todavía no completaste ninguna tarea.</p>
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="task in completedTasks"
            :key="task.id"
            class="p-4 rounded-2xl border-2 border-green-100 dark:border-green-900/50 bg-green-50/50 dark:bg-green-950/20 flex items-start gap-4 transition"
          >
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1">
                <span class="text-xs px-2 py-0.5 rounded-full bg-green-200 text-green-700 dark:bg-green-900 dark:text-green-300 font-medium">Lista</span>
                <span v-if="task.area" class="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">{{ task.area }}</span>
              </div>
              <h4 class="font-semibold text-gray-500 dark:text-gray-400 line-through">{{ task.title }}</h4>
              <p v-if="task.description" class="text-sm text-gray-400 dark:text-gray-500 mt-1">{{ task.description }}</p>
              <p v-if="task.dueDateTime" class="text-xs text-gray-400 dark:text-gray-500 mt-1">Fecha: {{ formatDate(task.dueDateTime) }}</p>
            </div>
            <button @click="confirmDelete(task)" class="text-red-400 hover:text-red-600 text-xs font-medium shrink-0 transition">Borrar</button>
          </div>
        </div>
      </template>

      <!-- vista de pendientes -->
      <template v-else>
        <!-- buscador y boton -->
        <div class="mb-6 space-y-3">
          <input v-model="searchQuery" type="text" placeholder="Buscar tarea..."
            class="w-full px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />

          <!-- filtro de hora -->
          <div class="flex flex-wrap items-center gap-2">
            <button
              v-for="f in timeFilters"
              :key="f.value"
              @click="timeFilter = f.value"
              :class="['px-3 py-1.5 rounded-full text-xs font-medium border transition',
                       timeFilter === f.value
                         ? 'bg-indigo-600 text-white border-indigo-600'
                         : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-indigo-400']"
            >
              {{ f.label }}
            </button>
            <button @click="showForm = !showForm"
              class="ml-auto bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2 rounded-lg transition text-sm font-medium">
              {{ showForm ? 'Cancelar' : '+ Nueva Tarea' }}
            </button>
          </div>
        </div>

        <!-- formulario de crear -->
        <div v-if="showForm" class="mb-6">
          <TaskForm @created="onCreated" />
        </div>

        <!-- formulario de editar -->
        <div v-if="editingTask" class="mb-6">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-sm font-semibold text-gray-500 dark:text-gray-400">Editando tarea</h2>
            <button @click="cancelEdit" class="text-sm text-gray-500 dark:text-gray-400 hover:underline">Cancelar</button>
          </div>
          <TaskForm :task="editingTask" @updated="onUpdated" />
        </div>

        <!-- lista de pendientes -->
        <div v-if="store.loading" class="text-center py-16 text-gray-400 dark:text-gray-500">
          <p class="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></p>
          <p>Cargando tus tareas...</p>
        </div>
        <div v-else-if="pendingTasks.length === 0" class="text-center py-16 text-gray-400 dark:text-gray-500">
          <p class="text-4xl mb-3">{{ hasActiveFilters ? '🔍' : '📝' }}</p>
          <p v-if="hasActiveFilters">No se encontraron tareas con ese filtro.</p>
          <p v-else>No hay tareas pendientes. Tocá "+ Nueva Tarea" para arrancar.</p>
        </div>
        <div v-else class="space-y-3">
          <div
            v-for="task in pendingTasks"
            :key="task.id"
            :class="['p-4 rounded-2xl border-2 flex items-start gap-4 transition',
                     isOverdue(task) ? 'border-red-300 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20' : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900']"
          >
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-1 flex-wrap">
                <span :class="[priorityColors[task.priority]?.badge, 'text-xs px-2 py-0.5 rounded-full font-medium']">
                  {{ priorityLabel(task.priority) }}
                </span>
                <span v-if="task.area" class="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">{{ task.area }}</span>
                <span v-if="isOverdue(task)" class="text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 font-medium">Vencida</span>
              </div>

              <h4 class="font-semibold text-gray-900 dark:text-white mt-1">{{ task.title }}</h4>
              <p v-if="task.description" class="text-sm text-gray-500 dark:text-gray-400 mt-1">{{ task.description }}</p>
              <p v-if="task.dueDateTime" class="text-xs text-gray-400 dark:text-gray-500 mt-1">📅 {{ formatDate(task.dueDateTime) }} · {{ timeBandLabel(getTimeBand(task)) }}</p>
            </div>

            <div class="flex flex-col gap-2 shrink-0">
              <button @click="completeTask(task)" class="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg transition font-medium">
                Completada
              </button>
              <button @click="startEdit(task)" class="bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900 text-sm px-4 py-2 rounded-lg transition font-medium">
                Editar
              </button>
              <button @click="confirmDelete(task)" class="text-red-400 hover:text-red-600 text-xs font-medium transition">Borrar</button>
            </div>
          </div>
        </div>
      </template>
    </main>

    <!-- toast de aviso -->
    <transition name="toast">
      <div v-if="toast"
        class="fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition"
        :class="toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
        {{ toast.message }}
      </div>
    </transition>

    <!-- modal de confirmacion para borrar -->
    <transition name="fade">
      <div v-if="taskToDelete" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50" @click.self="cancelDelete">
        <div class="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 max-w-sm w-full mx-4">
          <h3 class="text-lg font-semibold text-gray-800 dark:text-white mb-2">¿Borrar tarea?</h3>
          <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">
            Vas a borrar <span class="font-semibold text-gray-700 dark:text-gray-200">"{{ taskToDelete.title }}"</span>. Esto no se puede deshacer.
          </p>
          <div class="flex justify-end gap-3">
            <button @click="cancelDelete" class="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition">
              Cancelar
            </button>
            <button @click="deleteTask" class="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm text-white font-medium transition">
              Borrar
            </button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.toast-enter-active, .toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from, .toast-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
