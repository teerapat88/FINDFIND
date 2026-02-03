import React, { createContext, useEffect, useState } from 'react';
import api from '../services/api';
import { storage } from '../services/storage';

export const AuthContext = createContext<any>(null);

export const AuthProvider = ({ children }: any) => {
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStorageData();

        // เพิ่ม Interceptor พิเศษภายใน Context เพื่อจัดการสถานะ User เมื่อเกิด Error 401
        const interceptor = api.interceptors.response.use(
            (response) => response,
            async (error) => {
                if (error.response && error.response.status === 401) {
                    console.log('🔄 AuthProvider: ตรวจพบ 401, ล้างสถานะผู้ใช้...');
                    setUser(null);
                }
                return Promise.reject(error);
            }
        );

        return () => {
            api.interceptors.response.eject(interceptor);
        };
    }, []);

    const loadStorageData = async () => {
        try {
            const userStr = await storage.getItem('user');
            const token = await storage.getItem('token');

            if (userStr) {
                const storedUser = JSON.parse(userStr);
                setUser(storedUser);

                // ถือโอกาสเช็คข้อมูลจริงจาก Server ทุกครั้งที่โหลดแอปใหม่
                // เพื่อให้ข้อมูล Profile (รูปภาพ, ชื่อ) ซิงค์ข้ามอุปกรณ์ได้ทันที
                if (token) {
                    checkAuth();
                }
            }
        } catch (e) {
            console.error('Error loading storage data:', e);
        } finally {
            setLoading(false);
        }
    };

    const checkAuth = async () => {
        try {
            const response = await api.get('/auth/me'); // ดึงข้อมูลตัวเองจาก Token
            if (response.data.user) {
                const latestUser = response.data.user;
                // อัปเดตข้อมูลล่าสุดลง State และ Storage
                setUser(latestUser);
                await storage.setItem('user', JSON.stringify(latestUser));
                console.log('✅ AuthContext: Syncing latest user data from server');
            }
        } catch (error) {
            console.log('❌ AuthContext: Sync failed or token expired');
        }
    };

    const login = async (email: string, password: string) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const userData = response.data.user;
            const token = response.data.token;

            setUser(userData);
            await storage.setItem('user', JSON.stringify(userData));
            await storage.setItem('token', token);

            return { success: true, user: userData };
        } catch (error: any) {
            console.error('Login error:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'Login failed'
            };
        }
    };

    const logout = async () => {
        setUser(null);
        await storage.deleteItem('user');
        await storage.deleteItem('token');
    };

    const refreshUserProfile = async (updatedUser: any) => {
        setUser(updatedUser);
        await storage.setItem('user', JSON.stringify(updatedUser));
    };

    const registerShopAdmin = async (data: any) => {
        try {
            const response = await api.post('/auth/register-shop-admin', data);
            return { success: true, message: response.data.message };
        } catch (error: any) {
            console.error('Register Shop Admin error:', error);
            return {
                success: false,
                message: error.response?.data?.message || 'การลงทะเบียนล้มเหลว'
            };
        }
    };

    return (
        <AuthContext.Provider value={{ user, setUser, login, logout, refreshUserProfile, registerShopAdmin, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
