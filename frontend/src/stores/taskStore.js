import { defineStore } from 'pinia'
import axios from 'axios'

const api = axios.create({
  baseURL: 'http://localhost:5000/api'
})

export const useTaskStore = defineStore('tasks', {
  state: () => ({
    tasks: [],
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    loading: false
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    
    // ordenamos las tareas por prioridad y fecha
    sortedTasks: (state) => {
      const priorityOrder = { high: 1, medium: 2, low: 3 }
      return [...state.tasks].sort((a, b) => {
        // primero por prioridad
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
          return priorityOrder[a.priority] - priorityOrder[b.priority]
        }
        // si tienen la misma prioridad, por fecha de vencimiento
        if (!a.dueDateTime) return 1
        if (!b.dueDateTime) return -1
        return new Date(a.dueDateTime) - new Date(b.dueDateTime)
      })
    },

    pendingTasksCount: (state) => state.tasks.filter(t => !t.completed).length,
    completedTasksCount: (state) => state.tasks.filter(t => !!t.completed).length,
    highPriorityCount: (state) => state.tasks.filter(t => t.priority === 'high' && !t.completed).length
  },

  actions: {
    async register(username, password) {
      await api.post('/auth/register', { username, password })
      // login automatico despues de registrarse
      await this.login(username, password)
    },

    async login(username, password) {
      const { data } = await api.post('/auth/login', { username, password })
      this.token = data.token
      this.user = data.username
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.username))
      await this.fetchTasks()
    },

    logout() {
      this.token = null
      this.user = null
      this.tasks = []
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    },

    async fetchTasks() {
      if (!this.token) return
      this.loading = true
      try {
        const { data } = await api.get('/tasks', {
          headers: { Authorization: `Bearer ${this.token}` }
        })
        this.tasks = data
      } catch (err) {
        if (err.response?.status === 401) this.logout()
        throw err
      } finally {
        this.loading = false
      }
    },

    async addTask(taskData) {
      const { data } = await api.post('/tasks', taskData, {
        headers: { Authorization: `Bearer ${this.token}` }
      })
      this.tasks.push(data)
      return data
    },

    async updateTask(task) {
      const { data } = await api.put(`/tasks/${task.id}`, task, {
        headers: { Authorization: `Bearer ${this.token}` }
      })
      const index = this.tasks.findIndex(t => t.id === task.id)
      if (index !== -1) this.tasks[index] = { ...task }
      return data
    },

    async deleteTask(id) {
      await api.delete(`/tasks/${id}`, {
        headers: { Authorization: `Bearer ${this.token}` }
      })
      this.tasks = this.tasks.filter(t => t.id !== id)
    }
  }
})
