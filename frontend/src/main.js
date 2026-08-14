import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import { useThemeStore } from './stores/themeStore'

const app = createApp(App)
app.use(createPinia())

// aplica el tema guardado apenas arranca la app para que no parpadee
const theme = useThemeStore()
theme.apply()

app.use(router)
app.mount('#app')
