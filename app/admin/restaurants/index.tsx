import { AuthContext } from '@/context/AuthContext';
import api, { BASE_URL } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, FlatList, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

export default function AdminRestaurants() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [restaurants, setRestaurants] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [houseNumber, setHouseNumber] = useState('');
    const [soi, setSoi] = useState('');
    const [subDistrict, setSubDistrict] = useState('');
    const [road, setRoad] = useState('');
    const [district, setDistrict] = useState('');
    const [openTime, setOpenTime] = useState('');
    const [closeTime, setCloseTime] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [gallery, setGallery] = useState<any[]>([]);
    const [deleteGalleryIds, setDeleteGalleryIds] = useState<number[]>([]);
    const [startingPrice, setStartingPrice] = useState('0');
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            const isAdmin = user && (user.role === 'admin' || user.role === 'restaurant_admin');
            if (!user || !isAdmin) {
                router.replace('/admin');
                return;
            }
            fetchRestaurants();
        }, [user, authLoading])
    );

    const fetchRestaurants = async () => {
        try {
            setFetching(true);
            const response = await api.get('/restaurants');
            setRestaurants(response.data);
        } catch (error) {
            console.error('Error fetching restaurants:', error);
        } finally {
            setFetching(false);
        }
    };

    const handleSave = async () => {
        if (!name || !description || !openTime || !closeTime) {
            Alert.alert('กรุณากรอกข้อมูล', 'กรุณากรอกข้อมูลให้ครบถ้วน');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('name', name);
        formData.append('description', description);
        formData.append('house_number', houseNumber);
        formData.append('soi', soi);
        formData.append('sub_district', subDistrict);
        formData.append('road', road);
        formData.append('district', district);
        formData.append('open_time', openTime);
        formData.append('close_time', closeTime);
        formData.append('starting_price', startingPrice);

        const appendImageToFormData = async (uri: string, fieldName: string) => {
            const filename = uri.split('/').pop() || 'image.jpg';
            if (Platform.OS === 'web') {
                const response = await fetch(uri);
                const blob = await response.blob();
                formData.append(fieldName, blob, filename);
            } else {
                const match = /\.(\w+)$/.exec(filename);
                const type = match ? `image/${match[1]}` : 'image/jpeg';
                formData.append(fieldName, {
                    uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
                    type: type,
                    name: filename,
                } as any);
            }
        };

        if (image && !image.startsWith('http')) {
            await appendImageToFormData(image, 'image');
        }

        for (const img of gallery) {
            if (!img.id) {
                await appendImageToFormData(img.uri, 'gallery');
            }
        }

        if (deleteGalleryIds.length > 0) {
            deleteGalleryIds.forEach(id => formData.append('delete_gallery_ids', id.toString()));
        }

        try {
            if (editingId) {
                await api.put(`/restaurants/${editingId}`, formData);
                Alert.alert('สำเร็จ', 'อัพเดทร้านอาหารสำเร็จ');
            } else {
                await api.post('/restaurants', formData);
                Alert.alert('สำเร็จ', 'เพิ่มร้านอาหารสำเร็จ');
            }
            setModalVisible(false);
            fetchRestaurants();
            resetForm();
        } catch (error: any) {
            Alert.alert('เกิดข้อผิดพลาด', error.response?.data?.message || 'ไม่สามารถบันทึกข้อมูลได้');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = (id: number) => {
        Alert.alert('ยืนยันการลบ', 'คุณต้องการลบร้านอาหารนี้หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ',
                style: 'destructive',
                onPress: async () => {
                    try {
                        await api.delete(`/restaurants/${id}`);
                        fetchRestaurants();
                    } catch (error) {
                        Alert.alert('ข้อผิดพลาด', 'ไม่สามารถลบข้อมูลได้');
                    }
                }
            }
        ]);
    };

    const pickImage = async (isGallery = false) => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: !isGallery,
            allowsMultipleSelection: isGallery,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled && result.assets) {
            if (isGallery) {
                setGallery([...gallery, ...result.assets.map(asset => ({ uri: asset.uri }))]);
            } else {
                setImage(result.assets[0].uri);
            }
        }
    };

    const removeGalleryItem = (index: number, id?: number) => {
        if (id) setDeleteGalleryIds([...deleteGalleryIds, id]);
        setGallery(gallery.filter((_, i) => i !== index));
    };

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setDescription('');
        setHouseNumber('');
        setSoi('');
        setSubDistrict('');
        setRoad('');
        setDistrict('');
        setOpenTime('');
        setCloseTime('');
        setImage(null);
        setGallery([]);
        setDeleteGalleryIds([]);
        setStartingPrice('0');
    };

    const openEdit = async (item: any) => {
        try {
            setLoading(true);
            const response = await api.get(`/restaurants/${item.id}`);
            const data = response.data;
            setEditingId(data.id);
            setName(data.name);
            setDescription(data.description || '');
            setHouseNumber(data.house_number || '');
            setSoi(data.soi || '');
            setSubDistrict(data.sub_district || '');
            setRoad(data.road || '');
            setDistrict(data.district || '');
            setOpenTime(data.open_time || '');
            setCloseTime(data.close_time || '');
            setStartingPrice(data.starting_price?.toString() || '0');
            setImage(data.image ? `${BASE_URL}/${data.image.replace(/\\/g, '/')}` : null);
            setGallery(data.gallery ? data.gallery.map((g: any) => ({ id: g.id, uri: `${BASE_URL}/${g.image_path.replace(/\\/g, '/')}` })) : []);
            setDeleteGalleryIds([]);
            setModalVisible(true);
        } catch (error) {
            Alert.alert('ข้อผิดพลาด', 'ไม่สามารถโหลดข้อมูลรายละเอียดได้');
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <Image
                source={{ uri: item.image ? `${BASE_URL}/${item.image.replace(/\\/g, '/')}` : 'https://via.placeholder.com/150' }}
                style={styles.cardImage}
            />
            <View style={styles.cardOverlay}>
                <View style={[styles.statusBadge, item.status === 'active' ? styles.statusActive : styles.statusPending]}>
                    <Text style={styles.statusText}>{item.status === 'active' ? 'เปิดบริการ' : 'รออนุมัติ'}</Text>
                </View>
            </View>
            <View style={styles.cardContent}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.cardDesc} numberOfLines={2}>{item.description}</Text>

                <View style={styles.cardMeta}>
                    <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={14} color="#64748B" />
                        <Text style={styles.metaText}>{item.open_time} - {item.close_time}</Text>
                    </View>
                    <View style={styles.metaItem}>
                        <Ionicons name="location-outline" size={14} color="#64748B" />
                        <Text style={styles.metaText} numberOfLines={1}>{item.district}</Text>
                    </View>
                </View>

                <View style={styles.cardActions}>
                    <TouchableOpacity
                        style={styles.actionBtnPrimary}
                        onPress={() => router.push(`/admin/restaurants/${item.id}/tables`)}
                    >
                        <Ionicons name="grid" size={16} color="#FFF" />
                        <Text style={styles.actionBtnTextPrimary}>จัดการโต๊ะ</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtnSecondary} onPress={() => openEdit(item)}>
                        <Ionicons name="settings-outline" size={18} color="#64748B" />
                    </TouchableOpacity>
                    {user.role === 'admin' && (
                        <TouchableOpacity style={styles.actionBtnDanger} onPress={() => handleDelete(item.id)}>
                            <Ionicons name="trash-outline" size={18} color="#F43F5E" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );

    if (authLoading || (fetching && restaurants.length === 0)) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0EA5E9" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>จัดการร้านอาหาร</Text>
                    <Text style={styles.headerSubtitle}>จัดการข้อมูล และโต๊ะอาหารของคุณ</Text>
                </View>
                {(user.role === 'admin' || (user.role === 'restaurant_admin' && restaurants.length === 0)) && (
                    <TouchableOpacity style={styles.addBtn} onPress={() => { resetForm(); setModalVisible(true); }}>
                        <Ionicons name="add" size={24} color="#FFF" />
                        <Text style={styles.addBtnText}>เพิ่มร้านใหม่</Text>
                    </TouchableOpacity>
                )}
            </View>

            <FlatList
                data={restaurants}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContainer}
                numColumns={Platform.OS === 'web' ? (width > 1200 ? 3 : 2) : 1}
                key={Platform.OS === 'web' ? (width > 1200 ? 'web-3' : 'web-2') : 'mobile'}
                ListEmptyComponent={
                    <View style={styles.emptyView}>
                        <Ionicons name="restaurant-outline" size={60} color="#CBD5E1" />
                        <Text style={styles.emptyText}>ยังไม่มีร้านอาหารในระบบ</Text>
                    </View>
                }
            />

            <Modal visible={modalVisible} animationType="fade" transparent>
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>{editingId ? 'แก้ไขร้านอาหาร' : 'เพิ่มร้านใหม่'}</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
                            <Text style={styles.formLabel}>ข้อมูลทั่วไป</Text>
                            <TextInput placeholder="ชื่อร้านอาหาร" value={name} onChangeText={setName} style={styles.input} />
                            <TextInput
                                placeholder="รายละเอียดร้าน"
                                value={description}
                                onChangeText={setDescription}
                                style={[styles.input, styles.textArea]}
                                multiline
                                numberOfLines={4}
                            />

                            <View style={styles.formRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.formLabel}>ราคาเริ่มต้น (฿)</Text>
                                    <TextInput value={startingPrice} onChangeText={setStartingPrice} style={styles.input} keyboardType="numeric" />
                                </View>
                            </View>

                            <Text style={styles.formLabel}>เวลาทำการ (HH:MM)</Text>
                            <View style={styles.formRow}>
                                <TextInput placeholder="เปิด" value={openTime} onChangeText={setOpenTime} style={[styles.input, { flex: 1, marginRight: 10 }]} />
                                <TextInput placeholder="ปิด" value={closeTime} onChangeText={setCloseTime} style={[styles.input, { flex: 1 }]} />
                            </View>

                            <Text style={styles.formLabel}>ที่ตั้ง</Text>
                            <TextInput placeholder="เลขที่ / อาคาร" value={houseNumber} onChangeText={setHouseNumber} style={styles.input} />
                            <View style={styles.formRow}>
                                <TextInput placeholder="ซอย" value={soi} onChangeText={setSoi} style={[styles.input, { flex: 1, marginRight: 10 }]} />
                                <TextInput placeholder="ถนน" value={road} onChangeText={setRoad} style={[styles.input, { flex: 1 }]} />
                            </View>
                            <View style={styles.formRow}>
                                <TextInput placeholder="แขวง/ตำบล" value={subDistrict} onChangeText={setSubDistrict} style={[styles.input, { flex: 1, marginRight: 10 }]} />
                                <TextInput placeholder="เขต/อำเภอ" value={district} onChangeText={setDistrict} style={[styles.input, { flex: 1 }]} />
                            </View>

                            <Text style={styles.formLabel}>รูปภาพ</Text>
                            <TouchableOpacity style={styles.uploadBox} onPress={() => pickImage(false)}>
                                {image ? (
                                    <Image source={{ uri: image }} style={styles.uploadPreview} />
                                ) : (
                                    <>
                                        <Ionicons name="cloud-upload-outline" size={32} color="#0EA5E9" />
                                        <Text style={styles.uploadText}>เลือกรูปภาพหน้าปก</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <Text style={styles.formLabel}>รูปภาพพเพิ่มเติม ({gallery.length})</Text>
                            <TouchableOpacity style={styles.uploadBoxSmall} onPress={() => pickImage(true)}>
                                <Ionicons name="images-outline" size={24} color="#64748B" />
                                <Text style={styles.uploadTextSmall}>เพิ่มรูปแกลเลอรี</Text>
                            </TouchableOpacity>

                            <View style={styles.galleryPreview}>
                                {gallery.map((img, idx) => (
                                    <View key={idx} style={styles.galleryThumb}>
                                        <Image source={{ uri: img.uri }} style={styles.galleryImg} />
                                        <TouchableOpacity style={styles.thumbDelete} onPress={() => removeGalleryItem(idx, img.id)}>
                                            <Ionicons name="close" size={16} color="#FFF" />
                                        </TouchableOpacity>
                                    </View>
                                ))}
                            </View>
                        </ScrollView>

                        <View style={styles.modalFooter}>
                            <TouchableOpacity style={styles.footerCancel} onPress={() => setModalVisible(false)}>
                                <Text style={styles.footerCancelText}>ยกเลิก</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.footerSubmit} onPress={handleSave} disabled={loading}>
                                {loading ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.footerSubmitText}>บันทึกข้อมูล</Text>}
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
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF' },
    header: { padding: 30, backgroundColor: '#FFF', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
    headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A' },
    headerSubtitle: { fontSize: 14, color: '#475569', marginTop: 4 },
    addBtn: { backgroundColor: '#0EA5E9', flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 14, gap: 8 },
    addBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },

    listContainer: { padding: 20 },
    card: { backgroundColor: '#FFF', borderRadius: 24, marginBottom: 20, overflow: 'hidden', elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, flex: 1, margin: 10 },
    cardImage: { width: '100%', height: 200, backgroundColor: '#F1F5F9' },
    cardOverlay: { position: 'absolute', top: 15, right: 15 },
    statusBadge: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10 },
    statusActive: { backgroundColor: '#DCFCE7' },
    statusPending: { backgroundColor: '#FEF3C7' },
    statusText: { fontSize: 11, fontWeight: '800', color: '#16A34A' },
    cardContent: { padding: 20 },
    cardTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
    cardDesc: { fontSize: 13, color: '#334155', marginTop: 8, lineHeight: 18 },
    cardMeta: { flexDirection: 'row', gap: 15, marginTop: 15 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontSize: 12, color: '#475569', fontWeight: '700' },
    cardActions: { flexDirection: 'row', gap: 10, marginTop: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: '#F1F5F9' },
    actionBtnPrimary: { flex: 1, backgroundColor: '#0EA5E9', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 12, gap: 8 },
    actionBtnTextPrimary: { color: '#FFF', fontWeight: '700', fontSize: 13 },
    actionBtnSecondary: { width: 40, height: 40, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
    actionBtnDanger: { width: 40, height: 40, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center', borderRadius: 12 },

    emptyView: { padding: 60, alignItems: 'center', justifyContent: 'center' },
    emptyText: { marginTop: 16, color: '#64748B', fontSize: 16, fontWeight: '600' },

    modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
    modalContent: { backgroundColor: '#FFF', width: '100%', maxWidth: 600, borderRadius: 28, maxHeight: '90%', overflow: 'hidden' },
    modalHeader: { padding: 24, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#0F172A' },
    modalForm: { padding: 24 },
    formLabel: { fontSize: 14, fontWeight: '700', color: '#334155', marginBottom: 8, marginTop: 16 },
    input: { backgroundColor: '#F8FAFC', padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#E2E8F0', fontSize: 15, color: '#0F172A' },
    textArea: { height: 100, textAlignVertical: 'top' },
    formRow: { flexDirection: 'row', gap: 12 },
    uploadBox: { width: '100%', height: 180, backgroundColor: '#F0F9FF', borderStyle: 'dashed', borderWidth: 2, borderColor: '#0EA5E9', borderRadius: 20, alignItems: 'center', justifyContent: 'center', gap: 10, overflow: 'hidden', marginTop: 8 },
    uploadPreview: { width: '100%', height: '100%' },
    uploadText: { fontSize: 14, color: '#0EA5E9', fontWeight: '700' },
    uploadBoxSmall: { width: '100%', padding: 16, backgroundColor: '#F8FAFC', borderStyle: 'dashed', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10, marginTop: 8 },
    uploadTextSmall: { fontSize: 14, color: '#475569', fontWeight: '700' },
    galleryPreview: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 15 },
    galleryThumb: { width: 80, height: 80, borderRadius: 12, overflow: 'hidden' },
    galleryImg: { width: '100%', height: '100%' },
    thumbDelete: { position: 'absolute', top: 4, right: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
    modalFooter: { padding: 24, borderTopWidth: 1, borderTopColor: '#F1F5F9', flexDirection: 'row', gap: 12 },
    footerCancel: { flex: 1, padding: 14, alignItems: 'center', borderRadius: 14, backgroundColor: '#F1F5F9' },
    footerCancelText: { color: '#475569', fontWeight: '700' },
    footerSubmit: { flex: 2, padding: 14, alignItems: 'center', borderRadius: 14, backgroundColor: '#0EA5E9' },
    footerSubmitText: { color: '#FFF', fontWeight: '800' },
});
