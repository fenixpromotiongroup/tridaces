import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Точка со слешем (./) обязательна!
import MainPlayer from './MainPlayer';
import MobileClient from './MobileClient';
import AdminPanel from './AdminPanel'; 
import AdminDashboard from './AdminDashboard';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Главный экран плеера с анимациями */}
        <Route path="/main" element={<MainPlayer />} />
        
        {/* Экран для мобильных устройств (голосовалка / пульт) */}
        <Route path="/" element={<MobileClient />} />

        {/* СЕКРЕТНАЯ АДМИНКА */}
        <Route path="/admin" element={<AdminPanel />} /> {/* <-- 2. Добавили маршрут для админки */}
        
         <Route path="/management" element={<AdminDashboard />} />
        
        {/* Если ввели неизвестный адрес (например /qwerty) - кидаем на пульт */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
