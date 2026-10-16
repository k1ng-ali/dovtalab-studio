import { createApp } from 'vue'
import { createPinia } from "pinia";
import '@fontsource/onest/400.css'
import '@fontsource/onest/500.css'
import '@fontsource/onest/600.css'
import '@fontsource/onest/700.css'
import '@fontsource/onest/800.css'
import './style.css'
import './shared/styles/design.css'
import App from './App.vue'
import router from "./app/router"

const app = createApp(App)
app.use(createPinia())
app.use(router)

app.mount('#app')
