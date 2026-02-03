import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { storage } from './storage';

/**
 * URL ของ Backend API
 */
const getBaseUrl = () => {
    // Current machine IP (replace with yours if it changes)
    const DEV_IP = '192.168.1.37';

    if (Platform.OS === 'web') {
        // If on web, use current browser hostname to allow other devices to connect
        if (typeof window !== 'undefined') {
            return `http://${window.location.hostname}:3001`;
        }
        return `http://localhost:3001`;
    }

    if (Platform.OS === 'android') {
        // Use local IP if not on emulator
        return `http://${DEV_IP}:3001`;
    }

    const debuggerHost = Constants.expoConfig?.hostUri;
    if (debuggerHost) {
        const ip = debuggerHost.split(':').shift();
        return `http://${ip}:3001`;
    }

    return `http://${DEV_IP}:3001`;
};

export const BASE_URL = getBaseUrl();
const API_URL = `${BASE_URL}/api`;

const api = axios.create({
    baseURL: API_URL,
    timeout: 10000,
});

api.interceptors.request.use(async (config) => {
    try {
        const token = await storage.getItem('token');
        if (token) {
            // ส่ง Token ไปใน Header ทุกครั้งที่มีการเรียก API
            if (config.headers) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            console.log(`📤 Sending Request: ${config.method?.toUpperCase()} ${config.url} (Token: ${token.substring(0, 10)}...)`);
        } else {
            console.log(`📤 Sending Request: ${config.method?.toUpperCase()} ${config.url} (No Token)`);
        }
    } catch (e) {
        console.error('Error getting token from storage:', e);
    }
    return config;
});

api.interceptors.response.use(
    (response) => {
        console.log(`📥 Response Received: ${response.status} from ${response.config.url}`);
        return response;
    },
    async (error) => {
        if (!error.response) {
            console.error('🌐 Network Error: โปรดตรวจสอบว่า Backend รันอยู่');
        } else if (error.response.status === 401) {
            console.warn(`🔑 401 Unauthorized from ${error.config.url}: กำลังล้างข้อมูลเซสชัน...`);

            // ล้างข้อมูลเฉพาะเมื่อมี Error 401 จริงๆ (Token หมดอายุ)
            await storage.deleteItem('token');
            await storage.deleteItem('user');

            // หมายเหตุ: หน้าจอจะทำการ Redirect ไปหน้า Login เมื่อตรวจพบว่า user=null ใน context
        }
        return Promise.reject(error);
    }
);

export default api;
