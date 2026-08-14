<script setup>
import { ref, computed } from 'vue'
import { useTaskStore } from '../stores/taskStore'

const store = useTaskStore()
const emit = defineEmits(['created', 'updated'])

// si nos pasan una tarea, es porque estamos editando
const props = defineProps({
  task: { type: Object, default: null }
})

// la fecha arranca en hoy
const today = new Date().toISOString().slice(0, 10)

const title = ref('')
const description = ref('')
const area = ref('') // arranca sin area porque es opcional
const priority = ref('') // vacio para obligar a elegir
const dueDate = ref(today)
const dueTime = ref('09:00')
const saving = ref(false)
const error = ref('')

// si es edicion, precargamos los datos de la tarea
if (props.task) {
  title.value = props.task.title
  description.value = props.task.description || ''
  area.value = props.task.area || ''
  priority.value = props.task.priority || ''
  if (props.task.dueDateTime) {
    const [date, time] = props.task.dueDateTime.split('T')
    dueDate.value = date
    dueTime.value = time ? time.slice(0, 5) : '09:00'
  }
}

const submitText = computed(() => props.task ? 'Guardar cambios' : 'Guardar')

// guarda la tarea y limpia el formulario
const addTask = async () => {
  if (!title.value.trim() || !priority.value) return
  error.value = ''
  saving.value = true

  const payload = {
    title: title.value,
    description: description.value,
    area: area.value,
    priority: priority.value,
    dueDateTime: `${dueDate.value}T${dueTime.value}`
  }

  try {
    if (props.task) {
      await store.updateTask({ ...props.task, ...payload })
      emit('updated')
    } else {
      await store.addTask(payload)
      title.value = ''
      description.value = ''
      area.value = ''
      priority.value = ''
      dueDate.value = today
      dueTime.value = '09:00'
      emit('created')
    }
  } catch (err) {
    error.value = err.response?.data?.error || 'No se pudo guardar, revisa los datos'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form @submit.prevent="addTask" class="bg-white dark:bg-gray-900 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 space-y-4 transition-colors">
    <h3 class="text-lg font-semibold text-gray-800 dark:text-white">{{ props.task ? 'Editar Tarea' : 'Nueva Tarea' }}</h3>

    <div>
      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre de la tarea</label>
      <input v-model="title" type="text" placeholder="Que tenes que hacer?" required
        class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripcion <span class="text-gray-400 dark:text-gray-500">(opcional)</span></label>
      <textarea v-model="description" rows="2" placeholder="Detalles de la tarea"
        class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"></textarea>
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Area <span class="text-gray-400 dark:text-gray-500">(opcional)</span></label>
      <select v-model="area"
        class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition">
        <option value="">Sin area</option>
        <option value="trabajo">Trabajo</option>
        <option value="personal">Personal</option>
        <option value="estudios">Estudios</option>
      </select>
    </div>

    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Horario</label>
        <input v-model="dueTime" type="time"
          class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
      </div>

      <div>
        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha</label>
        <input v-model="dueDate" type="date"
          class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition" />
      </div>
    </div>

    <div>
      <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prioridad</label>
      <select v-model="priority" required
        class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition">
        <option value="" disabled>Elegí una prioridad</option>
        <option value="high">Alta</option>
        <option value="medium">Media</option>
        <option value="low">Baja</option>
      </select>
    </div>

    <p v-if="error" class="text-red-500 text-sm bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-lg">{{ error }}</p>

    <button type="submit" :disabled="saving"
      class="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-lg transition font-medium flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
      <span v-if="saving" class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
      {{ saving ? 'Guardando...' : submitText }}
    </button>
  </form>
</template>
