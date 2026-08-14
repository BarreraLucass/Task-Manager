<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTaskStore } from '../stores/taskStore'
import ThemeToggle from '../components/ThemeToggle.vue'

const router = useRouter()
const store = useTaskStore()

const username = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const handleRegister = async () => {
  error.value = ''
  loading.value = true
  try {
    await store.register(username.value, password.value)
    router.push('/')
  } catch (err) {
    error.value = err.response?.data?.error || 'No pudimos registrarte, fijate los datos.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-950 px-4 transition-colors">
    <div class="absolute top-4 right-4">
      <ThemeToggle />
    </div>

    <div class="max-w-md w-full bg-white dark:bg-gray-900 p-8 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800">
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white text-2xl mb-4 font-bold">T</div>
        <h2 class="text-2xl font-bold text-gray-900 dark:text-white">Crear Cuenta</h2>
        <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">Empezá a organizar tus tareas.</p>
      </div>

      <form @submit.prevent="handleRegister" class="space-y-5">
        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Usuario</label>
          <input v-model="username" type="text" required :disabled="loading" autocomplete="username"
            class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition disabled:opacity-50" />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Contraseña</label>
          <input v-model="password" type="password" required :disabled="loading" autocomplete="new-password"
            class="w-full px-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition disabled:opacity-50" />
        </div>

        <p v-if="error" class="text-red-500 text-sm bg-red-50 dark:bg-red-950/50 px-3 py-2 rounded-lg">{{ error }}</p>

        <button type="submit" :disabled="loading"
          class="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-lg transition font-medium flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed">
          <span v-if="loading" class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          {{ loading ? 'Creando cuenta...' : 'Crear Cuenta' }}
        </button>
      </form>

      <p class="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
        ¿Ya tenés cuenta?
        <router-link to="/login" class="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">Entrá acá</router-link>
      </p>
    </div>
  </div>
</template>
