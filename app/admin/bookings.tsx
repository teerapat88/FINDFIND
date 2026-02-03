import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

interface Booking {
    id: number;
    user_name: string;
    user_email?: string;
    user_phone?: string;
    restaurant_name: string;
    reserve_date: string;
    reserve_time: string;
    people_count: number;
    status: string;
    table_type: string;
    cancellation_reason?: string;
    coupon_code?: string;
    discount_amount?: number;
}

export default function AdminBookings() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            const isAdmin = user && (user.role === 'admin' || user.role === 'restaurant_admin');
            if (!user || !isAdmin) {
                router.replace('/admin');
                return;
            }
            fetchBookings();
        }, [user, authLoading])
    );

    const fetchBookings = async () => {
        try {
            setLoading(true);
            const response = await api.get('/bookings');
            setBookings(response.data);
        } catch (error: any) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStatus = async (id: number, status: string) => {
        Alert.alert(
            'ยืนยันรายการ',
            `คุณต้องการ${status === 'confirmed' ? 'ยืนยัน' : 'ยกเลิก'}การจองนี้หรือไม่?`,
            [
                { text: 'ยกเลิก', style: 'cancel' },
                {
                    text: 'ตกลง',
                    onPress: async () => {
                        try {
                            await api.put(`/bookings/${id}/status`, { status });
                            fetchBookings();
                        } catch (error: any) {
                            Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถอัปเดตสถานะได้');
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: Booking }) => (
        <View style={styles.bookingCard}>
            <View style={styles.bookingHeader}>
                <View style={styles.userSection}>
                    <View style={styles.userIcon}>
                        <Text style={styles.userInitial}>{item.user_name[0].toUpperCase()}</Text>
                    </View>
                    <View>
                        <Text style={styles.userName}>{item.user_name}</Text>
                        <Text style={styles.bookingId}>#BK-{item.id.toString().padStart(4, '0')}</Text>
                    </View>
                </View>
                <View style={[styles.statusBadge,
                item.status === 'confirmed' ? styles.statusConfirmed :
                    item.status === 'cancelled' ? styles.statusCancelled :
                        styles.statusPending
                ]}>
                    <Text style={[styles.statusText,
                    item.status === 'confirmed' ? styles.textConfirmed :
                        item.status === 'cancelled' ? styles.textCancelled :
                            styles.textPending
                    ]}>
                        {item.status === 'confirmed' ? 'สำเร็จ' : item.status === 'cancelled' ? 'ยกเลิก' : 'รอรับงาน'}
                    </Text>
                </View>
            </View>

            <View style={styles.bookingDetails}>
                <View style={styles.infoGrid}>
                    <View style={styles.infoBox}>
                        <Ionicons name="restaurant-outline" size={16} color="#64748B" />
                        <Text style={styles.infoLabel}>{item.restaurant_name}</Text>
                    </View>
                    <View style={styles.infoBox}>
                        <Ionicons name="people-outline" size={16} color="#64748B" />
                        <Text style={styles.infoLabel}>{item.people_count} ท่าน ({item.table_type})</Text>
                    </View>
                    <View style={styles.infoBox}>
                        <Ionicons name="calendar-outline" size={16} color="#F5A623" />
                        <Text style={[styles.infoLabel, { color: '#EA580C', fontWeight: '700' }]}>
                            {new Date(item.reserve_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })} • {item.reserve_time.slice(0, 5)} น.
                        </Text>
                    </View>
                </View>

                {item.user_phone && (
                    <View style={styles.contactRow}>
                        <Ionicons name="call-outline" size={14} color="#64748B" />
                        <Text style={styles.contactText}>{item.user_phone}</Text>
                    </View>
                )}

                {item.discount_amount !== undefined && item.discount_amount > 0 && (
                    <View style={styles.couponBadge}>
                        <Ionicons name="pricetag" size={14} color="#10B981" />
                        <Text style={styles.couponText}>ส่วนลด ฿{item.discount_amount} ({item.coupon_code})</Text>
                    </View>
                )}
            </View>

            {item.status === 'pending' && (
                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={styles.cancelAction}
                        onPress={() => handleUpdateStatus(item.id, 'cancelled')}
                    >
                        <Text style={styles.cancelActionText}>ปฏิเสธ</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.confirmAction}
                        onPress={() => handleUpdateStatus(item.id, 'confirmed')}
                    >
                        <Text style={styles.confirmActionText}>ยืนยันการจอง</Text>
                    </TouchableOpacity>
                </View>
            )}

            {item.status === 'confirmed' && (
                <View style={styles.actionRow}>
                    <TouchableOpacity
                        style={[styles.cancelAction, { flex: 1 }]}
                        onPress={() => handleUpdateStatus(item.id, 'cancelled')}
                    >
                        <Text style={styles.cancelActionText}>ยกเลิกภายหลัง</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    if (authLoading || (loading && bookings.length === 0)) {
        return (
            <View style={styles.loadingView}>
                <ActivityIndicator size="large" color="#0EA5E9" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>รายการจองโต๊ะ</Text>
                    <Text style={styles.headerSubtitle}>ตรวจสอบและสถานะการจองทั้งหมด</Text>
                </View>
                <TouchableOpacity style={styles.refreshBtn} onPress={fetchBookings}>
                    <Ionicons name="refresh" size={24} color="#F5A623" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={bookings}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContainer}
                numColumns={Platform.OS === 'web' ? (width > 1200 ? 3 : 2) : 1}
                key={Platform.OS === 'web' ? (width > 1200 ? 'bk-3' : 'bk-2') : 'bk-1'}
                ListEmptyComponent={
                    <View style={styles.emptyView}>
                        <Ionicons name="calendar-outline" size={60} color="#CBD5E1" />
                        <Text style={styles.emptyText}>ยังไม่มีรายการจองในขณะนี้</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' },
    loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    header: { padding: 30, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#1E293B', letterSpacing: -0.5 },
    headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 4, fontWeight: '500' },
    refreshBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#FFEDD5' },

    listContainer: { padding: 20 },
    bookingCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 20, elevation: 2, shadowColor: '#94A3B8', shadowOpacity: 0.1, shadowRadius: 15, shadowOffset: { width: 0, height: 4 }, flex: 1, margin: 10, borderWidth: 1, borderColor: '#F8FAFC' },
    bookingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    userSection: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    userIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#F1F5F9' },
    userInitial: { fontSize: 18, fontWeight: '800', color: '#64748B' },
    userName: { fontSize: 16, fontWeight: '800', color: '#1E293B' },
    bookingId: { fontSize: 12, color: '#94A3B8', marginTop: 2, fontWeight: '600' },
    statusBadge: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10 },
    statusPending: { backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FFEDD5' },
    statusConfirmed: { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#D1FAE5' },
    statusCancelled: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FEE2E2' },
    statusText: { fontSize: 11, fontWeight: '800' },
    textPending: { color: '#EA580C' },
    textConfirmed: { color: '#059669' },
    textCancelled: { color: '#E11D48' },

    bookingDetails: { marginBottom: 20 },
    infoGrid: { gap: 10 },
    infoBox: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    infoLabel: { fontSize: 14, color: '#334155', fontWeight: '600' },
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 15, opacity: 0.8 },
    contactText: { fontSize: 13, color: '#64748B', fontWeight: '600' },
    couponBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0FDF4', alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, marginTop: 15, borderWidth: 1, borderColor: '#DCFCE7' },
    couponText: { fontSize: 12, color: '#15803D', fontWeight: '700' },

    actionRow: { flexDirection: 'row', gap: 12, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#F8FAFC' },
    cancelAction: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: 14, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#F1F5F9' },
    cancelActionText: { color: '#64748B', fontWeight: '700', fontSize: 14 },
    confirmAction: { flex: 2, paddingVertical: 14, alignItems: 'center', borderRadius: 14, backgroundColor: '#F5A623', shadowColor: '#F5A623', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    confirmActionText: { color: '#FFF', fontWeight: '800', fontSize: 14 },

    emptyView: { padding: 80, alignItems: 'center', justifyContent: 'center' },
    emptyText: { marginTop: 16, color: '#94A3B8', fontSize: 16, fontWeight: '600' },
});
