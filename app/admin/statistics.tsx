import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

interface RestaurantRank {
    id: number;
    name: string;
    booking_count: number;
    district: string;
}

export default function StatisticsScreen() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const [ranking, setRanking] = useState<RestaurantRank[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (authLoading) return;
        fetchRanking();
    }, [authLoading]);

    const fetchRanking = async () => {
        try {
            setLoading(true);
            const response = await api.get('/restaurants/popularity');
            setRanking(response.data);
        } catch (error) {
            console.error('Error fetching ranking:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item, index }: { item: RestaurantRank, index: number }) => (
        <View style={styles.rankCard}>
            <View style={styles.rankVisual}>
                <View style={[styles.rankCircle, index === 0 ? styles.rankGold : index === 1 ? styles.rankSilver : index === 2 ? styles.rankBronze : styles.rankDefault]}>
                    {index < 3 ? (
                        <Ionicons name="trophy" size={16} color={index === 0 ? '#EAB308' : index === 1 ? '#64748B' : '#B45309'} />
                    ) : (
                        <Text style={styles.rankNumText}>{index + 1}</Text>
                    )}
                </View>
                {index < 2 && <View style={styles.rankLine} />}
            </View>

            <View style={styles.cardMain}>
                <View style={styles.cardInfo}>
                    <Text style={styles.resName}>{item.name}</Text>
                    <View style={styles.locRow}>
                        <Ionicons name="location-outline" size={12} color="#94A3B8" />
                        <Text style={styles.locText}>{item.district || 'ไม่ระบุย่าน'}</Text>
                    </View>
                </View>

                <View style={styles.statBox}>
                    <Text style={styles.statVal}>{item.booking_count}</Text>
                    <Text style={styles.statLab}>การจอง</Text>
                </View>
            </View>
        </View>
    );

    if (authLoading || (loading && ranking.length === 0)) {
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
                    <Text style={styles.headerTitle}>สถิติยอดความนิยม</Text>
                    <Text style={styles.headerSubtitle}>อันดับร้านอาหารที่มีการจองสูงสุด</Text>
                </View>
                <TouchableOpacity style={styles.refreshBtn} onPress={fetchRanking}>
                    <Ionicons name="refresh" size={24} color="#0EA5E9" />
                </TouchableOpacity>
            </View>

            <View style={styles.topSection}>
                <View style={[styles.summaryBox, { backgroundColor: '#F0F9FF' }]}>
                    <View style={styles.summaryIcon}>
                        <Ionicons name="trending-up" size={24} color="#0EA5E9" />
                    </View>
                    <View>
                        <Text style={styles.summaryTitle}>ร้านอันดับ 1</Text>
                        <Text style={styles.summaryVal}>{ranking[0]?.name || '-'}</Text>
                    </View>
                </View>
            </View>

            <FlatList
                data={ranking}
                renderItem={renderItem}
                keyExtractor={item => item.id.toString()}
                contentContainerStyle={styles.listContainer}
                ListEmptyComponent={
                    <View style={styles.emptyView}>
                        <Ionicons name="bar-chart-outline" size={64} color="#CBD5E1" />
                        <Text style={styles.emptyText}>ไม่พบข้อมูลสถิติ</Text>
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

    topSection: { padding: 20 },
    summaryBox: { padding: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 15 },
    summaryIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#FFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10 },
    summaryTitle: { fontSize: 13, fontWeight: '800', color: '#475569', textTransform: 'uppercase' },
    summaryVal: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginTop: 2 },

    listContainer: { padding: 20, paddingTop: 0 },
    rankCard: { flexDirection: 'row', gap: 15, marginBottom: 15 },
    rankVisual: { alignItems: 'center', width: 40 },
    rankCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
    rankGold: { backgroundColor: '#FEF9C3', borderWidth: 1, borderColor: '#FEF08A' },
    rankSilver: { backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#E2E8F0' },
    rankBronze: { backgroundColor: '#FFEDD5', borderWidth: 1, borderColor: '#FED7AA' },
    rankDefault: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#F1F5F9' },
    rankNumText: { fontSize: 14, fontWeight: '800', color: '#64748B' },
    rankLine: { width: 2, flex: 1, backgroundColor: '#F1F5F9', marginTop: -5, marginBottom: -15 },

    cardMain: { flex: 1, backgroundColor: '#FFF', borderRadius: 20, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', elevation: 2, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    cardInfo: { flex: 1, gap: 4 },
    resName: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
    locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    locText: { fontSize: 13, color: '#475569', fontWeight: '700' },
    statBox: { alignItems: 'flex-end' },
    statVal: { fontSize: 20, fontWeight: '900', color: '#0EA5E9' },
    statLab: { fontSize: 10, color: '#475569', fontWeight: '800', textTransform: 'uppercase' },

    emptyView: { padding: 80, alignItems: 'center', justifyContent: 'center' },
    emptyText: { marginTop: 16, color: '#64748B', fontSize: 16, fontWeight: '600' },
});
