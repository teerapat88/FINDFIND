import { AuthContext } from '@/context/AuthContext';
import api, { BASE_URL } from '@/services/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

export default function TicketScreen() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { user } = useContext(AuthContext);

    const [loading, setLoading] = useState(!params.restaurantName);
    const [ticketData, setTicketData] = useState<any>(params);

    useEffect(() => {
        const fetchTicketDetails = async () => {
            if (!params.bookingId) return;
            if (params.restaurantName) {
                setLoading(false);
                return;
            }

            try {
                const response = await api.get(`/bookings/${params.bookingId}`);
                setTicketData({
                    ...response.data,
                    bookingId: response.data.id,
                    restaurantName: response.data.restaurant_name,
                    date: response.data.reserve_date + 'T' + response.data.reserve_time,
                    peopleCount: response.data.people_count,
                    tableType: response.data.table_type,
                    tableNumber: response.data.table_number,
                    couponCode: response.data.coupon_code,
                    discountAmount: response.data.discount_amount,
                });
            } catch (error) {
                console.error('Error fetching ticket:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchTicketDetails();
    }, [params.bookingId]);

    const bookingId = ticketData.bookingId;
    const restaurantName = ticketData.restaurantName;
    const date = new Date(ticketData.date || new Date());
    const peopleCount = ticketData.peopleCount;
    const tableType = ticketData.tableType || 'Standard';
    const tableNumber = ticketData.tableNumber || 'Auto';

    // Verification Link for scanning (Change API port to Web port)
    const webIp = BASE_URL?.replace(':3001', ':8081');
    const verificationUrl = `${webIp}/ticket?bookingId=${bookingId}` +
        `&restaurantName=${encodeURIComponent(restaurantName || '')}` +
        `&date=${encodeURIComponent(ticketData.date || new Date().toISOString())}` +
        `&peopleCount=${peopleCount || ''}` +
        `&tableType=${encodeURIComponent(tableType || '')}` +
        `&tableNumber=${encodeURIComponent(tableNumber || '')}` +
        `&couponCode=${encodeURIComponent(ticketData.couponCode || '')}` +
        `&discountAmount=${ticketData.discountAmount || 0}`;

    const formatThaiDate = (d: Date) => {
        return d.toLocaleDateString('th-TH', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const formatTime = (d: Date) => {
        return d.toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    };

    if (loading) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#fff" />
                <Text style={{ color: '#fff', marginTop: 10 }}>กำลังดึงข้อมูลตั๋ว...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Header / StatusBar spacer */}
            <View style={styles.statusBarSpacer} />

            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.replace('/')} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>ตั๋วการจองของคุณ</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.ticketCard}>
                    {/* Top Section: Success Header */}
                    <View style={styles.ticketTop}>
                        <View style={styles.successBadge}>
                            <Ionicons name="checkmark-circle" size={50} color="#fff" />
                        </View>
                        <Text style={styles.statusLabel}>การจองเสร็จสมบูรณ์</Text>
                        <Text style={styles.restaurantMainName}>{restaurantName}</Text>
                        <Text style={styles.bookingIdText}>ID: #{bookingId}</Text>
                    </View>

                    {/* Middle Section: QR Code */}
                    <View style={styles.qrContainer}>
                        <View style={styles.qrInner}>
                            <QRCode
                                value={verificationUrl}
                                size={160}
                                color="#1A1A1A"
                                backgroundColor="transparent"
                            />
                        </View>
                        <Text style={styles.qrHelperText}>แสดง QR Code นี้แก่พนักงานเพื่อยืนยันตัวตน</Text>
                    </View>

                    {/* Ticket "Cutout" Separator */}
                    <View style={styles.separatorContainer}>
                        <View style={styles.cutoutLeft} />
                        <View style={styles.dashedLine} />
                        <View style={styles.cutoutRight} />
                    </View>

                    {/* Bottom Section: Details Grid */}
                    <View style={styles.detailsContainer}>
                        <View style={styles.detailRow}>
                            <View style={styles.detailBox}>
                                <Text style={styles.detailLabel}>วันที่</Text>
                                <Text style={styles.detailValue}>{formatThaiDate(date)}</Text>
                            </View>
                        </View>

                        <View style={styles.gridRow}>
                            <View style={[styles.detailBox, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>เวลา</Text>
                                <Text style={styles.detailValue}>{formatTime(date)} น.</Text>
                            </View>
                            <View style={[styles.detailBox, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>จำนวนคน</Text>
                                <Text style={styles.detailValue}>{peopleCount} ที่นั่ง</Text>
                            </View>
                        </View>

                        <View style={styles.gridRow}>
                            <View style={[styles.detailBox, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>หมายเลขโต๊ะ</Text>
                                <Text style={[styles.detailValue, { color: '#FF6B00' }]}>{tableNumber}</Text>
                            </View>
                            <View style={[styles.detailBox, { flex: 1 }]}>
                                <Text style={styles.detailLabel}>ประเภทโต๊ะ</Text>
                                <Text style={styles.detailValue}>{tableType}</Text>
                            </View>
                        </View>

                        <View style={styles.detailRow}>
                            <View style={styles.detailBox}>
                                <Text style={styles.detailLabel}>ชื่อลูกค้า</Text>
                                <Text style={styles.detailValue}>{user?.username || 'Guest Customer'}</Text>
                            </View>
                        </View>

                        {ticketData.discountAmount > 0 && (
                            <View style={[styles.detailRow, styles.discountSection]}>
                                <View style={styles.detailBox}>
                                    <Text style={[styles.detailLabel, { color: '#34C759' }]}>ส่วนลด (คูปอง: {ticketData.couponCode})</Text>
                                    <Text style={[styles.detailValue, { color: '#34C759' }]}>- {ticketData.discountAmount} {ticketData.discountType === 'percent' ? '%' : 'บาท'}</Text>
                                </View>
                            </View>
                        )}
                    </View>

                    {/* Branding / Footer */}
                    <View style={styles.ticketFooter}>
                        <Text style={styles.footerNote}>ขอบคุณที่ใช้บริการ FIND FIND</Text>
                        <MaterialCommunityIcons name="star-face" size={20} color="#FF6B00" />
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.doneButton}
                    onPress={() => router.replace('/')}
                >
                    <Text style={styles.doneButtonText}>กลับไปหน้าหลัก</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FF6B00', // Premium Orange
    },
    statusBarSpacer: {
        height: Platform.OS === 'ios' ? 44 : 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        height: 60,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '900',
    },
    scrollContent: {
        padding: 24,
    },
    ticketCard: {
        backgroundColor: '#fff',
        borderRadius: 30,
        width: '100%',
        maxWidth: 450,
        alignSelf: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
        elevation: 10,
    },
    ticketTop: {
        padding: 30,
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    successBadge: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#4CD964',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        shadowColor: '#4CD964',
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
    statusLabel: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#4CD964',
        letterSpacing: 1,
        marginBottom: 8,
    },
    restaurantMainName: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1A1A1A',
        textAlign: 'center',
    },
    bookingIdText: {
        fontSize: 12,
        color: '#666',
        marginTop: 5,
        fontWeight: '600',
    },
    qrContainer: {
        padding: 30,
        alignItems: 'center',
    },
    qrInner: {
        padding: 15,
        borderColor: '#f2f2f2',
        borderWidth: 1,
        borderRadius: 20,
        backgroundColor: '#fff',
    },
    qrHelperText: {
        marginTop: 15,
        fontSize: 12,
        color: '#999',
        textAlign: 'center',
        fontWeight: '600',
    },
    separatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 20,
        overflow: 'visible',
    },
    cutoutLeft: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#FF6B00',
        marginLeft: -15,
    },
    cutoutRight: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: '#FF6B00',
        marginRight: -15,
    },
    dashedLine: {
        flex: 1,
        height: 1,
        borderWidth: 1.5,
        borderRadius: 1,
        borderColor: '#f0f0f0',
        borderStyle: 'dashed',
    },
    detailsContainer: {
        padding: 30,
    },
    detailRow: {
        marginBottom: 20,
    },
    gridRow: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 20,
    },
    detailBox: {
        justifyContent: 'center',
    },
    detailLabel: {
        fontSize: 12,
        color: '#999',
        fontWeight: '600',
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 15,
        fontWeight: '900',
        color: '#333',
    },
    discountSection: {
        backgroundColor: '#f1fcf4',
        padding: 15,
        borderRadius: 15,
        marginTop: 10,
    },
    ticketFooter: {
        padding: 20,
        backgroundColor: '#FAFAFA',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    footerNote: {
        fontSize: 12,
        color: '#666',
        fontWeight: 'bold',
    },
    doneButton: {
        marginTop: 30,
        backgroundColor: '#fff',
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
    },
    doneButtonText: {
        color: '#FF6B00',
        fontSize: 16,
        fontWeight: '900',
    },
});
