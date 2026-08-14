<script setup>
import { useThemeStore } from '../stores/themeStore'

const theme = useThemeStore()
</script>

<template>
  <button
    @click="theme.toggle()"
    class="p-2 rounded-lg transition border dark:border-gray-700 dark:bg-gray-800 bg-gray-100 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
    :title="theme.dark ? 'Cambiar a claro' : 'Cambiar a oscuro'"
  >
    <span v-if="theme.dark">Claro</span>
    <span v-else>Oscuro</span>
  </button>
</template>
