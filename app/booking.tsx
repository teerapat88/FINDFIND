import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    FlatList,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IS_WEB = Platform.OS === 'web';
const CELL_SIZE = 55;
const ACCENT_COLOR = '#FF6B00';
const BG_COLOR = '#FBFBFB';

interface Table {
    id: number;
    table_number: string;
    x_pos: number;
    y_pos: number;
    capacity: number;
    type: string;
    is_booked: boolean;
    width: number;
    height: number;
}

interface LayoutElement {
    id: number;
    type: string;
    x_pos: number;
    y_pos: number;
    label: string;
    width: number;
    height: number;
}

export default function BookingScreen() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { user } = useContext(AuthContext);

    const restaurant = {
        id: params.id,
        name: params.name || 'ร้านอาหาร',
        description: params.description || '',
        image: params.image,
        open_time: params.open_time as string || '10:00:00',
        close_time: params.close_time as string || '22:00:00',
    };

    const [peopleCount, setPeopleCount] = useState('2');
    const [tableType, setTableType] = useState('');
    const [tables, setTables] = useState<Table[]>([]);
    const [layout, setLayout] = useState<LayoutElement[]>([]);
    const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
    const [loadingTables, setLoadingTables] = useState(false);
    const [isBooking, setIsBooking] = useState(false);
    const [date, setDate] = useState(() => {
        const d = new Date();
        d.setSeconds(0, 0);
        return d;
    });
    const [showCalendar, setShowCalendar] = useState(false);

    const [couponCode, setCouponCode] = useState('');
    const [couponInfo, setCouponInfo] = useState<any>(null);
    const [validatingCoupon, setValidatingCoupon] = useState(false);

    const availableDates = useMemo(() => {
        const dates = [];
        for (let i = 0; i < 90; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            dates.push(d);
        }
        return dates;
    }, []);

    const timeSlots = useMemo(() => {
        const slots = [];
        const [startH, startM] = (restaurant.open_time || '10:00').split(':').map(Number);
        const [endH, endM] = (restaurant.close_time || '22:00').split(':').map(Number);
        let startMinutes = startH * 60 + (startM || 0);
        let endMinutes = endH * 60 + (endM || 0);
        if (endMinutes <= startMinutes) endMinutes += 24 * 60;
        for (let m = startMinutes; m < endMinutes; m += 30) {
            const h = Math.floor(m / 60) % 24;
            const mins = m % 60;
            slots.push(`${String(h).padStart(2, '0')}:${String(mins).padStart(2, '0')}`);
        }
        return slots;
    }, [restaurant.open_time, restaurant.close_time]);

    const toLocalDateString = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const toLocalTimeString = (d: Date) => d.toTimeString().slice(0, 5);

    useEffect(() => {
        fetchAvailability();
        // Polling every 10 seconds for real-time updates
        const interval = setInterval(fetchAvailability, 10000);
        return () => clearInterval(interval);
    }, [date, restaurant.id]);

    const fetchAvailability = async () => {
        try {
            // Only show loader on initial fetch to avoid stuttering during polling
            if (!tables.length) setLoadingTables(true);

            const response = await api.get(`/restaurants/${restaurant.id}/tables`, {
                params: { reserve_date: toLocalDateString(date), reserve_time: toLocalTimeString(date) }
            });
            const newTables = response.data.tables || [];
            setTables(newTables);
            setLayout(response.data.layout || []);

            // Check if selected table became booked by someone else
            if (selectedTableId) {
                const updatedTable = newTables.find((t: Table) => t.id === selectedTableId);
                if (updatedTable && updatedTable.is_booked) {
                    setSelectedTableId(null);
                    const msg = 'ขออภัย โต๊ะที่คุณเลือกเพิ่งถูกจองไป';
                    if (IS_WEB) alert(msg); else Alert.alert('โต๊ะไม่ว่าง', msg);
                }
            }
        } catch (error) {
            console.error('Error fetching tables:', error);
        } finally {
            setLoadingTables(false);
        }
    };

    const handleDateSelect = (d: Date) => {
        const newDate = new Date(d);
        const [h, m] = toLocalTimeString(date).split(':').map(Number);
        newDate.setHours(h, m, 0, 0);
        setDate(newDate);
        setSelectedTableId(null);
        setShowCalendar(false);
    };

    const handleTimeSelect = (t: string) => {
        const [h, m] = t.split(':').map(Number);
        const newDate = new Date(date);
        newDate.setHours(h, m, 0, 0);
        setDate(newDate);
        setSelectedTableId(null);
    };

    const handleValidateCoupon = async () => {
        if (!couponCode) return;
        setValidatingCoupon(true);
        try {
            const response = await api.get('/coupons/validate', {
                params: { code: couponCode, restaurant_id: restaurant.id }
            });
            setCouponInfo(response.data.coupon);
            if (IS_WEB) alert('สำเร็จ: ใช้คูปอง ' + response.data.coupon.name);
            else Alert.alert('สำเร็จ', 'ใช้คูปองสำเร็จ');
        } catch (error: any) {
            const msg = error.response?.data?.message || 'คูปองไม่ถูกต้อง';
            if (IS_WEB) alert(msg); else Alert.alert('ข้อผิดพลาด', msg);
            setCouponInfo(null);
        } finally {
            setValidatingCoupon(false);
        }
    };

    const handleBooking = async () => {
        if (!selectedTableId) return;
        setIsBooking(true);
        try {
            const payload = {
                restaurant_id: restaurant.id,
                table_id: selectedTableId,
                reserve_date: toLocalDateString(date),
                reserve_time: toLocalTimeString(date),
                people_count: parseInt(peopleCount),
                table_type: tableType,
                coupon_id: couponInfo?.id || null,
                discount_amount: couponInfo ? (couponInfo.discount_type === 'percent' ? 0 : couponInfo.discount_value) : 0
            };
            const response = await api.post('/bookings', payload);
            router.replace({ pathname: '/ticket', params: { bookingId: response.data.id } });
        } catch (error: any) {
            const msg = error.response?.data?.message || 'จองไม่สำเร็จ';
            if (IS_WEB) alert(msg); else Alert.alert('ข้อผิดพลาด', msg);
        } finally {
            setIsBooking(false);
        }
    };

    const renderCalendarModal = () => (
        <Modal visible={showCalendar} transparent animationType="fade">
            <View style={styles.modalOverlay}>
                <View style={styles.calendarModal}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>เลือกวันที่จอง</Text>
                        <TouchableOpacity onPress={() => setShowCalendar(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity>
                    </View>
                    <ScrollView contentContainerStyle={styles.calendarGrid}>
                        {availableDates.map((d, i) => {
                            const isSelected = d.toDateString() === date.toDateString();
                            return (
                                <TouchableOpacity key={i} onPress={() => handleDateSelect(d)} style={[styles.calendarDay, isSelected && styles.calendarDayActive]}>
                                    <Text style={[styles.calDayNum, isSelected && { color: '#fff' }]}>{d.getDate()}</Text>
                                    <Text style={[styles.calMonthName, isSelected && { color: '#fff' }]}>{d.toLocaleDateString('th-TH', { month: 'short' })}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );

    const renderHeader = () => (
        <View style={styles.webHeader}>
            <View style={styles.webHeaderContent}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1a1a1a" />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>{restaurant.name}</Text>
                    <Text style={styles.headerSub}>เวลาเปิดให้บริการ: {restaurant.open_time.slice(0, 5)} - {restaurant.close_time.slice(0, 5)}</Text>
                </View>
                <TouchableOpacity onPress={() => router.navigate('/')} style={styles.iconBtn}>
                    <Ionicons name="home-outline" size={24} color="#1a1a1a" />
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderSeating = () => (
        <View style={styles.seatingWrapper}>
            <View style={styles.seatingHeader}>
                <View style={styles.seatingHeaderLeft}>
                    <Text style={styles.seatingTitle}>4. เลือกโต๊ะของคุณ</Text>
                    <Text style={styles.seatingSub}>กรุณาเลือกตำแหน่งที่ต้องการจากแผนผังด้านล่าง</Text>
                </View>
                <View style={styles.legendMinimal}>
                    <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#10b981' }]} /><Text style={styles.dotText}>ว่าง</Text></View>
                    <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#8B5CF6' }]} /><Text style={styles.dotText}>VIP</Text></View>
                    <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: ACCENT_COLOR }]} /><Text style={styles.dotText}>เลือก</Text></View>
                    <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#CBD5E1' }]} /><Text style={styles.dotText}>จองแล้ว</Text></View>
                </View>
            </View>

            <View style={styles.blueprintContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                    <ScrollView showsVerticalScrollIndicator={true}>
                        <View style={styles.canvas}>
                            <View style={styles.floorGrid} />
                            {layout.filter(l => l.type.includes('zone')).map(l => (
                                <View key={l.id} style={[styles.zoneBox, { left: (l.x_pos - 1) * CELL_SIZE, top: (l.y_pos - 1) * CELL_SIZE, width: l.width * CELL_SIZE, height: l.height * CELL_SIZE }]}>
                                    <View style={styles.zoneTag}><Text style={styles.zoneTagText}>{l.label || (l.type === 'zone_indoor' ? 'ด้านใน' : 'ด้านนอก')}</Text></View>
                                </View>
                            ))}
                            {tables.map(t => {
                                const isSelected = selectedTableId === t.id;
                                const isBooked = t.is_booked;
                                return (
                                    <TouchableOpacity
                                        key={t.id}
                                        disabled={isBooked}
                                        onPress={() => setSelectedTableId(t.id)}
                                        style={[
                                            styles.tableBlock,
                                            { left: (t.x_pos - 1) * CELL_SIZE + 4, top: (t.y_pos - 1) * CELL_SIZE + 4, width: t.width * CELL_SIZE - 8, height: t.height * CELL_SIZE - 8 },
                                            isBooked && styles.tableBooked,
                                            isSelected && styles.tableSelected,
                                            t.type === 'circle' && { borderRadius: 100 }
                                        ]}
                                    >
                                        {isBooked ? (
                                            <View style={styles.bookedStatusContainer}>
                                                <Ionicons name="checkmark-circle" size={24} color="#10b981" />
                                                <Text style={styles.bookedLabel}>จองแล้ว</Text>
                                            </View>
                                        ) : (
                                            <>
                                                {t.type === 'vip' && <View style={styles.vipBadge}><Text style={styles.vipBadgeText}>VIP</Text></View>}
                                                <Text style={[styles.tableNum, isSelected && { color: '#fff' }, t.type === 'vip' && !isSelected && { color: '#8B5CF6' }]}>{t.table_number}</Text>
                                                <Text style={[styles.tableCap, isSelected && { color: '#fff' }, t.type === 'vip' && !isSelected && { color: '#8B5CF6aa' }]}>{t.capacity} ที่นั่ง</Text>
                                                {isSelected && <View style={styles.selectionBadge}><Ionicons name="checkmark" size={12} color="#fff" /></View>}
                                            </>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                            {layout.filter(l => !l.type.includes('zone')).map(l => (
                                <View key={l.id} style={[
                                    styles.decoLayer,
                                    (styles as any)[`layout_${l.type}`],
                                    { left: (l.x_pos - 1) * CELL_SIZE, top: (l.y_pos - 1) * CELL_SIZE, width: l.width * CELL_SIZE, height: l.height * CELL_SIZE }
                                ]}>
                                    <Ionicons
                                        name={
                                            l.type === 'entrance' ? 'log-in-outline' :
                                                l.type === 'counter' ? 'calculator-outline' :
                                                    l.type === 'toilet' ? 'man-outline' :
                                                        l.type === 'tree' ? 'leaf-outline' : 'square-outline'
                                        }
                                        size={20}
                                        color={
                                            l.type === 'entrance' ? '#0D9488' :
                                                l.type === 'counter' ? '#2563EB' :
                                                    l.type === 'toilet' ? '#9333EA' : '#CBD5E1'
                                        }
                                    />
                                    {l.label && <Text style={styles.layoutLabel}>{l.label}</Text>}
                                </View>
                            ))}
                        </View>
                    </ScrollView>
                </ScrollView>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {renderHeader()}
            {renderCalendarModal()}

            <ScrollView style={styles.mainScroll} contentContainerStyle={styles.mainContent}>
                <View style={[styles.splitLayout, IS_WEB && { flexDirection: 'row', gap: 40 }]}>
                    <View style={[styles.formColumn, IS_WEB && { flex: 1 }]}>
                        <Text style={styles.mainTitle}>จองโต๊ะอาหาร</Text>
                        <Text style={styles.mainDesc}>สัมผัสประสบการณ์สุดพิเศษที่ {restaurant.name}</Text>

                        <View style={styles.section}>
                            <View style={styles.sectionHeader}>
                                <Text style={styles.sectionTitle}>1. เลือกวันที่</Text>
                                <TouchableOpacity onPress={() => setShowCalendar(true)} style={styles.calendarMini}><Ionicons name="calendar" size={18} color={ACCENT_COLOR} /><Text style={styles.calendarMiniText}>ดูปฏิทิน</Text></TouchableOpacity>
                            </View>
                            <FlatList
                                horizontal
                                data={availableDates}
                                keyExtractor={(item, index) => index.toString()}
                                showsHorizontalScrollIndicator={true}
                                contentContainerStyle={styles.dateList}
                                renderItem={({ item: d }) => {
                                    const isSelected = d.toDateString() === date.toDateString();
                                    return (
                                        <TouchableOpacity onPress={() => handleDateSelect(d)} style={[styles.dateCard, isSelected && styles.dateCardActive]}>
                                            <Text style={[styles.dateMonth, isSelected && { color: ACCENT_COLOR }]}>{d.toLocaleDateString('th-TH', { month: 'short' })}</Text>
                                            <Text style={[styles.dateDay, isSelected && { color: ACCENT_COLOR }]}>{d.getDate()}</Text>
                                            <Text style={[styles.dateWeekday, isSelected && { color: ACCENT_COLOR }]}>{d.toLocaleDateString('th-TH', { weekday: 'short' })}</Text>
                                        </TouchableOpacity>
                                    );
                                }}
                            />
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>2. เลือกเวลา</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={true} style={styles.timeScrollRow}>
                                <View style={styles.timeGrid}>
                                    {timeSlots.map((t, i) => {
                                        const isSelected = t === toLocalTimeString(date);
                                        return (
                                            <TouchableOpacity key={i} onPress={() => handleTimeSelect(t)} style={[styles.timeChip, isSelected && styles.timeChipActive]}>
                                                <Text style={[styles.timeChipText, isSelected && { color: '#fff' }]}>{t}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </ScrollView>
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>3. จำนวนท่าน</Text>
                            <View style={styles.guestRow}>
                                {[1, 2, 3, 4, 6, 8, 10, 12].map(num => (
                                    <TouchableOpacity key={num} onPress={() => setPeopleCount(num.toString())} style={[styles.guestCircle, peopleCount === num.toString() && styles.guestCircleActive]}>
                                        <Text style={[styles.guestText, peopleCount === num.toString() && { color: '#fff' }]}>{num}</Text>
                                    </TouchableOpacity>
                                ))}
                                <View style={styles.customGuest}>
                                    <TextInput
                                        placeholder="ระบุจำนวน"
                                        style={styles.guestInput}
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                        onChangeText={setPeopleCount}
                                        value={['1', '2', '3', '4', '6', '8', '10', '12'].includes(peopleCount) ? '' : peopleCount}
                                    />
                                </View>
                            </View>
                        </View>

                        <View style={styles.section}>
                            <Text style={styles.sectionTitle}>โค้ดส่วนลด</Text>
                            <View style={styles.promoField}>
                                <TextInput
                                    placeholder="ใส่โค้ดส่วนลด"
                                    style={styles.promoInput}
                                    value={couponCode}
                                    onChangeText={setCouponCode}
                                />
                                <TouchableOpacity onPress={handleValidateCoupon} disabled={!couponCode || validatingCoupon} style={styles.promoBtn}>
                                    {validatingCoupon ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.promoBtnText}>ใช้โค้ด</Text>}
                                </TouchableOpacity>
                            </View>
                            {couponInfo && <Text style={styles.couponFound}>ใช้โค้ดสำเร็จ! ลด {couponInfo.discount_value}{couponInfo.discount_type === 'percent' ? '%' : ' บาท'}</Text>}
                        </View>
                    </View>

                    <View style={[styles.seatingColumn, IS_WEB && { flex: 1.5 }]}>
                        {renderSeating()}

                        <View style={styles.stickyFooter}>
                            <View style={styles.summaryBox}>
                                <View style={styles.summaryItem}><Ionicons name="calendar-outline" size={18} color="#999" /><Text style={styles.summaryText}>{date.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })} เวลา {toLocalTimeString(date)} น.</Text></View>
                                <View style={styles.summaryItem}><Ionicons name="people-outline" size={18} color="#999" /><Text style={styles.summaryText}>จำนวน {peopleCount} ท่าน</Text></View>
                                {selectedTableId && <View style={styles.summaryItem}><Ionicons name="checkmark-circle" size={18} color={ACCENT_COLOR} /><Text style={[styles.summaryText, { color: ACCENT_COLOR, fontWeight: '700' }]}>โต๊ะที่เลือก: {tables.find(t => t.id === selectedTableId)?.table_number}</Text></View>}
                            </View>

                            <TouchableOpacity
                                disabled={!selectedTableId || isBooking}
                                onPress={handleBooking}
                                style={[styles.bookingBtn, (!selectedTableId || isBooking) && styles.bookingBtnDisabled]}
                            >
                                {isBooking ? <ActivityIndicator color="#fff" /> : <Text style={styles.bookingBtnText}>{selectedTableId ? 'ยืนยันการจองตอนนี้' : 'โปรดเลือกโต๊ะที่ต้องการ'}</Text>}
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: BG_COLOR },
    webHeader: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', height: 100, justifyContent: 'center' },
    webHeaderContent: { maxWidth: 1200, width: '100%', alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, justifyContent: 'space-between' },
    iconBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F8F9FA', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#eee' },
    headerInfo: { alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '900', color: '#1a1a1a', letterSpacing: -0.5 },
    headerSub: { fontSize: 12, color: '#999', marginTop: 2, fontWeight: '600' },

    mainScroll: { flex: 1 },
    mainContent: { maxWidth: 1200, width: '100%', alignSelf: 'center', padding: 20, paddingBottom: 100 },
    splitLayout: { width: '100%' },

    formColumn: { marginBottom: 40 },
    mainTitle: { fontSize: 32, fontWeight: '900', color: '#1a1a1a', letterSpacing: -1 },
    mainDesc: { fontSize: 16, color: '#666', marginTop: 8, marginBottom: 30 },

    section: { marginBottom: 35 },
    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#1a1a1a', textTransform: 'uppercase', letterSpacing: 1 },
    calendarMini: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF9F5', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, borderWidth: 1, borderColor: ACCENT_COLOR + '22' },
    calendarMiniText: { fontSize: 12, fontWeight: '700', color: ACCENT_COLOR },

    dateList: { paddingRight: 20, paddingBottom: 10 },
    dateCard: { width: 75, height: 105, backgroundColor: '#fff', borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 12, borderWidth: 1, borderColor: '#eee' },
    dateCardActive: { borderColor: ACCENT_COLOR, backgroundColor: '#FFF9F5', shadowColor: ACCENT_COLOR, shadowOpacity: 0.1, shadowRadius: 10, borderWidth: 2 },
    dateMonth: { fontSize: 11, fontWeight: '800', color: '#999', textTransform: 'uppercase' },
    dateDay: { fontSize: 24, fontWeight: '900', color: '#333', marginVertical: 4 },
    dateWeekday: { fontSize: 11, color: '#666', fontWeight: '600' },

    timeScrollRow: { paddingBottom: 10 },
    timeGrid: { flexDirection: 'row', gap: 10 },
    timeChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' },
    timeChipActive: { backgroundColor: ACCENT_COLOR, borderColor: ACCENT_COLOR },
    timeChipText: { fontSize: 14, fontWeight: '700', color: '#666' },

    guestRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
    guestCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#eee' },
    guestCircleActive: { backgroundColor: '#1a1a1a', borderColor: '#1a1a1a' },
    guestText: { fontSize: 15, fontWeight: '800', color: '#666' },
    customGuest: { width: 100 },
    guestInput: { height: 44, borderRadius: 22, backgroundColor: '#fcfcfc', paddingHorizontal: 12, fontSize: 13, fontWeight: '600', borderWidth: 1, borderColor: '#f0f0f0', textAlign: 'center', color: '#666' },

    promoField: { flexDirection: 'row', gap: 10 },
    promoInput: { flex: 1, height: 50, backgroundColor: '#fcfcfc', borderRadius: 12, paddingHorizontal: 15, borderWidth: 1, borderColor: '#f0f0f0', fontSize: 14, color: '#666' },
    promoBtn: { backgroundColor: '#1a1a1a', paddingHorizontal: 20, borderRadius: 12, justifyContent: 'center' },
    promoBtnText: { color: '#fff', fontWeight: '800' },
    couponFound: { color: '#10b981', fontSize: 12, fontWeight: '700', marginTop: 10 },

    seatingWrapper: { backgroundColor: '#fff', borderRadius: 32, padding: 25, borderWidth: 1, borderColor: '#eee', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 20, marginBottom: 30 },
    seatingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 25 },
    seatingHeaderLeft: { flex: 1 },
    seatingTitle: { fontSize: 18, fontWeight: '900', color: '#1a1a1a' },
    seatingSub: { fontSize: 12, color: '#999', marginTop: 4 },
    seatingColumn: { marginBottom: 40 },
    legendMinimal: { flexDirection: 'row', gap: 15 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    dot: { width: 8, height: 8, borderRadius: 4 },
    dotText: { fontSize: 10, fontWeight: '700', color: '#999' },

    blueprintContainer: { borderRadius: 24, overflow: 'hidden', backgroundColor: '#FDFDFD', borderWidth: 1, borderColor: '#F0F0F0' },
    canvas: { position: 'relative', width: 1100, height: 800, padding: 40 },
    floorGrid: { ...StyleSheet.absoluteFillObject, opacity: 0.03 },

    zoneBox: { position: 'absolute', borderStyle: 'dashed', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 20, backgroundColor: '#FAFAFB' },
    zoneTag: { position: 'absolute', top: 15, left: 20, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#eee' },
    zoneTagText: { fontSize: 10, fontWeight: '800', color: '#CBD5E1' },

    tableBlock: { position: 'absolute', borderRadius: 14, backgroundColor: '#fff', borderWidth: 2, borderColor: '#10b981', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    tableBooked: { backgroundColor: '#F8F9FA', borderColor: '#E2E8F0', opacity: 0.8 },
    tableSelected: { backgroundColor: ACCENT_COLOR, borderColor: ACCENT_COLOR, shadowColor: ACCENT_COLOR, shadowOpacity: 0.3, shadowRadius: 10 },
    bookedStatusContainer: { alignItems: 'center', justifyContent: 'center' },
    bookedLabel: { fontSize: 8, fontWeight: '800', color: '#10b981', marginTop: 2 },
    selectionBadge: { position: 'absolute', top: -8, right: -8, backgroundColor: '#1a1a1a', width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
    tableNum: { fontSize: 14, fontWeight: '900', color: '#10b981' },
    tableCap: { fontSize: 9, fontWeight: '800', color: '#10b981aa', marginTop: 2 },
    vipBadge: { position: 'absolute', top: -10, backgroundColor: '#8B5CF6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
    vipBadgeText: { color: '#fff', fontSize: 8, fontWeight: '900' },

    decoLayer: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
    layout_entrance: { backgroundColor: '#F0FDFA', borderStyle: 'solid', borderWidth: 2, borderColor: '#5EEAD4', borderRadius: 8 },
    layout_stage: { backgroundColor: '#FFFBEB', borderRadius: 12, borderWidth: 2, borderColor: '#FDE68A' },
    layout_counter: { backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: '#3B82F6', borderRadius: 4, borderRightWidth: 6, borderBottomWidth: 6 }, // Cashier L-shape
    layout_toilet: { backgroundColor: '#FAF5FF', borderWidth: 2, borderColor: '#D8B4FE', borderRadius: 8 },
    layout_walkway: { borderStyle: 'dashed', borderWidth: 1, borderColor: '#CBD5E1' },
    layout_wall_inner: { backgroundColor: '#475569' },
    layout_wall_outer: { backgroundColor: '#1e293b' },
    layoutLabel: { fontSize: 10, fontWeight: '900', color: '#64748B', marginTop: 4, textAlign: 'center' },

    stickyFooter: { marginTop: 10 },
    summaryBox: { backgroundColor: '#F8F9FA', borderRadius: 24, padding: 22, marginBottom: 20, borderWidth: 1, borderColor: '#eee' },
    summaryItem: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
    summaryText: { fontSize: 15, fontWeight: '600', color: '#333' },

    bookingBtn: { height: 64, backgroundColor: ACCENT_COLOR, borderRadius: 32, alignItems: 'center', justifyContent: 'center', shadowColor: ACCENT_COLOR, shadowOpacity: 0.4, shadowRadius: 20, elevation: 8 },
    bookingBtnDisabled: { backgroundColor: '#E2E8F0', shadowOpacity: 0 },
    bookingBtnText: { color: '#fff', fontSize: 18, fontWeight: '900' },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
    calendarModal: { backgroundColor: '#fff', width: '90%', maxWidth: 500, height: '70%', borderRadius: 32, overflow: 'hidden' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 25, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    modalTitle: { fontSize: 18, fontWeight: '900' },
    calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 20, gap: 10, justifyContent: 'center' },
    calendarDay: { width: 60, height: 75, borderRadius: 12, borderWidth: 1, borderColor: '#eee', alignItems: 'center', justifyContent: 'center' },
    calendarDayActive: { backgroundColor: ACCENT_COLOR, borderColor: ACCENT_COLOR },
    calDayNum: { fontSize: 18, fontWeight: '900', color: '#333' },
    calMonthName: { fontSize: 11, fontWeight: '700', color: '#999', textTransform: 'uppercase' }
});
