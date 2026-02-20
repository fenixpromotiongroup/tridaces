import { io } from 'socket.io-client';

// Динамически берем IP компьютера (например, 10.255.200.104), 
// к которому подключился телефон, и стучимся на порт 5000
const URL = `http://${window.location.hostname}:5000`;

export const socket = io(URL, {
    transports: ['websocket'],
    autoConnect: true
});
