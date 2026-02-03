import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

interface PartnerRequest {
    id: number;
    username: string;
    email: string;
    phone: string;
    status: string;
    created_at: string;
    restaurant_id: number;
    restaurant_name: string;
    restaurant_description: string;
    restaurant_status: string;
}

export default function AdminPartners() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [requests, setRequests] = useState<PartnerRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<number | null>(null);

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            if (!user || user.role !== 'admin') {
                router.replace('/admin');
                return;
            }
            fetchPendingPartners();
        }, [user, authLoading])
    );

    const fetchPendingPartners = async () => {
        try {
            setLoading(true);
            const response = await api.get('/users/pending-partners');
            setRequests(response.data);
        } catch (error) {
            setRequests([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (partner: PartnerRequest, status: 'active' | 'suspended') => {
        const title = status === 'active' ? 'ยืนยันการอนุมัติ' : 'ยืนยันการปฏิเสธ';
        const msg = status === 'active'
            ? `คุณต้องการอนุมัติร้าน "${partner.restaurant_name}" ใช่หรือไม่?`
            : `คุณต้องการปฏิเสธการสมัครของ "${partner.restaurant_name}" ใช่หรือไม่?`;

        Alert.alert(title, msg, [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: status === 'active' ? 'อนุมัติ' : 'ปฏิเสธ',
                style: status === 'active' ? 'default' : 'destructive',
                onPress: async () => {
                    try {
                        setActionLoading(partner.id);
                        await api.put(`/users/${partner.id}`, { status });
                        await api.put(`/restaurants/${partner.restaurant_id}`, { status: status === 'active' ? 'active' : 'inactive' });
                        fetchPendingPartners();
                    } catch (error) {
                        Alert.alert('ข้อผิดพลาด', 'ไม่สามารถดำเนินการได้');
                    } finally {
                        setActionLoading(null);
                    }
                }
            }
        ]);
    };

    const renderItem = ({ item }: { item: PartnerRequest }) => (
        <View style={styles.requestCard}>
            <View style={styles.cardHeader}>
                <View style={styles.shopIcon}>
                    <Ionicons name="storefront" size={24} color="#0EA5E9" />
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.shopName}>{item.restaurant_name}</Text>
                    <Text style={styles.ownerName}>โดยคุณ: {item.username}</Text>
                </View>
                <View style={styles.pendingBadge}>
                    <Text style={styles.pendingText}>รอตรวจสอบ</Text>
                </View>
            </View>

            <View style={styles.cardContent}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>ข้อมูลธุรกิจ</Text>
                    <Text style={styles.description} numberOfLines={3}>{item.restaurant_description || 'ไม่ระบุคำถามรายละเอียดร้าน'}</Text>
                </View>

                <View style={styles.infoGrid}>
                    <View style={styles.infoBox}>
                        <Ionicons name="mail-outline" size={14} color="#64748B" />
                        <Text style={styles.infoVal}>{item.email}</Text>
                    </View>
                    <View style={styles.infoBox}>
                        <Ionicons name="call-outline" size={14} color="#64748B" />
                        <Text style={styles.infoVal}>{item.phone || '-'}</Text>
                    </View>
                    <View style={styles.infoBox}>
                        <Ionicons name="calendar-outline" size={14} color="#64748B" />
                        <Text style={styles.infoVal}>ส่งเมื่อ: {new Date(item.created_at).toLocaleDateString('th-TH')}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.cardActions}>
                <TouchableOpacity
                    style={styles.btnReject}
                    onPress={() => handleAction(item, 'suspended')}
                    disabled={actionLoading === item.id}
                >
                    <Text style={styles.textReject}>ปฏิเสธ</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={styles.btnApprove}
                    onPress={() => handleAction(item, 'active')}
                    disabled={actionLoading === item.id}
                >
                    {actionLoading === item.id ? <ActivityIndicator color="#FFF" /> : <Text style={styles.textApprove}>อนุมัติพาร์ทเนอร์</Text>}
                </TouchableOpacity>
            </View>
        </View>
    );

    if (authLoading || (loading && requests.length === 0)) {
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
                    <Text style={styles.headerTitle}>อนุมัติพาร์ทเนอร์</Text>
                    <Text style={styles.headerSubtitle}>ตรวจสอบคำขอเปิดร้านอาหารใหม่ในระบบ</Text>
                </View>
                <TouchableOpacity style={styles.refreshBtn} onPress={fetchPendingPartners}>
                    <Ionicons name="refresh" size={24} color="#0EA5E9" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={requests}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContainer}
                numColumns={Platform.OS === 'web' ? (width > 1200 ? 3 : 2) : 1}
                key={Platform.OS === 'web' ? (width > 1200 ? 'pt-3' : 'pt-2') : 'pt-1'}
                ListEmptyComponent={
                    <View style={styles.emptyView}>
                        <Ionicons name="checkmark-circle-outline" size={64} color="#CBD5E1" />
                        <Text style={styles.emptyText}>ไม่มีคำขอที่รอการตรวจสอบ</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFBFC' },
    loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    header: { padding: 30, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
    headerSubtitle: { fontSize: 14, color: '#475569', marginTop: 4 },
    refreshBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F0F9FF', alignItems: 'center', justifyContent: 'center' },

    listContainer: { padding: 20 },
    requestCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 24, marginBottom: 20, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, flex: 1, margin: 10 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 20 },
    shopIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#F0F9FF', alignItems: 'center', justifyContent: 'center' },
    shopName: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    ownerName: { fontSize: 13, color: '#475569', marginTop: 2, fontWeight: '600' },
    pendingBadge: { backgroundColor: '#FEF3C7', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
    pendingText: { fontSize: 10, fontWeight: '800', color: '#B45309', textTransform: 'uppercase' },

    cardContent: { gap: 15 },
    section: { marginBottom: 5 },
    sectionTitle: { fontSize: 12, fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 },
    description: { fontSize: 14, color: '#1E293B', lineHeight: 20, fontWeight: '600' },
    infoGrid: { gap: 8, marginTop: 5 },
    infoBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    infoVal: { fontSize: 13, color: '#334155', fontWeight: '700' },

    cardActions: { flexDirection: 'row', gap: 12, marginTop: 25, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    btnReject: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: '#FFF1F2' },
    textReject: { color: '#F43F5E', fontWeight: '700' },
    btnApprove: { flex: 2, paddingVertical: 12, alignItems: 'center', borderRadius: 12, backgroundColor: '#0EA5E9' },
    textApprove: { color: '#FFF', fontWeight: '800' },

    emptyView: { padding: 80, alignItems: 'center', justifyContent: 'center' },
    emptyText: { marginTop: 16, color: '#64748B', fontSize: 16, fontWeight: '600' },
});
