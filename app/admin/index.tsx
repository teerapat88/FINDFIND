import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';

const { width } = Dimensions.get('window');

interface DashDailyStats {
    date_label: string;
    visitors: number;
    bookings: number;
}

interface DashboardStats {
    restaurants: number;
    bookings_today: number;
    users: number;
    total_revenue: number;
    daily_stats: DashDailyStats[];
    membership: {
        membership_status: string;
        membership_expiry: string;
    } | null;
}

/**
 * Custom Simple Line Chart using Svg to avoid library resolution issues
 */
const CustomChart = ({ data, labels, visitorsData }: { data: number[], labels: string[], visitorsData: number[] }) => {
    const chartHeight = 180;
    const chartWidth = width - 80;
    const padding = 30;
    const maxVal = Math.max(...data, ...visitorsData, 5); // Ensure at least 5 for scale

    // Calculate points for bookings
    const points = data.map((val, i) => {
        const x = (i * (chartWidth / (labels.length - 1))) + padding;
        const y = chartHeight - (val / maxVal * (chartHeight - padding)) - padding;
        return `${x},${y}`;
    }).join(' ');

    // Calculate points for visitors
    const visitorPoints = visitorsData.map((val, i) => {
        const x = (i * (chartWidth / (labels.length - 1))) + padding;
        const y = chartHeight - (val / maxVal * (chartHeight - padding)) - padding;
        return `${x},${y}`;
    }).join(' ');

    return (
        <View style={styles.chartContainer}>
            <Svg height={chartHeight} width={chartWidth + padding * 2}>
                {/* Horizontal Guide Lines */}
                {[0, 0.5, 1].map((p, i) => {
                    const y = chartHeight - (p * (chartHeight - padding)) - padding;
                    return (
                        <Line
                            key={i}
                            x1={padding} y1={y} x2={chartWidth + padding} y2={y}
                            stroke="#F1F5F9" strokeWidth="1"
                        />
                    );
                })}

                {/* Visitor Line (Green) */}
                <Polyline
                    points={visitorPoints}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="3"
                    strokeOpacity="0.3"
                />

                {/* Booking Line (Orange/Premium) */}
                <Polyline
                    points={points}
                    fill="none"
                    stroke="#F5A623"
                    strokeWidth="3"
                />

                {/* Data Points */}
                {data.map((val, i) => {
                    const x = (i * (chartWidth / (labels.length - 1))) + padding;
                    const y = chartHeight - (val / maxVal * (chartHeight - padding)) - padding;
                    return (
                        <Circle key={i} cx={x} cy={y} r="4" fill="#F5A623" stroke="#fff" strokeWidth="2" />
                    );
                })}

                {/* Labels */}
                {labels.map((label, i) => {
                    const x = (i * (chartWidth / (labels.length - 1))) + padding;
                    return (
                        <SvgText
                            key={i}
                            x={x}
                            y={chartHeight - 5}
                            fontSize="10"
                            fill="#94A3B8"
                            textAnchor="middle"
                            fontWeight="bold"
                        >
                            {label}
                        </SvgText>
                    );
                })}
            </Svg>
        </View>
    );
};

export default function AdminDashboard() {
    const { user, logout, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();

    const [stats, setStats] = useState<DashboardStats>({
        restaurants: 0,
        bookings_today: 0,
        users: 0,
        total_revenue: 0,
        daily_stats: [],
        membership: null
    });
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const response = await api.get('/bookings/admin/dashboard-stats');
            setStats(response.data);
        } catch (error) {
            console.error('Error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;

            const isAdmin = user && (user.role === 'admin' || user.role === 'restaurant_admin');
            if (user && !isAdmin) {
                // delay slightly to ensure navigation is ready
                const timer = setTimeout(() => router.replace('/(tabs)'), 0);
                return () => clearTimeout(timer);
            } else if (isAdmin) {
                fetchStats();
            }
        }, [user, authLoading])
    );

    const handleLogout = async () => {
        await logout();
        router.replace('/login');
    };

    const handlePayMembership = async () => {
        if (!user || !user.restaurant_id) return;
        try {
            setLoading(true);
            await api.post('/restaurants/pay-membership', { restaurant_id: user.restaurant_id });
            Alert.alert('สำเร็จ', 'ชำระค่าสมาชิกรายปีสำเร็จแล้ว!');
            fetchStats();
        } catch (error) {
            Alert.alert('ข้อผิดพลาด', 'ไม่สามารถดำเนินการชำระเงินได้');
        } finally {
            setLoading(false);
        }
    };

    if (authLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0EA5E9" />
            </View>
        );
    }

    if (!user || (user.role !== 'admin' && user.role !== 'restaurant_admin')) {
        return null;
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>สวัสดี, {user.username}</Text>
                    <Text style={styles.headerTitle}>สรุปภาพรวมวันนี้</Text>
                </View>
                <TouchableOpacity style={styles.avatar} onPress={handleLogout}>
                    <Text style={styles.avatarText}>{user.username[0].toUpperCase()}</Text>
                    <View style={styles.onlineBadge} />
                </TouchableOpacity>
            </View>

            {/* Stats Cards */}
            <View style={styles.statsRow}>
                <View style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: '#F0F9FF' }]}>
                        <Ionicons name="restaurant" size={20} color="#1E293B" />
                    </View>
                    <Text style={styles.statLabel}>ร้านอาหาร</Text>
                    <Text style={styles.statValue}>{loading ? '...' : stats.restaurants}</Text>
                </View>

                <View style={[styles.statCard, { backgroundColor: '#F0F9FF' }]}>
                    <View style={[styles.statIcon, { backgroundColor: '#FFF7ED' }]}>
                        <Ionicons name="calendar" size={20} color="#F5A623" />
                    </View>
                    <Text style={styles.statLabel}>การจองวันนี้</Text>
                    <Text style={styles.statValue}>{loading ? '...' : stats.bookings_today}</Text>
                </View>

                <View style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: '#DCFCE7' }]}>
                        <Ionicons name="people" size={20} color="#16A34A" />
                    </View>
                    <Text style={styles.statLabel}>{user.role === 'admin' ? 'ผู้ใช้งาน' : 'ลูกค้า'}</Text>
                    <Text style={styles.statValue}>{loading ? '...' : stats.users}</Text>
                </View>
            </View>

            {/* Charts Section */}
            <View style={styles.chartSection}>
                <View style={styles.chartHeader}>
                    <Text style={styles.chartTitle}>สถิติย้อนหลัง 7 วัน</Text>
                    <View style={styles.chartPeriod}>
                        <Text style={styles.chartPeriodText}>สัปดาห์นี้</Text>
                        <Ionicons name="chevron-down" size={14} color="#64748B" />
                    </View>
                </View>

                {stats.daily_stats.length > 0 ? (
                    <CustomChart
                        labels={stats.daily_stats.map(s => s.date_label)}
                        data={stats.daily_stats.map(s => s.bookings)}
                        visitorsData={stats.daily_stats.map(s => s.visitors)}
                    />
                ) : (
                    <View style={styles.emptyChart}>
                        <Text style={styles.emptyChartText}>ยังไม่มีข้อมูลสถิติ</Text>
                    </View>
                )}

                <View style={styles.legendContainer}>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#F5A623' }]} />
                        <Text style={styles.legendText}>การจอง</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#10B981', opacity: 0.5 }]} />
                        <Text style={styles.legendText}>{user?.role === 'admin' ? "ผู้ใช้ใหม่" : "ลูกค้า"}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.menuGrid}>
                <Text style={styles.sectionTitle}>เมนูจัดการ</Text>
                <View style={styles.menuGridContainer}>
                    <MenuTile
                        icon="home-outline"
                        title="ข้อมูลร้าน"
                        color="#0EA5E9"
                        onPress={() => router.push('/admin/restaurants')}
                    />
                    <MenuTile
                        icon="calendar-outline"
                        title="การจอง"
                        color="#8B5CF6"
                        onPress={() => router.push('/admin/bookings')}
                    />
                    {user.role === 'admin' && (
                        <>
                            <MenuTile
                                icon="people-outline"
                                title="ผู้ใช้งาน"
                                color="#10B981"
                                onPress={() => router.push('/admin/users')}
                            />
                            <MenuTile
                                icon="stats-chart-outline"
                                title="สถิติ"
                                color="#F43F5E"
                                onPress={() => router.push('/admin/statistics')}
                            />
                        </>
                    )}
                </View>
            </View>

            {user.role === 'restaurant_admin' && (
                <TouchableOpacity
                    style={[styles.membershipCard, stats.membership?.membership_status === 'active' && styles.membershipActive]}
                    onPress={stats.membership?.membership_status !== 'active' ? handlePayMembership : undefined}
                >
                    <View style={styles.membershipInfo}>
                        <Ionicons
                            name={stats.membership?.membership_status === 'active' ? "ribbon" : "flash"}
                            size={24}
                            color={stats.membership?.membership_status === 'active' ? "#FFD700" : "#F59E0B"}
                        />
                        <View style={{ marginLeft: 12 }}>
                            <Text style={styles.membershipTitle}>
                                {stats.membership?.membership_status === 'active' ? 'Premium Member' : 'Upgrade to Premium'}
                            </Text>
                            <Text style={styles.membershipSubtitle}>
                                {stats.membership?.membership_status === 'active'
                                    ? `Expire: ${new Date(stats.membership.membership_expiry).toLocaleDateString('th-TH')}`
                                    : 'เข้าถึงฟีเจอร์จองโต๊ะและผังร้านแบบเต็มรูปแบบ'}
                            </Text>
                        </View>
                    </View>
                    {stats.membership?.membership_status !== 'active' && <Ionicons name="chevron-forward" size={20} color="#F59E0B" />}
                </TouchableOpacity>
            )}
        </ScrollView>
    );
}

function MenuTile({ icon, title, color, onPress }: { icon: any, title: string, color: string, onPress: () => void }) {
    return (
        <TouchableOpacity style={styles.menuTile} onPress={onPress}>
            <View style={[styles.menuTileIcon, { backgroundColor: color + '15' }]}>
                <Ionicons name={icon} size={24} color={color} />
            </View>
            <Text style={styles.menuTileTitle}>{title}</Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
    scrollContent: { paddingBottom: 40 },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 25,
        paddingBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.02)',
    },
    greeting: { fontSize: 14, color: '#64748B', fontWeight: '500' },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#1E293B', marginTop: 2, letterSpacing: -0.5 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    avatarText: { color: '#64748B', fontWeight: '800', fontSize: 18 },
    onlineBadge: { position: 'absolute', bottom: 2, right: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: '#10B981', borderWidth: 2, borderColor: '#fff' },

    statsRow: { flexDirection: 'row', paddingHorizontal: 20, paddingTop: 20, gap: 12 },
    statCard: { flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 20, elevation: 2, shadowColor: '#94A3B8', shadowOpacity: 0.1, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, borderWidth: 1, borderColor: '#F8FAFC' },
    statIcon: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    statLabel: { fontSize: 12, color: '#64748B', fontWeight: '700', textTransform: 'uppercase' },
    statValue: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginTop: 4, letterSpacing: -0.5 },

    chartSection: { backgroundColor: '#fff', marginHorizontal: 20, marginTop: 20, padding: 20, borderRadius: 24, elevation: 2, shadowColor: '#94A3B8', shadowOpacity: 0.1, shadowRadius: 15, borderWidth: 1, borderColor: '#F8FAFC' },
    chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    chartTitle: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    chartPeriod: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, gap: 4 },
    chartPeriodText: { fontSize: 12, color: '#64748B', fontWeight: '700' },
    chartContainer: { alignItems: 'center', paddingVertical: 10 },
    emptyChart: { height: 150, justifyContent: 'center', alignItems: 'center' },
    emptyChartText: { color: '#94A3B8', fontSize: 14 },
    legendContainer: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 15 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { fontSize: 12, color: '#64748B', fontWeight: '600' },

    menuGrid: { paddingHorizontal: 25, marginTop: 25 },
    sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginBottom: 15, letterSpacing: -0.5 },
    menuGridContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    menuTile: { width: (width - 62) / 2, backgroundColor: '#fff', padding: 16, borderRadius: 20, alignItems: 'center', elevation: 0, shadowColor: '#94A3B8', shadowOpacity: 0.05, shadowRadius: 10, borderWidth: 1, borderColor: '#F8FAFC' },
    menuTileIcon: { width: 50, height: 50, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    menuTileTitle: { fontSize: 15, fontWeight: '700', color: '#1E293B' },

    membershipCard: { marginHorizontal: 25, marginTop: 25, backgroundColor: '#FFF7ED', padding: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#FFEDD5', shadowColor: '#F5A623', shadowOpacity: 0.1, shadowRadius: 10 },
    membershipActive: { backgroundColor: '#F8FAFC', borderColor: '#E2E8F0', shadowOpacity: 0 },
    membershipInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    membershipTitle: { fontSize: 16, fontWeight: '800', color: '#C2410C' },
    membershipSubtitle: { fontSize: 12, color: '#EA580C', marginTop: 2 },
    deniedContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
});
