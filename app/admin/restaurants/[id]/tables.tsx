import { AuthContext } from '@/context/AuthContext';
import api from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useContext, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Dimensions,
    Modal,
    ScrollView,
    StyleSheet, Text, TextInput, TouchableOpacity, View
} from 'react-native';

const CELL_SIZE = 55;
const { width: windowWidth } = Dimensions.get('window');

interface Table {
    id: number;
    restaurant_id: number;
    table_number: string;
    x_pos: number;
    y_pos: number;
    capacity: number;
    type: 'standard' | 'window' | 'vip' | 'outdoor' | 'circle' | 'long';
    width: number;
    height: number;
}

interface LayoutElement {
    id: number;
    type: 'entrance' | 'counter' | 'toilet' | 'stage' | 'walkway' | 'wall_inner' | 'wall_outer' | 'text' | 'zone_indoor' | 'zone_outdoor' | 'tree' | 'chef' | 'cocktail' | 'musician';
    x_pos: number;
    y_pos: number;
    label: string;
    width: number;
    height: number;
}

export default function RestaurantTables() {
    const { user, loading: authLoading } = useContext(AuthContext);
    const router = useRouter();
    const { id: restaurantId } = useLocalSearchParams();

    const [tables, setTables] = useState<Table[]>([]);
    const [layout, setLayout] = useState<LayoutElement[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [layoutModalVisible, setLayoutModalVisible] = useState(false);
    const [editingTable, setEditingTable] = useState<Table | null>(null);
    const [editingLayout, setEditingLayout] = useState<LayoutElement | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [dragType, setDragType] = useState<'table' | 'layout' | null>(null);
    const [dragItem, setDragItem] = useState<any>(null);

    // Form fields
    const [tableNumber, setTableNumber] = useState('');
    const [capacity, setCapacity] = useState('2');
    const [type, setType] = useState<Table['type']>('standard');
    const [xPos, setXPos] = useState('1');
    const [yPos, setYPos] = useState('1');
    const [tableWidth, setTableWidth] = useState('1');
    const [tableHeight, setTableHeight] = useState('1');

    const [layoutType, setLayoutType] = useState<LayoutElement['type']>('entrance');
    const [layoutLabel, setLayoutLabel] = useState('');
    const [layoutWidth, setLayoutWidth] = useState('1');
    const [layoutHeight, setLayoutHeight] = useState('1');

    useFocusEffect(
        useCallback(() => {
            if (authLoading) return;
            fetchTables();
        }, [restaurantId, authLoading])
    );

    const fetchTables = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/restaurants/${restaurantId}/tables`);
            setTables(response.data.tables || []);
            setLayout(response.data.layout || []);
        } catch (error) {
            console.error('Error fetching tables:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!tableNumber) return Alert.alert('Error', 'กรุณาระบุเลขโต๊ะ');
        const payload = {
            table_number: tableNumber,
            capacity: parseInt(capacity),
            type,
            x_pos: parseInt(xPos),
            y_pos: parseInt(yPos),
            width: parseInt(tableWidth),
            height: parseInt(tableHeight)
        };
        try {
            if (editingTable) await api.put(`/restaurants/${restaurantId}/tables/${editingTable.id}`, payload);
            else await api.post(`/restaurants/${restaurantId}/tables`, payload);
            setModalVisible(false);
            fetchTables();
        } catch (error) {
            Alert.alert('Error', 'ไม่สามารถบันทึกข้อมูลได้');
        }
    };

    const handleSaveLayout = async () => {
        const payload = {
            type: layoutType,
            label: layoutLabel,
            x_pos: parseInt(xPos),
            y_pos: parseInt(yPos),
            width: parseInt(layoutWidth),
            height: parseInt(layoutHeight)
        };
        try {
            if (editingLayout) await api.delete(`/restaurants/layout/${editingLayout.id}`);
            await api.post(`/restaurants/${restaurantId}/layout`, payload);
            setLayoutModalVisible(false);
            fetchTables();
        } catch (error) {
            Alert.alert('Error', 'ไม่สามารถบันทึกแผนผังได้');
        }
    };

    const handleDelete = async (id: number) => {
        Alert.alert('ยืนยันการลบ', 'คุณต้องการลบข้อมูลนี้ใช่หรือไม่?', [
            { text: 'ยกเลิก', style: 'cancel' },
            {
                text: 'ลบ', style: 'destructive', onPress: async () => {
                    await api.delete(`/restaurants/${restaurantId}/tables/${id}`);
                    setModalVisible(false);
                    fetchTables();
                }
            }
        ]);
    };

    const handleGridCellPress = (x: number, y: number) => {
        if (isDragging) {
            if (dragType === 'table') openAddTable(x, y, dragItem);
            else if (dragType === 'layout') openAddLayout(x, y, dragItem);
            setIsDragging(false);
            setDragType(null);
            return;
        }
        const table = tables.find(t => t.x_pos === x && t.y_pos === y);
        const layoutEl = layout.find(l => l.x_pos === x && l.y_pos === y);
        if (table) openEdit(table);
        else if (layoutEl) openLayoutEdit(layoutEl);
        else openAddTable(x, y);
    };

    const openAddTable = (x: number, y: number, tType: any = 'standard') => {
        setEditingTable(null);
        setTableNumber(`T${tables.length + 1}`);
        setCapacity('2');
        setType(tType);
        setXPos(x.toString());
        setYPos(y.toString());
        setTableWidth('1');
        setTableHeight('1');
        setModalVisible(true);
    };

    const openEdit = (table: Table) => {
        setEditingTable(table);
        setTableNumber(table.table_number);
        setCapacity(table.capacity.toString());
        setType(table.type);
        setXPos(table.x_pos.toString());
        setYPos(table.y_pos.toString());
        setTableWidth((table.width || 1).toString());
        setTableHeight((table.height || 1).toString());
        setModalVisible(true);
    };

    const openAddLayout = (x: number, y: number, lType: any = 'entrance') => {
        setEditingLayout(null);
        setLayoutType(lType);
        setLayoutLabel('');
        setLayoutWidth('1');
        setLayoutHeight('1');
        setXPos(x.toString());
        setYPos(y.toString());
        setLayoutModalVisible(true);
    };

    const openLayoutEdit = (layoutEl: LayoutElement) => {
        setEditingLayout(layoutEl);
        setLayoutType(layoutEl.type);
        setLayoutLabel(layoutEl.label);
        setLayoutWidth((layoutEl.width || 1).toString());
        setLayoutHeight((layoutEl.height || 1).toString());
        setXPos(layoutEl.x_pos.toString());
        setYPos(layoutEl.y_pos.toString());
        setLayoutModalVisible(true);
    };

    const renderGrid = () => {
        const rows = [];
        for (let y = 1; y <= 15; y++) {
            const cells = [];
            for (let x = 1; x <= 20; x++) {
                cells.push(
                    <TouchableOpacity key={`${x}-${y}`} style={[styles.gridCell, isDragging && styles.gridHighlight]} onPress={() => handleGridCellPress(x, y)} />
                );
            }
            rows.push(<View key={`row-${y}`} style={styles.gridRow}>{cells}</View>);
        }
        return rows;
    };

    if (authLoading || (loading && tables.length === 0)) {
        return (
            <View style={styles.loadingView}>
                <ActivityIndicator size="large" color="#0EA5E9" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>ออกแบบผังร้าน</Text>
                    <Text style={styles.headerSubtitle}>จัดการตำแหน่งโต๊ะอาหาร และองค์ประกอบ</Text>
                </View>
                <View style={styles.headerActions}>
                    <TouchableOpacity style={styles.iconAction} onPress={() => { setIsDragging(true); setDragType('table'); setDragItem('standard'); }}>
                        <Ionicons name="add-circle" size={22} color="#F5A623" />
                        <Text style={styles.iconActionText}>เพิ่มโต๊ะ</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <View style={styles.mainLayout}>
                <View style={styles.sidebar}>
                    <Text style={styles.sectionLabel}>เครื่องมือช่วยเหลือ</Text>
                    <TouchableOpacity
                        style={[styles.toolItem, dragType === 'table' && styles.toolActive]}
                        onPress={() => { setIsDragging(true); setDragType('table'); setDragItem('standard'); }}
                    >
                        <Ionicons name="grid-outline" size={18} color={dragType === 'table' ? '#FFF' : '#64748B'} />
                        <Text style={[styles.toolText, dragType === 'table' && styles.toolTextActive]}>วางโต๊ะมาตรฐาน</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toolItem, dragType === 'layout' && styles.toolActive]}
                        onPress={() => { setIsDragging(true); setDragType('layout'); setDragItem('counter'); }}
                    >
                        <Ionicons name="calculator-outline" size={18} color={dragType === 'layout' ? '#FFF' : '#64748B'} />
                        <Text style={[styles.toolText, dragType === 'layout' && styles.toolTextActive]}>วางเคาน์เตอร์</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toolItem, dragType === 'layout' && styles.toolActive]}
                        onPress={() => { setIsDragging(true); setDragType('layout'); setDragItem('toilet'); }}
                    >
                        <Ionicons name="man-outline" size={18} color={dragType === 'layout' ? '#FFF' : '#64748B'} />
                        <Text style={[styles.toolText, dragType === 'layout' && styles.toolTextActive]}>วางห้องน้ำ</Text>
                    </TouchableOpacity>

                    <View style={styles.statsCard}>
                        <Text style={styles.statsVal}>{tables.length}</Text>
                        <Text style={styles.statsLab}>จำนวนโต๊ะทั้งหมด</Text>
                        <View style={styles.spacer} />
                        <Text style={styles.statsVal}>{tables.reduce((acc, t) => acc + t.capacity, 0)}</Text>
                        <Text style={styles.statsLab}>ความจุรวม (ที่นั่ง)</Text>
                    </View>
                </View>

                <View style={styles.canvasArea}>
                    <ScrollView horizontal>
                        <ScrollView>
                            <View style={styles.canvas}>
                                <View style={styles.gridLayer}>{renderGrid()}</View>

                                {tables.map(t => (
                                    <TouchableOpacity
                                        key={`table-${t.id}`}
                                        onPress={() => openEdit(t)}
                                        style={[styles.tableObj, {
                                            left: (t.x_pos - 1) * CELL_SIZE + 5,
                                            top: (t.y_pos - 1) * CELL_SIZE + 5,
                                            width: (t.width || 1) * CELL_SIZE - 10,
                                            height: (t.height || 1) * CELL_SIZE - 10,
                                            borderRadius: t.type === 'circle' ? CELL_SIZE : 12,
                                            backgroundColor: t.type === 'vip' ? '#FFF7ED' : '#FFF',
                                            borderColor: t.type === 'vip' ? '#F5A623' : '#94A3B8'
                                        }]}
                                    >
                                        <Text style={[styles.tableNum, { color: t.type === 'vip' ? '#EA580C' : '#1E293B' }]}>{t.table_number}</Text>
                                        <Text style={styles.tableCap}>{t.capacity}</Text>
                                    </TouchableOpacity>
                                ))}

                                {layout.map(l => (
                                    <TouchableOpacity
                                        key={`layout-${l.id}`}
                                        onPress={() => openLayoutEdit(l)}
                                        style={[styles.layoutObj, {
                                            left: (l.x_pos - 1) * CELL_SIZE,
                                            top: (l.y_pos - 1) * CELL_SIZE,
                                            width: (l.width || 1) * CELL_SIZE,
                                            height: (l.height || 1) * CELL_SIZE,
                                            backgroundColor: l.type === 'counter' ? '#EFF6FF' : l.type === 'toilet' ? '#FAF5FF' : '#F1F5F9'
                                        }]}
                                    >
                                        <Ionicons
                                            name={l.type === 'counter' ? 'calculator' : l.type === 'toilet' ? 'man' : 'square'}
                                            size={20}
                                            color={l.type === 'counter' ? '#3B82F6' : l.type === 'toilet' ? '#9333EA' : '#64748B'}
                                        />
                                        <Text style={styles.layoutLabText}>{l.label || l.type}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </ScrollView>
                    </ScrollView>
                </View>
            </View>

            {/* Modals for Editing */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalBackdrop}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>{editingTable ? 'แก้ไขข้อมูลโต๊ะ' : 'เพิ่มโต๊ะใหม่'}</Text>
                        <View style={styles.formGroup}>
                            <Text style={styles.label}>เลขโต๊ะ</Text>
                            <TextInput value={tableNumber} onChangeText={setTableNumber} style={styles.input} placeholder="เช่น T1" />

                            <View style={styles.row}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>ความจุ</Text>
                                    <TextInput value={capacity} onChangeText={setCapacity} style={styles.input} keyboardType="numeric" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <Text style={styles.label}>ประเภท</Text>
                                    <TouchableOpacity style={styles.input} onPress={() => setType(type === 'standard' ? 'vip' : type === 'vip' ? 'circle' : 'standard')}>
                                        <Text style={{ fontSize: 13, fontWeight: '700', textTransform: 'uppercase' }}>{type}</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <View style={styles.row}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.label}>กว้าง (X-Cells)</Text>
                                    <TextInput value={tableWidth} onChangeText={setTableWidth} style={styles.input} keyboardType="numeric" />
                                </View>
                                <View style={{ flex: 1, marginLeft: 10 }}>
                                    <Text style={styles.label}>สูง (Y-Cells)</Text>
                                    <TextInput value={tableHeight} onChangeText={setTableHeight} style={styles.input} keyboardType="numeric" />
                                </View>
                            </View>
                        </View>

                        <View style={styles.modalFooter}>
                            {editingTable && (
                                <TouchableOpacity style={styles.btnDel} onPress={() => handleDelete(editingTable.id)}>
                                    <Ionicons name="trash-outline" size={20} color="#F43F5E" />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.btnCan} onPress={() => setModalVisible(false)}><Text style={styles.btnCanText}>ยกเลิก</Text></TouchableOpacity>
                            <TouchableOpacity style={styles.btnSav} onPress={handleSave}><Text style={styles.btnSavText}>บันทึก</Text></TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FAFAFA' },
    loadingView: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 25, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F8FAFC' },
    backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginRight: 10, backgroundColor: '#F8F9FA', borderRadius: 12 },
    headerTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B' },
    headerSubtitle: { fontSize: 13, color: '#64748B', marginTop: 2 },
    headerActions: { flexDirection: 'row', gap: 10 },
    iconAction: { backgroundColor: '#FFF7ED', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#FFEDD5' },
    iconActionText: { fontSize: 12, fontWeight: '700', color: '#F5A623' },

    mainLayout: { flex: 1, flexDirection: 'row' },
    sidebar: { width: 220, backgroundColor: '#FFF', borderRightWidth: 1, borderRightColor: '#F8FAFC', padding: 20 },
    sectionLabel: { fontSize: 11, fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 15, letterSpacing: 0.5 },
    toolItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, marginBottom: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#F1F5F9' },
    toolActive: { backgroundColor: '#F5A623', borderColor: '#F5A623' },
    toolText: { fontSize: 13, fontWeight: '600', color: '#475569' },
    toolTextActive: { color: '#FFF' },
    statsCard: { marginTop: 30, padding: 20, backgroundColor: '#FFF7ED', borderRadius: 20, borderWidth: 1, borderColor: '#FFEDD5' },
    statsVal: { fontSize: 24, fontWeight: '900', color: '#F5A623' },
    statsLab: { fontSize: 11, fontWeight: '700', color: '#EA580C', marginTop: 4 },
    spacer: { height: 15 },

    canvasArea: { flex: 1, backgroundColor: '#F8FAFC' },
    canvas: { width: 1200, height: 900, backgroundColor: '#FFF', position: 'relative' },
    gridLayer: { position: 'absolute', top: 0, left: 0 },
    gridRow: { flexDirection: 'row' },
    gridCell: { width: CELL_SIZE, height: CELL_SIZE, borderWidth: 0.5, borderColor: '#F8FAFC' },
    gridHighlight: { backgroundColor: 'rgba(245, 166, 35, 0.05)' },

    tableObj: { position: 'absolute', borderWidth: 2, alignItems: 'center', justifyContent: 'center', elevation: 2, shadowColor: '#94A3B8', shadowOpacity: 0.1, shadowRadius: 10 },
    tableNum: { fontSize: 14, fontWeight: '900' },
    tableCap: { fontSize: 10, color: '#64748B', marginTop: 2 },

    layoutObj: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderStyle: 'dotted', borderWidth: 1, borderColor: '#CBD5E1' },
    layoutLabText: { fontSize: 9, fontWeight: '700', color: '#64748B', marginTop: 4, textAlign: 'center' },

    modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.4)', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modalCard: { backgroundColor: '#FFF', width: '100%', maxWidth: 400, borderRadius: 28, padding: 30, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 30, elevation: 10 },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#1E293B', marginBottom: 25, textAlign: 'center' },
    formGroup: { gap: 15 },
    row: { flexDirection: 'row' },
    label: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 8 },
    input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', padding: 14, borderRadius: 14, fontSize: 15, color: '#0F172A' },
    modalFooter: { flexDirection: 'row', gap: 10, marginTop: 30 },
    btnSav: { flex: 2, backgroundColor: '#F5A623', padding: 14, borderRadius: 14, alignItems: 'center' },
    btnSavText: { color: '#FFF', fontWeight: '800' },
    btnCan: { flex: 1, backgroundColor: '#F1F5F9', padding: 14, borderRadius: 14, alignItems: 'center' },
    btnCanText: { color: '#64748B', fontWeight: '700' },
    btnDel: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#FFF1F2', alignItems: 'center', justifyContent: 'center' },
});
