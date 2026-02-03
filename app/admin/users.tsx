import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

interface User {
    id: number;
    username: string;
    email: string;
    phone: string;
    role: string;
    status: string;
    restaurant_id: number | null;
    created_at: string;
}

export default function AdminUsers() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [showEdit, setShowEdit] = useState(false);
    const [updating, setUpdating] = useState(false);

    const [editRole, setEditRole] = useState('');
    const [editStatus, setEditStatus] = useState('');

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            if (!user || user.role !== 'admin') {
                router.replace('/admin');
                return;
            }
            fetchData();
        }, [user, authLoading])
    );

    const fetchData = async () => {
        try {
            setLoading(true);
            const response = await api.get('/users');
            setUsers(response.data);
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenEdit = (userItem: User) => {
        setSelectedUser(userItem);
        setEditRole(userItem.role);
        setEditStatus(userItem.status);
        setShowEdit(true);
    };

    const handleUpdateUser = async () => {
        if (!selectedUser) return;
        try {
            setUpdating(true);
            await api.put(`/users/${selectedUser.id}`, {
                role: editRole,
                status: editStatus,
            });
            setShowEdit(false);
            fetchData();
        } catch (error: any) {
            Alert.alert('เกิดข้อผิดพลาด', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
        } finally {
            setUpdating(false);
        }
    };

    const renderItem = ({ item }: { item: User }) => (
        <View style={styles.userCard}>
            <View style={styles.cardHeader}>
                <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>{item.username[0].toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{item.username}</Text>
                    <Text style={styles.userEmail}>{item.email}</Text>
                </View>
                <View style={[styles.roleBadge,
                item.role === 'admin' ? styles.badgeAdmin :
                    item.role === 'restaurant_admin' ? styles.badgeShop :
                        styles.badgeUser
                ]}>
                    <Text style={[styles.roleText,
                    item.role === 'admin' ? styles.textAdmin :
                        item.role === 'restaurant_admin' ? styles.textShop :
                            styles.textUser
                    ]}>
                        {item.role === 'admin' ? 'Admin' : item.role === 'restaurant_admin' ? 'Partner' : 'User'}
                    </Text>
                </View>
            </View>

            <View style={styles.cardDetails}>
                <View style={styles.detailItem}>
                    <Ionicons name="call-outline" size={14} color="#64748B" />
                    <Text style={styles.detailText}>{item.phone || 'ไม่ระบุเบอร์โทร'}</Text>
                </View>
                <View style={styles.detailItem}>
                    <Ionicons name="calendar-outline" size={14} color="#64748B" />
                    <Text style={styles.detailText}>เข้าร่วมเมื่อ: {new Date(item.created_at).toLocaleDateString('th-TH')}</Text>
                </View>
            </View>

            <View style={styles.cardFooter}>
                <View style={styles.statusSection}>
                    <View style={[styles.statusDot, { backgroundColor: item.status === 'active' ? '#10B981' : '#F59E0B' }]} />
                    <Text style={styles.statusLabel}>{item.status === 'active' ? 'เปิดใช้งาน' : 'รอการยืนยัน'}</Text>
                </View>
                <TouchableOpacity style={styles.editBtn} onPress={() => handleOpenEdit(item)}>
                    <Text style={styles.editBtnText}>จัดการสิทธิ์</Text>
                    <Ionicons name="chevron-forward" size={14} color="#64748B" />
                </TouchableOpacity>
            </View>
        </View>
    );

    if (authLoading || (loading && users.length === 0)) {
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
                    <Text style={styles.headerTitle}>จัดการผู้ใช้งาน</Text>
                    <Text style={styles.headerSubtitle}>จัดการสิทธิ์ และตรวจสอบบัญชีสมาชิก</Text>
                </View>
                <View style={styles.statsRow}>
                    <View style={styles.statChip}>
                        <Text style={styles.statVal}>{users.length}</Text>
                        <Text style={styles.statLab}>ทั้งหมด</Text>
                    </View>
                    <View style={styles.statChip}>
                        <Text style={[styles.statVal, { color: '#10B981' }]}>{users.filter(u => u.status === 'active').length}</Text>
                        <Text style={styles.statLab}>ปกติ</Text>
                    </View>
                </View>
            </View>

            <FlatList
                data={users}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContainer}
                numColumns={Platform.OS === 'web' ? (width > 1200 ? 3 : 2) : 1}
                key={Platform.OS === 'web' ? (width > 1200 ? 'u-3' : 'u-2') : 'u-1'}
                ListEmptyComponent={
                    <View style={styles.emptyView}>
                        <Ionicons name="people-outline" size={64} color="#CBD5E1" />
                        <Text style={styles.emptyText}>ไม่พบข้อมูลผู้ใช้งาน</Text>
                    </View>
                }
            />

            <Modal visible={showEdit} animationType="fade" transparent>
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>จัดการสิทธิ์: {selectedUser?.username}</Text>

                        <Text style={styles.inputLabel}>สถานะบัญชี</Text>
                        <View style={styles.radioGroup}>
                            {['active', 'pending', 'suspended'].map(s => (
                                <TouchableOpacity
                                    key={s}
                                    style={[styles.radioBtn, editStatus === s && styles.radioActive]}
                                    onPress={() => setEditStatus(s)}
                                >
                                    <Text style={[styles.radioText, editStatus === s && styles.radioTextActive]}>
                                        {s === 'active' ? 'ปกติ' : s === 'pending' ? 'รอตรวจสอบ' : 'ระงับบัญชี'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.inputLabel}>บทบาทผู้ใช้ (Role)</Text>
                        <View style={styles.radioGroup}>
                            {['user', 'restaurant_admin', 'admin'].map(r => (
                                <TouchableOpacity
                                    key={r}
                                    style={[styles.radioBtn, editRole === r && styles.radioActive]}
                                    onPress={() => setEditRole(r)}
                                >
                                    <Text style={[styles.radioText, editRole === r && styles.radioTextActive]}>
                                        {r === 'user' ? 'ผู้ใช้ทั่วไป' : r === 'restaurant_admin' ? 'พาร์ทเนอร์' : 'แอดมิน'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.btnCancel} onPress={() => setShowEdit(false)}>
                                <Text style={styles.textCancel}>ยกเลิก</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.btnSave} onPress={handleUpdateUser} disabled={updating}>
                                {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.textSave}>บันทึกข้อมูล</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFBFC' },
    loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    header: { padding: 30, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
    headerSubtitle: { fontSize: 14, color: '#475569', marginTop: 4 },
    statsRow: { flexDirection: 'row', gap: 12 },
    statChip: { backgroundColor: '#F1F5F9', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center' },
    statVal: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    statLab: { fontSize: 10, color: '#475569', fontWeight: '800', textTransform: 'uppercase' },

    listContainer: { padding: 20 },
    userCard: { backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 20, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, flex: 1, margin: 10 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 15 },
    avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#F0F9FF', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 18, fontWeight: '800', color: '#0EA5E9' },
    userName: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
    userEmail: { fontSize: 13, color: '#475569', marginTop: 2, fontWeight: '600' },
    roleBadge: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
    badgeAdmin: { backgroundColor: '#FFF1F2' },
    badgeShop: { backgroundColor: '#F0FDF4' },
    badgeUser: { backgroundColor: '#F1F5F9' },
    roleText: { fontSize: 11, fontWeight: '800' },
    textAdmin: { color: '#F43F5E' },
    textShop: { color: '#16A34A' },
    textUser: { color: '#334155' },

    cardDetails: { gap: 8, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    detailItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    detailText: { fontSize: 13, color: '#334155', fontWeight: '600' },

    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15 },
    statusSection: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statusDot: { width: 8, height: 8, borderRadius: 4 },
    statusLabel: { fontSize: 12, fontWeight: '600', color: '#334155' },
    editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    editBtnText: { fontSize: 13, fontWeight: '800', color: '#334155' },

    emptyView: { padding: 80, alignItems: 'center', justifyContent: 'center' },
    emptyText: { marginTop: 16, color: '#475569', fontSize: 16, fontWeight: '600' },

    modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalCard: { backgroundColor: '#FFF', width: '100%', maxWidth: 450, borderRadius: 28, padding: 30 },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A', marginBottom: 25, textAlign: 'center' },
    inputLabel: { fontSize: 14, fontWeight: '700', color: '#334155', marginBottom: 12, marginTop: 20 },
    radioGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    radioBtn: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#F8FAFC' },
    radioActive: { borderColor: '#0EA5E9', backgroundColor: '#F0F9FF' },
    radioText: { fontSize: 14, fontWeight: '700', color: '#334155' },
    radioTextActive: { color: '#0EA5E9' },
    modalFooter: { flexDirection: 'row', gap: 12, marginTop: 40 },
    btnCancel: { flex: 1, padding: 14, borderRadius: 12, backgroundColor: '#F1F5F9', alignItems: 'center' },
    btnSave: { flex: 2, padding: 14, borderRadius: 12, backgroundColor: '#0EA5E9', alignItems: 'center' },
    textCancel: { color: '#64748B', fontWeight: '700' },
    textSave: { color: '#FFF', fontWeight: '800' },
});
