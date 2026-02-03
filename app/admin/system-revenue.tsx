import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

const { width } = Dimensions.get('window');
const CHART_HEIGHT = 200;
const CHART_PADDING = 40;

export default function SystemRevenue() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<{ monthly: any[], recent: any[] }>({ monthly: [], recent: [] });

    // Animation shared value
    const chartProgress = useSharedValue(0);

    const fetchData = async () => {
        try {
            setLoading(true);
            const response = await api.get('/restaurants/admin/revenue');
            setData(response.data);
            chartProgress.value = 0;
            // Trigger animation
            setTimeout(() => {
                chartProgress.value = withTiming(1, { duration: 1500 });
            }, 300);
        } catch (error) {
            console.error('Error fetching revenue data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (authLoading) return;

        if (user && user.role === 'admin') {
            fetchData();
        } else if (user) {
            // delay slightly to ensure navigation is ready
            const timer = setTimeout(() => router.replace('/admin'), 0);
            return () => clearTimeout(timer);
        }
    }, [user, authLoading]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(amount);
    };

    // Chart component
    const RevenueChart = ({ monthlyData }: { monthlyData: any[] }) => {
        if (!monthlyData || monthlyData.length === 0) return null;

        const maxRevenue = Math.max(...monthlyData.map(d => parseFloat(d.revenue)), 10000);
        const chartWidth = width - 40;
        const stepX = (chartWidth - CHART_PADDING * 2) / (monthlyData.length - 1 || 1);

        const points = monthlyData.map((d, i) => {
            const x = CHART_PADDING + i * stepX;
            const y = CHART_HEIGHT - CHART_PADDING - (parseFloat(d.revenue) / maxRevenue) * (CHART_HEIGHT - CHART_PADDING * 2);
            return { x, y };
        });

        let pathD = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            // Bezier curve for smoothness
            const prev = points[i - 1];
            const curr = points[i];
            const cp1x = prev.x + (curr.x - prev.x) / 2;
            pathD += ` C ${cp1x} ${prev.y}, ${cp1x} ${curr.y}, ${curr.x} ${curr.y}`;
        }

        const areaD = `${pathD} L ${points[points.length - 1].x} ${CHART_HEIGHT - CHART_PADDING} L ${points[0].x} ${CHART_HEIGHT - CHART_PADDING} Z`;

        return (
            <View style={styles.chartContainer}>
                <Svg height={CHART_HEIGHT} width={chartWidth}>
                    <Defs>
                        <LinearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                            <Stop offset="0" stopColor="#F5A623" stopOpacity="0.4" />
                            <Stop offset="1" stopColor="#F5A623" stopOpacity="0" />
                        </LinearGradient>
                    </Defs>

                    {/* Grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((p, i) => (
                        <Rect
                            key={i}
                            x={CHART_PADDING}
                            y={CHART_PADDING + p * (CHART_HEIGHT - CHART_PADDING * 2)}
                            width={chartWidth - CHART_PADDING * 2}
                            height={0.5}
                            fill="rgba(0,0,0,0.05)"
                        />
                    ))}

                    {/* Area fill */}
                    <Path d={areaD} fill="url(#gradient)" />

                    {/* Line path */}
                    <Path
                        d={pathD}
                        fill="none"
                        stroke="#F5A623"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {/* Points and labels */}
                    {points.map((p, i) => (
                        <React.Fragment key={i}>
                            <Rect
                                x={p.x - 4}
                                y={p.y - 4}
                                width={8}
                                height={8}
                                rx={4}
                                fill="#fff"
                                stroke="#F5A623"
                                strokeWidth="2"
                            />
                            {i % 2 === 0 && (
                                <SvgText
                                    x={p.x}
                                    y={CHART_HEIGHT - 10}
                                    fontSize="10"
                                    fill="#94A3B8"
                                    textAnchor="middle"
                                >
                                    {monthlyData[i].month.split('-')[1]}/{monthlyData[i].month.split('-')[0].slice(2)}
                                </SvgText>
                            )}
                        </React.Fragment>
                    ))}
                </Svg>
            </View>
        );
    };

    if (authLoading || loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#F5A623" />
                <Text style={styles.loadingText}>กำลังโหลดข้อมูลรายได้...</Text>
            </View>
        );
    }

    const totalRevenue = data.monthly.reduce((sum, d) => sum + parseFloat(d.revenue), 0);
    const avgRevenue = data.monthly.length > 0 ? totalRevenue / data.monthly.length : 0;
    const peakMonth = data.monthly.length > 0 ? [...data.monthly].sort((a, b) => b.revenue - a.revenue)[0] : null;

    return (
        <ScrollView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#1E293B" />
                </TouchableOpacity>
                <View>
                    <Text style={styles.headerTitle}>รายได้ของระบบ</Text>
                    <Text style={styles.headerSubtitle}>System Revenue Overview</Text>
                </View>
                <View style={styles.headerRight}>
                    <Ionicons name="stats-chart" size={24} color="#F5A623" />
                </View>
            </View>

            <View style={styles.summaryCard}>
                <View style={styles.summaryContent}>
                    <Text style={styles.summaryLabel}>รายได้รวมทั้งหมด</Text>
                    <Text style={styles.summaryValue}>{formatCurrency(totalRevenue)}</Text>
                    <View style={styles.summaryFooter}>
                        <View style={styles.trendBadge}>
                            <Ionicons name="trending-up" size={16} color="#4CD964" />
                            <Text style={styles.trendText}>+12.5% เดือนนี้</Text>
                        </View>
                        <Text style={styles.countText}>{data.monthly.length} เดือนที่แสดง</Text>
                    </View>
                </View>
            </View>

            <View style={styles.statsGrid}>
                <View style={styles.miniStatCard}>
                    <Text style={styles.miniStatLabel}>รายได้เฉลี่ย/เดือน</Text>
                    <Text style={styles.miniStatValue}>{formatCurrency(avgRevenue)}</Text>
                </View>
                <View style={styles.miniStatCard}>
                    <Text style={styles.miniStatLabel}>เดือนที่สูงสุด</Text>
                    <Text style={styles.miniStatValue}>{peakMonth ? peakMonth.month : '-'}</Text>
                    <Text style={styles.miniStatSub}>{peakMonth ? formatCurrency(parseFloat(peakMonth.revenue)) : ''}</Text>
                </View>
            </View>

            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>กราฟรายได้รายเดือน</Text>
                    <TouchableOpacity onPress={fetchData}>
                        <Ionicons name="refresh" size={20} color="#F5A623" />
                    </TouchableOpacity>
                </View>
                <RevenueChart monthlyData={data.monthly} />
            </View>

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>ธุรกรรมล่าสุด</Text>
                {data.recent.map((item, index) => (
                    <View key={item.id} style={styles.transactionCard}>
                        <View style={[styles.tranIcon, { backgroundColor: index % 2 === 0 ? '#F0F9FF' : '#FFF7ED' }]}>
                            <Ionicons name="restaurant" size={20} color={index % 2 === 0 ? '#0EA5E9' : '#F5A623'} />
                        </View>
                        <View style={styles.tranInfo}>
                            <Text style={styles.tranName}>{item.restaurant_name}</Text>
                            <Text style={styles.tranDate}>{new Date(item.payment_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</Text>
                        </View>
                        <View style={styles.tranAmount}>
                            <Text style={styles.amountValue}>+{formatCurrency(parseFloat(item.amount))}</Text>
                            <View style={styles.statusBadge}>
                                <Text style={styles.statusText}>สำเร็จ</Text>
                            </View>
                        </View>
                    </View>
                ))}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFAFA',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    loadingText: {
        marginTop: 10,
        color: '#666',
        fontSize: 16,
    },
    header: {
        backgroundColor: '#FFFFFF',
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(0,0,0,0.03)',
    },
    backBtn: {
        marginRight: 15,
        padding: 8,
        backgroundColor: '#F8F9FA',
        borderRadius: 12,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1E293B',
        letterSpacing: -0.5,
    },
    headerSubtitle: {
        fontSize: 13,
        color: '#94A3B8',
        marginTop: 2,
        fontWeight: '500',
    },
    headerRight: {
        marginLeft: 'auto',
        backgroundColor: '#FFF7ED',
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(245, 166, 35, 0.1)',
    },
    summaryCard: {
        margin: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 25,
        elevation: 4,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    summaryContent: {
        alignItems: 'center',
    },
    summaryLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    summaryValue: {
        fontSize: 36,
        fontWeight: '800',
        color: '#1E293B',
        marginVertical: 12,
        letterSpacing: -1,
    },
    summaryFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
        marginTop: 20,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    trendBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#DCFCE7',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 4,
    },
    trendText: {
        fontSize: 12,
        color: '#15803D',
        fontWeight: '700',
    },
    countText: {
        fontSize: 12,
        color: '#94A3B8',
        fontWeight: '500',
    },
    section: {
        paddingHorizontal: 20,
        marginBottom: 30,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
        letterSpacing: -0.5,
    },
    chartContainer: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 15,
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    transactionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        padding: 16,
        borderRadius: 20,
        marginBottom: 12,
        elevation: 0,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    tranIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    tranInfo: {
        flex: 1,
        marginLeft: 16,
    },
    tranName: {
        fontSize: 15,
        fontWeight: '700',
        color: '#1E293B',
    },
    tranDate: {
        fontSize: 11,
        color: '#94A3B8',
        marginTop: 4,
        fontWeight: '500',
    },
    tranAmount: {
        alignItems: 'flex-end',
    },
    amountValue: {
        fontSize: 16,
        fontWeight: '700',
        color: '#059669', // Emerald 600
        letterSpacing: -0.5,
    },
    statusBadge: {
        backgroundColor: '#DCFCE7',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
        marginTop: 4,
    },
    statusText: {
        fontSize: 10,
        color: '#15803D',
        fontWeight: '700',
    },
    statsGrid: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 15,
        marginBottom: 25,
    },
    miniStatCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 20,
        elevation: 2,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 15,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.02)',
    },
    miniStatLabel: {
        fontSize: 11,
        color: '#94A3B8',
        marginBottom: 8,
        fontWeight: '600',
        textTransform: 'uppercase',
    },
    miniStatValue: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1E293B',
        letterSpacing: -0.5,
    },
    miniStatSub: {
        fontSize: 11,
        color: '#F5A623',
        marginTop: 4,
        fontWeight: '700',
    },
});
