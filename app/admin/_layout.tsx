import { AuthContext } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { Slot, usePathname, useRouter } from 'expo-router';
import React, { useContext } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminLayout() {
    const { user, logout } = useContext(AuthContext);
    const router = useRouter();
    const pathname = usePathname();

    const menuItems = [
        { id: 'dashboard', title: 'แดชบอร์ด', icon: 'grid-outline', path: '/admin' },
        { id: 'restaurants', title: 'จัดการร้านค้า', icon: 'restaurant-outline', path: '/admin/restaurants' },
        { id: 'bookings', title: 'รายการจอง', icon: 'calendar-outline', path: '/admin/bookings' },
        { id: 'users', title: 'ผู้ใช้งาน', icon: 'people-outline', path: '/admin/users', adminOnly: true },
        { id: 'partners', title: 'อนุมัติพาร์ทเนอร์', icon: 'checkmark-circle-outline', path: '/admin/partners', adminOnly: true },
        { id: 'revenue', title: 'รายได้ระบบ', icon: 'wallet-outline', path: '/admin/system-revenue', adminOnly: true },
    ];

    const handleLogout = async () => {
        await logout();
        router.replace('/login');
    };

    if (Platform.OS !== 'web') {
        return <Slot />;
    }

    return (
        <View style={styles.container}>
            {/* Sidebar */}
            <View style={styles.sidebar}>
                <View style={styles.logoContainer}>
                    <View style={styles.logoCircle}>
                        <Ionicons name="flash" size={24} color="#F5A623" />
                    </View>
                    <View>
                        <Text style={styles.logoText}>FIND FIND</Text>
                        <Text style={styles.logoSubtext}>Admin Panel</Text>
                    </View>
                </View>

                <View style={styles.navContainer}>
                    {menuItems.map((item) => {
                        if (item.adminOnly && user?.role !== 'admin') return null;

                        const isActive = pathname === item.path || (item.path !== '/admin' && pathname.startsWith(item.path));

                        return (
                            <TouchableOpacity
                                key={item.id}
                                style={[styles.navItem, isActive && styles.navItemActive]}
                                onPress={() => router.push(item.path as any)}
                            >
                                <Ionicons
                                    name={isActive ? (item.icon.replace('-outline', '') as any) : (item.icon as any)}
                                    size={20}
                                    color={isActive ? '#EA580C' : '#94A3B8'}
                                />
                                <Text style={[styles.navText, isActive && styles.navTextActive]}>
                                    {item.title}
                                </Text>
                                {isActive && <View style={styles.activeIndicator} />}
                            </TouchableOpacity>
                        );
                    })}
                </View>

                <View style={styles.sidebarFooter}>
                    <View style={styles.userInfo}>
                        <View style={styles.userAvatar}>
                            <Text style={styles.avatarText}>{user?.username?.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.userName} numberOfLines={1}>{user?.username}</Text>
                            <Text style={styles.userRole}>{user?.role === 'admin' ? 'System Admin' : 'Shop Admin'}</Text>
                        </View>
                    </View>
                    <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                        <Ionicons name="log-out-outline" size={20} color="#F43F5E" />
                        <Text style={styles.logoutBtnText}>ออกจากระบบ</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* Main Content */}
            <View style={styles.mainContent}>
                <Slot />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#F8F9FA',
    },
    sidebar: {
        width: 280,
        backgroundColor: '#FFFFFF',
        paddingVertical: 32,
        paddingHorizontal: 20,
        borderRightWidth: 1,
        borderRightColor: 'rgba(0,0,0,0.04)',
        elevation: 0,
        shadowColor: '#000',
        shadowOffset: { width: 4, height: 0 },
        shadowOpacity: 0.02,
        shadowRadius: 20,
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 50,
        paddingHorizontal: 10,
        gap: 12,
    },
    logoCircle: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: '#1E293B',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#F5A623',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 5,
    },
    logoText: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1E293B',
        letterSpacing: 0.5,
        fontFamily: Platform.OS === 'ios' ? 'Gill Sans' : 'sans-serif',
    },
    logoSubtext: {
        fontSize: 10,
        color: '#94A3B8',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 1.5,
        marginTop: 2,
    },
    navContainer: {
        flex: 1,
    },
    navItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 16,
        marginBottom: 8,
        position: 'relative',
    },
    navItemActive: {
        backgroundColor: '#FFF7ED', // Very light orange
    },
    navText: {
        marginLeft: 14,
        fontSize: 15,
        color: '#64748B',
        fontWeight: '500',
    },
    navTextActive: {
        color: '#EA580C', // Dark Orange
        fontWeight: '700',
    },
    activeIndicator: {
        position: 'absolute',
        right: 0,
        width: 4,
        height: 24,
        backgroundColor: '#F5A623', // Orange
        borderTopLeftRadius: 4,
        borderBottomLeftRadius: 4,
    },
    sidebarFooter: {
        marginTop: 20,
        paddingTop: 24,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0,0,0,0.04)',
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        paddingHorizontal: 10,
        gap: 12,
    },
    userAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F1F5F9',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
    },
    avatarText: {
        color: '#64748B',
        fontWeight: 'bold',
        fontSize: 16,
    },
    userName: {
        color: '#1E293B',
        fontSize: 14,
        fontWeight: '700',
    },
    userRole: {
        color: '#94A3B8',
        fontSize: 11,
        fontWeight: '500',
        marginTop: 2,
    },
    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: '#FEF2F2',
        borderWidth: 1,
        borderColor: '#FFE4E6',
    },
    logoutBtnText: {
        marginLeft: 8,
        color: '#E11D48',
        fontWeight: '600',
        fontSize: 13,
    },
    mainContent: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
});
