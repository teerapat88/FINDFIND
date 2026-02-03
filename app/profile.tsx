import { AuthContext } from '@/context/AuthContext';
import api, { BASE_URL } from '@/services/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, usePathname, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

interface Booking {
    id: number;
    restaurant_id: number;
    restaurant_name: string;
    reserve_date: string;
    reserve_time: string;
    people_count: number;
    status: string;
    table_type?: string;
    cancellation_reason?: string;
}

export default function ProfileScreen() {
    const { user, logout, refreshUserProfile } = useContext(AuthContext);
    const router = useRouter();
    const pathname = usePathname();
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    // Edit Profile State
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editName, setEditName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editImage, setEditImage] = useState<string | null>(null);
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [activeTab, setActiveTab] = useState<'general' | 'security'>('general');

    useFocusEffect(
        useCallback(() => {
            if (!user) {
                router.replace('/login');
                return;
            }
            fetchBookings();
        }, [user])
    );

    const fetchBookings = async () => {
        try {
            const response = await api.get('/bookings/my-bookings');
            setBookings(response.data);
        } catch (error: any) {
            console.error('Error fetching bookings:', error);
        } finally {
            setLoading(false);
        }
    };

    const [cancelModalVisible, setCancelModalVisible] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [bookingToCancel, setBookingToCancel] = useState<number | null>(null);

    const handleCancelBooking = (bookingId: number) => {
        setBookingToCancel(bookingId);
        setCancelReason('');

        if (Platform.OS === 'web') {
            const reason = window.prompt('กรุณาระบุสาเหตุที่ต้องการยกเลิกการจอง:');
            if (reason !== null) {
                performCancel(bookingId, reason);
            }
        } else {
            setCancelModalVisible(true);
        }
    };

    const performCancel = async (bookingId: number, reason: string) => {
        try {
            await api.delete(`/bookings/${bookingId}`, { data: { reason } });
            if (Platform.OS === 'web') {
                window.alert('สำเร็จ: ยกเลิกการจองเรียบร้อยแล้ว');
            } else {
                Alert.alert('สำเร็จ', 'ยกเลิกการจองเรียบร้อยแล้ว');
            }
            setCancelModalVisible(false);
            fetchBookings();
        } catch (error) {
            console.error('Error cancelling booking:', error);
            if (Platform.OS === 'web') {
                window.alert('ข้อผิดพลาด: ไม่สามารถยกเลิกการจองได้');
            } else {
                Alert.alert('ข้อผิดพลาด', 'ไม่สามารถยกเลิกการจองได้');
            }
        }
    };

    const handleLogout = async () => {
        await logout();
        router.replace('/login');
    };

    const pickImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Denied', 'We need camera roll permissions to make this work!');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.5,
            allowsMultipleSelection: false,
        });

        if (!result.canceled && result.assets[0]) {
            setEditImage(result.assets[0].uri);
        }
    };

    const openEditModal = () => {
        setEditName(user?.username || '');
        setEditEmail(user?.email || '');
        setEditPhone(user?.phone || '');
        setEditImage(null);
        setCurrentPassword('');
        setNewPassword('');
        setActiveTab('general');
        setEditModalVisible(true);
    };

    const handleSaveProfile = async () => {
        if (!editName || !editEmail) {
            Alert.alert('Error', 'กรุณาระบุชื่อและอีเมล');
            return;
        }

        setIsSaving(true);
        try {
            const formData = new FormData();
            formData.append('username', editName);
            formData.append('email', editEmail);
            formData.append('phone', editPhone);

            if (editImage) {
                const filename = editImage.split('/').pop() || 'profile.jpg';
                const match = /\.(\w+)$/.exec(filename);
                const type = match ? `image/${match[1]}` : 'image/jpeg';
                // @ts-ignore
                formData.append('profileImage', { uri: Platform.OS === 'ios' ? editImage.replace('file://', '') : editImage, name: filename, type });
            }

            if (currentPassword && newPassword) {
                formData.append('currentPassword', currentPassword);
                formData.append('newPassword', newPassword);
            }

            const response = await api.put('/users/update', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            Alert.alert('สำเร็จ', 'อัปเดตโปรไฟล์เรียบร้อยแล้ว');
            setEditModalVisible(false);

            if (response.data.user && refreshUserProfile) {
                await refreshUserProfile(response.data.user);
                if (newPassword) {
                    Alert.alert('เปลี่ยนรหัสผ่านแล้ว', 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง', [{ text: 'ตกลง', onPress: handleLogout }]);
                }
            } else {
                if (newPassword) {
                    Alert.alert('เปลี่ยนรหัสผ่านแล้ว', 'กรุณาเข้าสู่ระบบใหม่อีกครั้ง', [{ text: 'ตกลง', onPress: handleLogout }]);
                }
            }

        } catch (error: any) {
            console.error('Update Error:', error);
            Alert.alert('ข้อผิดพลาด', error.response?.data?.message || 'ไม่สามารถอัปเดตโปรไฟล์ได้');
        } finally {
            setIsSaving(false);
        }
    };

    const renderBooking = ({ item }: { item: Booking }) => (
        <View style={Platform.OS === 'web' ? styles.webBookingCard : styles.bookingCard}>
            <View style={styles.cardHeader}>
                <Text style={styles.restaurantName}>{item.restaurant_name}</Text>
                <View style={[
                    styles.statusBadge,
                    { backgroundColor: item.status === 'confirmed' ? '#E8F5E9' : item.status === 'cancelled' ? '#FFEBEE' : '#FFF3E0' }
                ]}>
                    <Text style={[
                        styles.statusText,
                        { color: item.status === 'confirmed' ? '#4CAF50' : item.status === 'cancelled' ? '#FF5252' : '#FF9800' }
                    ]}>
                        {item.status === 'confirmed' ? 'ยืนยันแล้ว' : item.status === 'cancelled' ? 'ยกเลิกแล้ว' : 'รอการยืนยัน'}
                    </Text>
                </View>
            </View>

            <View style={styles.cardBody}>
                <View style={styles.infoRow}>
                    <Ionicons name="calendar-outline" size={16} color="#666" />
                    <Text style={styles.bookingDetail}>
                        {(() => {
                            const dateStr = item.reserve_date.split('T')[0];
                            const [y, m, d] = dateStr.split('-').map(Number);
                            return new Date(y, m - 1, d).toLocaleDateString('th-TH');
                        })()}
                    </Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="time-outline" size={16} color="#666" />
                    <Text style={styles.bookingDetail}>{item.reserve_time.slice(0, 5)} น.</Text>
                </View>
                <View style={styles.infoRow}>
                    <Ionicons name="people-outline" size={16} color="#666" />
                    <Text style={styles.bookingDetail}>{item.people_count} ท่าน</Text>
                </View>
                {item.status === 'cancelled' && item.cancellation_reason && (
                    <View style={styles.cancelReasonContainer}>
                        <Ionicons name="alert-circle-outline" size={14} color="#FF5252" />
                        <Text style={styles.cancelReasonText}>เหตุผล: {item.cancellation_reason}</Text>
                    </View>
                )}
            </View>

            <View style={styles.actionButtons}>
                <TouchableOpacity
                    style={styles.showTicketButton}
                    onPress={() => {
                        const dateTimeStr = `${item.reserve_date.split('T')[0]}T${item.reserve_time}`;
                        router.push({
                            pathname: '/ticket',
                            params: {
                                bookingId: item.id,
                                restaurantId: item.restaurant_id,
                                restaurantName: item.restaurant_name,
                                date: dateTimeStr,
                                peopleCount: item.people_count,
                                tableType: item.table_type,
                                tableNumber: (item as any).table_number
                            }
                        });
                    }}
                >
                    <MaterialCommunityIcons name="qrcode-scan" size={20} color="#fff" style={{ marginRight: 5 }} />
                    <Text style={styles.showTicketText}>ดูตั๋วการจอง</Text>
                </TouchableOpacity>

                {(item.status === 'pending' || item.status === 'confirmed' || item.status === 'approved') && (
                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={() => handleCancelBooking(item.id)}
                    >
                        <Ionicons name="trash-outline" size={20} color="#fff" style={{ marginRight: 5 }} />
                        <Text style={styles.cancelButtonText}>ยกเลิก</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#FF6B00" />
            </View>
        );
    }

    if (Platform.OS === 'web') {
        return (
            <ScrollView style={styles.webRoot} showsVerticalScrollIndicator={false}>
                {/* Web Navbar */}
                <View style={styles.webNavbar}>
                    <View style={styles.webNavContent}>
                        <TouchableOpacity onPress={() => router.push('/')} style={styles.webLogoContainer}>
                            <Image source={require('@/assets/images/logo.png')} style={styles.webLogoImage} />
                        </TouchableOpacity>
                        <View style={styles.webNavActions}>
                            <TouchableOpacity
                                style={[styles.webNavBtn, pathname === '/' && styles.webNavBtnActive]}
                                onPress={() => router.push('/')}
                            >
                                <Text style={[styles.webNavBtnText, pathname === '/' && styles.webNavBtnTextActive]}>หน้าแรก</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.webProfileBtn}
                                onPress={() => router.push('/profile')}
                            >
                                {user?.profile_image ? (
                                    <Image source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }} style={styles.webProfileImg} />
                                ) : (
                                    <Ionicons name="person-circle-outline" size={32} color="#333" />
                                )}
                                <Text style={styles.webProfileText}>{user?.username || 'บัญชีของฉัน'}</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                <View style={styles.webMainContainer}>
                    <View style={styles.webProfileLayout}>
                        {/* Sidebar / Profile Card */}
                        <View style={styles.webSidebar}>
                            <View style={styles.webProfileCard}>
                                <View style={styles.webAvatarContainer}>
                                    {user?.profile_image ? (
                                        <Image
                                            source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }}
                                            style={styles.webAvatarFull}
                                        />
                                    ) : (
                                        <View style={styles.webAvatarPlaceholder}>
                                            <Text style={styles.webAvatarChar}>{user?.username?.[0]?.toUpperCase() || 'U'}</Text>
                                        </View>
                                    )}
                                    <TouchableOpacity style={styles.webEditBadge} onPress={openEditModal}>
                                        <Ionicons name="camera" size={16} color="#fff" />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.webUsernameText}>{user?.username}</Text>
                                <Text style={styles.webEmailText}>{user?.email}</Text>
                                <Text style={styles.webPhoneText}>{user?.phone || 'ไม่ระบุเบอร์โทรศัพท์'}</Text>

                                <View style={styles.webProfileStats}>
                                    <View style={styles.webStatItem}>
                                        <Text style={styles.webStatVal}>{bookings.length}</Text>
                                        <Text style={styles.webStatLabel}>การจองทั้งหมด</Text>
                                    </View>
                                </View>

                                <View style={styles.webProfileMenu}>
                                    <TouchableOpacity style={styles.webMenuItem} onPress={openEditModal}>
                                        <Ionicons name="settings-outline" size={20} color="#555" />
                                        <Text style={styles.webMenuItemText}>แก้ไขโปรไฟล์</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.webMenuItem, { borderTopWidth: 1, borderTopColor: '#f0f0f0' }]} onPress={handleLogout}>
                                        <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
                                        <Text style={[styles.webMenuItemText, { color: '#FF3B30' }]}>ออกจากระบบ</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* Main Content / Bookings */}
                        <View style={styles.webContent}>
                            <View style={styles.webSectionTitleRow}>
                                <Text style={styles.webSectionTitle}>ประวัติการจองโต๊ะของฉัน</Text>
                                <TouchableOpacity style={styles.webRefreshBtn} onPress={fetchBookings}>
                                    <Ionicons name="refresh" size={18} color="#FF6B00" />
                                    <Text style={styles.webRefreshText}>อัปเดตข้อมูล</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.webBookingGrid}>
                                {bookings.length > 0 ? (
                                    bookings.map((booking) => (
                                        <View key={booking.id} style={{ width: '100%', maxWidth: 600 }}>
                                            {renderBooking({ item: booking })}
                                        </View>
                                    ))
                                ) : (
                                    <View style={styles.webEmptyState}>
                                        <Ionicons name="calendar-outline" size={80} color="#ddd" />
                                        <Text style={styles.webEmptyTitle}>คุณยังไม่มีประวัติการจอง</Text>
                                        <Text style={styles.webEmptySub}>เริ่มสำรวจร้านอาหารชั้นนำและจองโต๊ะแรกของคุณได้เลย!</Text>
                                        <TouchableOpacity style={styles.webBrowseBtn} onPress={() => router.push('/')}>
                                            <Text style={styles.webBrowseBtnText}>ไปที่หน้าหลัก</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Footer Web */}
                <View style={styles.webFooter}>
                    <View style={styles.webFooterContent}>
                        <View style={styles.webFooterCol}>
                            <Image source={require('@/assets/images/logo.png')} style={styles.webFooterLogo} />
                            <Text style={styles.webFooterSlogan}>Your best table booking companion. จองง่าย จ่ายสะดวก อิ่มอร่อยทุกมื้อ</Text>
                        </View>
                        <View style={styles.webFooterCol}>
                            <Text style={styles.webFooterHeading}>เมนูอื่นๆ</Text>
                            <TouchableOpacity onPress={() => router.push('/profile')}><Text style={styles.webFooterLink}>จัดการบัญชี</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => router.push('/(tabs)/more')}><Text style={styles.webFooterLink}>ตั้งค่าภาษา</Text></TouchableOpacity>
                            <TouchableOpacity onPress={() => router.push('/register-shop')}><Text style={styles.webFooterLink}>ลงทะเบียนร้านอาหาร</Text></TouchableOpacity>
                        </View>
                        <View style={styles.webFooterCol}>
                            <Text style={styles.webFooterHeading}>ช่วยเหลือ & ติดต่อ</Text>
                            <TouchableOpacity onPress={() => Alert.alert('ติดต่อ', 'ศูนย์ช่วยเหลือ: 093-394-0192')}><Text style={styles.webFooterLink}>ติดต่อเรา</Text></TouchableOpacity>
                            <TouchableOpacity><Text style={styles.webFooterLink}>คำถามที่พบบ่อย (FAQ)</Text></TouchableOpacity>
                        </View>
                    </View>
                    <View style={styles.webFooterBottom}>
                        <Text style={styles.webFooterCopyright}>© 2024 FIND FIND Restaurant Booking. All rights reserved.</Text>
                    </View>
                </View>

                {/* Modals */}
                <Modal
                    visible={editModalVisible}
                    animationType="fade"
                    transparent={true}
                    onRequestClose={() => setEditModalVisible(false)}
                >
                    <View style={styles.webModalOverlay}>
                        <View style={styles.webModalContainer}>
                            <View style={styles.modalHeader}>
                                <Text style={styles.modalTitle}>จัดการข้อมูลส่วนตัว</Text>
                                <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                    <Ionicons name="close" size={24} color="#333" />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.tabContainer}>
                                <TouchableOpacity
                                    style={[styles.tabButton, activeTab === 'general' && styles.activeTab]}
                                    onPress={() => setActiveTab('general')}
                                >
                                    <Text style={[styles.tabText, activeTab === 'general' && styles.activeTabText]}>ข้อมูลทั่วไป</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.tabButton, activeTab === 'security' && styles.activeTab]}
                                    onPress={() => setActiveTab('security')}
                                >
                                    <Text style={[styles.tabText, activeTab === 'security' && styles.activeTabText]}>ความปลอดภัย</Text>
                                </TouchableOpacity>
                            </View>

                            <ScrollView style={styles.modalContent}>
                                {activeTab === 'general' ? (
                                    <View style={{ gap: 20 }}>
                                        <View style={styles.imagePickerContainer}>
                                            <TouchableOpacity onPress={pickImage} style={styles.webAvatarPicker}>
                                                {editImage ? (
                                                    <Image source={{ uri: editImage }} style={styles.webPreviewImg} />
                                                ) : (
                                                    user?.profile_image ? (
                                                        <Image
                                                            source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}` }}
                                                            style={styles.webPreviewImg}
                                                        />
                                                    ) : (
                                                        <View style={[styles.webPreviewImg, styles.previewPlaceholder]}>
                                                            <Ionicons name="camera" size={30} color="#999" />
                                                        </View>
                                                    )
                                                )}
                                                <View style={styles.webChangePhotoBtn}>
                                                    <Text style={styles.changePhotoText}>เปลี่ยนรูปโปรไฟล์</Text>
                                                </View>
                                            </TouchableOpacity>
                                        </View>

                                        <View>
                                            <Text style={styles.inputLabel}>ชื่อผู้ใช้งาน</Text>
                                            <TextInput
                                                style={styles.webInput}
                                                value={editName}
                                                onChangeText={setEditName}
                                            />
                                        </View>
                                        <View>
                                            <Text style={styles.inputLabel}>อีเมล</Text>
                                            <TextInput
                                                style={styles.webInput}
                                                value={editEmail}
                                                onChangeText={setEditEmail}
                                                keyboardType="email-address"
                                            />
                                        </View>
                                        <View>
                                            <Text style={styles.inputLabel}>เบอร์โทรศัพท์</Text>
                                            <TextInput
                                                style={styles.webInput}
                                                value={editPhone}
                                                onChangeText={setEditPhone}
                                                keyboardType="phone-pad"
                                            />
                                        </View>
                                    </View>
                                ) : (
                                    <View style={{ gap: 20 }}>
                                        <View>
                                            <Text style={styles.inputLabel}>รหัสผ่านปัจจุบัน</Text>
                                            <TextInput
                                                style={styles.webInput}
                                                value={currentPassword}
                                                onChangeText={setCurrentPassword}
                                                secureTextEntry
                                                placeholder="ระบุรหัสผ่านเดิมเพื่อความปลอดภัย"
                                            />
                                        </View>
                                        <View>
                                            <Text style={styles.inputLabel}>รหัสผ่านใหม่</Text>
                                            <TextInput
                                                style={styles.webInput}
                                                value={newPassword}
                                                onChangeText={setNewPassword}
                                                secureTextEntry
                                                placeholder="ทิ้งว่างไว้หากไม่ต้องการเปลี่ยน"
                                            />
                                        </View>
                                    </View>
                                )}
                            </ScrollView>

                            <View style={styles.modalFooter}>
                                <TouchableOpacity
                                    style={[styles.webSaveBtn, isSaving && styles.disabledButton]}
                                    onPress={handleSaveProfile}
                                    disabled={isSaving}
                                >
                                    {isSaving ? (
                                        <ActivityIndicator color="#fff" />
                                    ) : (
                                        <Text style={styles.saveButtonText}>บันทึกข้อมูลท้้งหมด</Text>
                                    )}
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>
            </ScrollView>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                        <Ionicons name="arrow-back" size={24} color="#fff" />
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => router.push('/')} style={styles.iconButton}>
                        <Ionicons name="home" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>

                <View style={styles.profileSection}>
                    <TouchableOpacity onPress={openEditModal} style={styles.avatarContainer}>
                        {user?.profile_image ? (
                            <Image
                                source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }}
                                style={styles.avatarImage}
                            />
                        ) : (
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{user?.username?.[0]?.toUpperCase() || 'U'}</Text>
                            </View>
                        )}
                        <View style={styles.editIconBadge}>
                            <Ionicons name="pencil" size={14} color="#fff" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.username}>{user?.username}</Text>
                    <Text style={styles.email}>{user?.email}</Text>
                    <TouchableOpacity style={styles.editProfileButton} onPress={openEditModal}>
                        <Text style={styles.editProfileText}>Edit Profile</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.headerCurve} />
            </View>

            <View style={styles.contentContainer}>
                <Text style={styles.sectionTitle}>My Bookings</Text>

                <FlatList
                    data={bookings}
                    renderItem={renderBooking}
                    keyExtractor={item => item.id.toString()}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="calendar-outline" size={60} color="#ddd" />
                            <Text style={styles.emptyText}>No bookings yet</Text>
                            <TouchableOpacity style={styles.browseButton} onPress={() => router.push('/')}>
                                <Text style={styles.browseButtonText}>Browse Restaurants</Text>
                            </TouchableOpacity>
                        </View>
                    }
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                />

                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Text style={styles.logoutText}>Logout</Text>
                </TouchableOpacity>
            </View>
            <Modal
                visible={editModalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setEditModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.tabContainer}>
                            <TouchableOpacity
                                style={[styles.tabButton, activeTab === 'general' && styles.activeTab]}
                                onPress={() => setActiveTab('general')}
                            >
                                <Text style={[styles.tabText, activeTab === 'general' && styles.activeTabText]}>General</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tabButton, activeTab === 'security' && styles.activeTab]}
                                onPress={() => setActiveTab('security')}
                            >
                                <Text style={[styles.tabText, activeTab === 'security' && styles.activeTabText]}>Security</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalContent}>
                            {activeTab === 'general' ? (
                                <>
                                    <View style={styles.imagePickerContainer}>
                                        <TouchableOpacity onPress={pickImage}>
                                            {editImage ? (
                                                <Image source={{ uri: editImage }} style={styles.previewImage} />
                                            ) : (
                                                user?.profile_image ? (
                                                    <Image
                                                        source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }}
                                                        style={styles.previewImage}
                                                    />
                                                ) : (
                                                    <View style={[styles.previewImage, styles.previewPlaceholder]}>
                                                        <Ionicons name="camera" size={30} color="#999" />
                                                    </View>
                                                )
                                            )}
                                            <Text style={styles.changePhotoText}>Change Photo</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <Text style={styles.inputLabel}>Username</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={editName}
                                        onChangeText={setEditName}
                                    />
                                    <Text style={styles.inputLabel}>Email</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={editEmail}
                                        onChangeText={setEditEmail}
                                        keyboardType="email-address"
                                    />
                                    <Text style={styles.inputLabel}>Phone</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={editPhone}
                                        onChangeText={setEditPhone}
                                        keyboardType="phone-pad"
                                    />
                                </>
                            ) : (
                                <>
                                    <Text style={styles.inputLabel}>Current Password</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={currentPassword}
                                        onChangeText={setCurrentPassword}
                                        secureTextEntry
                                        placeholder="Required to change password"
                                    />
                                    <Text style={styles.inputLabel}>New Password</Text>
                                    <TextInput
                                        style={styles.input}
                                        value={newPassword}
                                        onChangeText={setNewPassword}
                                        secureTextEntry
                                        placeholder="Leave empty to keep current"
                                    />
                                </>
                            )}
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity
                                style={[styles.saveButton, isSaving && styles.disabledButton]}
                                onPress={handleSaveProfile}
                                disabled={isSaving}
                            >
                                {isSaving ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <Text style={styles.saveButtonText}>Save Changes</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            <Modal
                visible={cancelModalVisible}
                animationType="fade"
                transparent={true}
                onRequestClose={() => setCancelModalVisible(false)}
            >
                <View style={styles.cancelModalOverlay}>
                    <View style={styles.cancelModalContainer}>
                        <Text style={styles.cancelModalTitle}>ระบุสาเหตุการยกเลิก</Text>
                        <Text style={styles.cancelModalSub}>กรุณาบอกเหตุผลที่คุณต้องการยกเลิกการจองนี้</Text>

                        <TextInput
                            style={styles.cancelInput}
                            placeholder="ตัวอย่าง: ติดธุระด่วน, เปลี่ยนใจ, ฯลฯ"
                            value={cancelReason}
                            onChangeText={setCancelReason}
                            multiline
                            numberOfLines={4}
                        />

                        <View style={styles.cancelModalFooter}>
                            <TouchableOpacity
                                style={styles.cancelBackBtn}
                                onPress={() => setCancelModalVisible(false)}
                            >
                                <Text style={styles.cancelBackBtnText}>ย้อนกลับ</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.cancelConfirmBtn, !cancelReason && styles.disabledButton]}
                                onPress={() => bookingToCancel && performCancel(bookingToCancel, cancelReason)}
                                disabled={!cancelReason}
                            >
                                <Text style={styles.cancelConfirmBtnText}>ยืนยันการยกเลิก</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
    },
    // WEB STYLES
    webRoot: {
        flex: 1,
        backgroundColor: '#f6f7f9',
    },
    webNavbar: {
        backgroundColor: '#fff',
        height: 80,
        justifyContent: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingHorizontal: 40,
        position: 'sticky' as any,
        top: 0,
        zIndex: 100,
    },
    webNavContent: {
        flexDirection: 'row',
        alignItems: 'center',
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
    },
    webLogoContainer: {
        marginRight: 40,
    },
    webLogoImage: {
        width: 130,
        height: 40,
        resizeMode: 'contain',
    },
    webNavActions: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 'auto',
        gap: 30,
    },
    webNavBtn: {
        paddingVertical: 10,
    },
    webNavBtnActive: {
        borderBottomWidth: 2,
        borderBottomColor: '#FF6B00',
    },
    webNavBtnText: {
        fontSize: 16,
        color: '#555',
        fontWeight: '600',
    },
    webNavBtnTextActive: {
        color: '#FF6B00',
    },
    webProfileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#f8f9fa',
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 25,
        borderWidth: 1,
        borderColor: '#eee',
    },
    webProfileImg: {
        width: 32,
        height: 32,
        borderRadius: 16,
    },
    webProfileText: {
        fontSize: 15,
        fontWeight: '700',
        color: '#333',
    },
    webMainContainer: {
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
        padding: 40,
    },
    webProfileLayout: {
        flexDirection: 'row',
        gap: 40,
    },
    webSidebar: {
        flex: 1,
        minWidth: 350,
    },
    webProfileCard: {
        backgroundColor: '#fff',
        borderRadius: 30,
        padding: 40,
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 40,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    webAvatarContainer: {
        position: 'relative',
        marginBottom: 20,
    },
    webAvatarFull: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 5,
        borderColor: '#fff',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.1,
        shadowRadius: 15,
    },
    webAvatarPlaceholder: {
        width: 140,
        height: 140,
        borderRadius: 70,
        backgroundColor: '#FFF5EB',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 5,
        borderColor: '#fff',
    },
    webAvatarChar: {
        fontSize: 60,
        fontWeight: '900',
        color: '#FF6B00',
    },
    webEditBadge: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        backgroundColor: '#FF6B00',
        width: 36,
        height: 36,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
    },
    webUsernameText: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1a1a1a',
        marginBottom: 5,
    },
    webEmailText: {
        fontSize: 16,
        color: '#888',
        marginBottom: 5,
    },
    webPhoneText: {
        fontSize: 14,
        color: '#aaa',
        marginBottom: 25,
    },
    webProfileStats: {
        flexDirection: 'row',
        width: '100%',
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: '#f5f5f5',
        paddingVertical: 20,
        marginBottom: 25,
    },
    webStatItem: {
        flex: 1,
        alignItems: 'center',
    },
    webStatVal: {
        fontSize: 24,
        fontWeight: '900',
        color: '#FF6B00',
    },
    webStatLabel: {
        fontSize: 13,
        color: '#999',
        fontWeight: '600',
        marginTop: 4,
    },
    webProfileMenu: {
        width: '100%',
        gap: 10,
    },
    webMenuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderRadius: 10,
    },
    webMenuItemText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#444',
    },
    webContent: {
        flex: 2.5,
    },
    webSectionTitleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 25,
    },
    webSectionTitle: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1a1a1a',
    },
    webRefreshBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingVertical: 8,
        paddingHorizontal: 15,
        backgroundColor: '#FFF5EB',
        borderRadius: 10,
    },
    webRefreshText: {
        color: '#FF6B00',
        fontWeight: '700',
        fontSize: 14,
    },
    webBookingGrid: {
        gap: 20,
    },
    webBookingCard: {
        backgroundColor: '#fff',
        padding: 30,
        borderRadius: 24,
        marginBottom: 20,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 20,
        borderWidth: 1,
        borderColor: '#f0f0f0',
        borderLeftWidth: 6,
        borderLeftColor: '#FF6B00',
    },
    webEmptyState: {
        alignItems: 'center',
        paddingVertical: 100,
        backgroundColor: '#fff',
        borderRadius: 30,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    webEmptyTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1a1a1a',
        marginTop: 20,
    },
    webEmptySub: {
        fontSize: 15,
        color: '#999',
        marginTop: 10,
        textAlign: 'center',
        maxWidth: 400,
    },
    webBrowseBtn: {
        marginTop: 30,
        backgroundColor: '#FF6B00',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 12,
        elevation: 3,
        shadowColor: '#FF6B00',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
    },
    webBrowseBtnText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 16,
    },
    // WEB FOOTER
    webFooter: {
        backgroundColor: '#fff',
        paddingVertical: 80,
        paddingHorizontal: 40,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        marginTop: 100,
    },
    webFooterContent: {
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 40,
    },
    webFooterCol: {
        flex: 1,
        minWidth: 250,
        gap: 15,
    },
    webFooterHeading: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1a1a1a',
        marginBottom: 10,
    },
    webFooterLink: {
        fontSize: 15,
        color: '#666',
        fontWeight: '500',
        marginBottom: 10,
    },
    webFooterLogo: {
        width: 120,
        height: 40,
        resizeMode: 'contain',
    },
    webFooterSlogan: {
        color: '#888',
        fontSize: 15,
        lineHeight: 24,
    },
    webFooterBottom: {
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
        marginTop: 60,
        paddingTop: 30,
        borderTopWidth: 1,
        borderTopColor: '#f5f5f5',
        alignItems: 'center',
    },
    webFooterCopyright: {
        color: '#aaa',
        fontSize: 14,
    },
    // WEB MODAL
    webModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    webModalContainer: {
        width: 600,
        maxHeight: '90%',
        backgroundColor: '#fff',
        borderRadius: 30,
        overflow: 'hidden',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 25 },
        shadowOpacity: 0.2,
        shadowRadius: 50,
    },
    webAvatarPicker: {
        alignItems: 'center',
        gap: 15,
    },
    webPreviewImg: {
        width: 120,
        height: 120,
        borderRadius: 60,
        borderWidth: 4,
        borderColor: '#f0f0f0',
    },
    webChangePhotoBtn: {
        paddingVertical: 8,
        paddingHorizontal: 15,
        backgroundColor: '#FFF5EB',
        borderRadius: 10,
    },
    webInput: {
        height: 55,
        borderWidth: 1,
        borderColor: '#eee',
        borderRadius: 15,
        paddingHorizontal: 20,
        fontSize: 16,
        backgroundColor: '#fafafa',
    },
    webSaveBtn: {
        backgroundColor: '#FF6B00',
        paddingVertical: 18,
        borderRadius: 15,
        alignItems: 'center',
        elevation: 4,
        shadowColor: '#FF6B00',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 25,
    },

    // MOBILE STYLES (Existing)
    loader: {
        flex: 1,
        justifyContent: 'center',
    },
    header: {
        backgroundColor: '#FF6B00',
        paddingTop: Platform.OS === 'android' ? 40 : 50,
        position: 'relative',
        paddingBottom: 40,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginBottom: 10,
    },
    iconButton: {
        padding: 5,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 20,
    },
    profileSection: {
        alignItems: 'center',
    },
    headerCurve: {
        position: 'absolute',
        bottom: -20,
        left: 0,
        right: 0,
        height: 40,
        backgroundColor: '#F8F9FA',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 10,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    avatarImage: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 3,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    editIconBadge: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: '#FF6B00',
        width: 24,
        height: 24,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: '#fff',
    },
    avatarText: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FF6B00',
    },
    username: {
        fontSize: 24,
        color: '#fff',
        fontWeight: 'bold',
        marginBottom: 2,
    },
    email: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
    },
    editProfileButton: {
        marginTop: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 15,
        paddingVertical: 5,
        borderRadius: 15,
    },
    editProfileText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },

    contentContainer: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#333',
    },
    list: {
        paddingBottom: 20,
    },
    bookingCard: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 16,
        marginBottom: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        borderLeftWidth: 4,
        borderLeftColor: '#FF6B00',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    restaurantName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },
    statusText: {
        fontSize: 12,
        fontWeight: 'bold',
        textTransform: 'capitalize',
    },
    cardBody: {
        marginBottom: 15,
        gap: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    bookingDetail: {
        fontSize: 14,
        color: '#666',
    },

    actionButtons: {
        flexDirection: 'row',
        gap: 10,
        marginTop: 5,
    },
    showTicketButton: {
        flex: 1,
        backgroundColor: '#FF6B00',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 12,
    },
    showTicketText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    cancelButton: {
        flex: 1,
        backgroundColor: '#FF3B30',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        borderRadius: 12,
    },
    cancelButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },

    emptyContainer: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        marginTop: 10,
        color: '#999',
        fontSize: 16,
    },
    browseButton: {
        marginTop: 15,
        backgroundColor: '#FF6B00',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    browseButtonText: {
        color: '#fff',
        fontWeight: 'bold',
    },

    logoutButton: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginVertical: 20,
        paddingVertical: 15,
        borderRadius: 15,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: '#FF3B30',
    },
    logoutText: {
        color: '#FF3B30',
        fontSize: 16,
        fontWeight: 'bold',
    },

    // Modal Styles (Mobile)
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        height: '85%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 25,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    tabContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: '#f9f9f9',
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 8,
    },
    activeTab: {
        backgroundColor: '#fff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
        elevation: 1,
    },
    tabText: {
        color: '#666',
        fontWeight: '600',
    },
    activeTabText: {
        color: '#FF6B00',
    },
    modalContent: {
        padding: 25,
    },
    imagePickerContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    previewImage: {
        width: 100,
        height: 100,
        borderRadius: 50,
        marginBottom: 10,
    },
    previewPlaceholder: {
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    changePhotoText: {
        color: '#FF6B00',
        fontSize: 14,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    inputLabel: {
        fontSize: 14,
        color: '#333',
        marginBottom: 8,
        fontWeight: '600',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 12,
        padding: 15,
        fontSize: 16,
        marginBottom: 20,
        backgroundColor: '#fcfcfc',
    },
    modalFooter: {
        padding: 25,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    saveButton: {
        backgroundColor: '#FF6B00',
        paddingVertical: 15,
        borderRadius: 30,
        alignItems: 'center',
    },
    disabledButton: {
        opacity: 0.7,
    },
    cancelReasonContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#FFF5F5',
        padding: 8,
        borderRadius: 8,
        marginTop: 5,
    },
    cancelReasonText: {
        fontSize: 12,
        color: '#FF5252',
        fontWeight: '600',
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    cancelModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    cancelModalContainer: {
        backgroundColor: '#fff',
        width: '100%',
        maxWidth: 400,
        borderRadius: 24,
        padding: 30,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 15,
    },
    cancelModalTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#1a1a1a',
        marginBottom: 8,
        textAlign: 'center',
    },
    cancelModalSub: {
        fontSize: 15,
        color: '#666',
        marginBottom: 25,
        textAlign: 'center',
        lineHeight: 22,
    },
    cancelInput: {
        borderWidth: 1.5,
        borderColor: '#eee',
        borderRadius: 16,
        padding: 18,
        fontSize: 16,
        height: 120,
        textAlignVertical: 'top',
        backgroundColor: '#fafafa',
        marginBottom: 30,
        color: '#333',
    },
    cancelModalFooter: {
        flexDirection: 'row',
        gap: 12,
    },
    cancelBackBtn: {
        flex: 1,
        paddingVertical: 16,
        alignItems: 'center',
        borderRadius: 14,
        borderWidth: 1.5,
        borderColor: '#eee',
        backgroundColor: '#fff',
    },
    cancelBackBtnText: {
        color: '#666',
        fontWeight: '700',
        fontSize: 16,
    },
    cancelConfirmBtn: {
        flex: 2,
        backgroundColor: '#FF3B30',
        paddingVertical: 16,
        alignItems: 'center',
        borderRadius: 14,
        elevation: 3,
        shadowColor: '#FF3B30',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
    },
    cancelConfirmBtnText: {
        color: '#fff',
        fontWeight: '800',
        fontSize: 16,
    },
});
