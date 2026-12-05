import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'nprogress/nprogress.css'
import './style.css'
import App from './App.vue'
import router from './router'
import { toastDirective } from './directives/Toast'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.directive('toast', toastDirective)

app.mount('#app')
