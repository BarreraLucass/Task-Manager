import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  // si ya eligio tema antes, lo respetamos. si no, vamos a oscuro de entrada
  const saved = localStorage.getItem('theme')
  const dark = ref(saved ? saved === 'dark' : true)

  // aplica la clase dark en el html para que tailwind la tome
  const apply = () => {
    if (dark.value) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('theme', dark.value ? 'dark' : 'light')
  }

  // cambia entre claro y oscuro
  const toggle = () => {
    dark.value = !dark.value
    apply()
  }

  return { dark, toggle, apply }
})
