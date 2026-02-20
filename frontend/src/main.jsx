import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  // Убираем <React.StrictMode>, чтобы избежать двойного рендера аудио-контекста при разработке
  <App />
)
