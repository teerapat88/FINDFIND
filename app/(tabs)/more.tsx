import { AuthContext } from '@/context/AuthContext';
import { BASE_URL } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { useContext } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function MoreScreen() {
    const router = useRouter();
    const { user } = useContext(AuthContext);
    const pathname = usePathname();

    const menuItems = [
        {
            id: 'account',
            title: 'จัดการบัญชี',
            subtitle: 'แก้ไขข้อมูลส่วนตัว, เปลี่ยนรหัสผ่าน',
            icon: 'person-circle-outline',
            color: '#FF6B00',
            onPress: () => router.push('/profile')
        },
        {
            id: 'language',
            title: 'ภาษา / Language',
            subtitle: 'ไทย, English',
            icon: 'language-outline',
            color: '#4CD964',
            onPress: () => Alert.alert('กำลังพัฒนา', 'ฟีเจอร์เปลี่ยนภาษากำลังอยู่ระหว่างการพัฒนาค่ะ')
        },
        {
            id: 'contact',
            title: 'ติดต่อเรา',
            subtitle: 'Email, Call Center',
            icon: 'call-outline',
            color: '#5856D6',
            onPress: () => Alert.alert('Contact Us', 'Call Center: 093-394-0192 \nEmail: teerapatts888@gmail.com')
        },
        {
            id: 'faq',
            title: 'คำถามที่พบบ่อย',
            subtitle: 'วิธีการจอง, การชำระเงิน',
            icon: 'help-circle-outline',
            color: '#FF9500',
            onPress: () => Alert.alert('FAQ', 'ระบบ FAQ กำลังจะมาถึงเร็วๆ นี้')
        }
    ];

    const renderWebNavbar = () => (
        <View style={styles.webNavbar}>
            <View style={styles.webNavContent}>
                <TouchableOpacity onPress={() => router.push('/')}>
                    <Text style={styles.webLogo}>FIND FIND</Text>
                </TouchableOpacity>

                <View style={styles.webNavActions}>
                    <TouchableOpacity
                        style={[styles.webNavBtn, pathname === '/' && styles.webNavBtnActive]}
                        onPress={() => router.push('/')}
                    >
                        <Text style={[styles.webNavBtnText, pathname === '/' && styles.webNavBtnTextActive]}>หน้าแรก</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.webNavBtn, pathname.includes('/more') && styles.webNavBtnActive]}
                        onPress={() => router.push('/more')}
                    >
                        <Text style={[styles.webNavBtnText, pathname.includes('/more') && styles.webNavBtnTextActive]}>เมนูอื่นๆ</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.webProfileBtn}
                        onPress={() => user ? router.push('/profile') : router.push('/login')}
                    >
                        {user?.profile_image ? (
                            <Image source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}` }} style={styles.webProfileImg} />
                        ) : (
                            <Ionicons name="person-circle-outline" size={32} color="#333" />
                        )}
                        <Text style={styles.webProfileText}>{user ? user.username : 'เข้าสู่ระบบ'}</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.root}>
            {Platform.OS === 'web' && renderWebNavbar()}

            <ScrollView
                style={styles.container}
                contentContainerStyle={Platform.OS === 'web' ? styles.webContentContainer : null}
            >
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>การตั้งค่าและอื่นๆ</Text>
                    <Text style={styles.headerSubtitle}>จัดการข้อมูลบัญชีของคุณและติดต่อเรา</Text>
                </View>

                <View style={styles.menuContainer}>
                    {menuItems.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            style={[styles.menuItem, Platform.OS === 'web' && styles.webMenuItem]}
                            onPress={item.onPress}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.iconContainer, { backgroundColor: `${item.color}15` }]}>
                                <Ionicons name={item.icon as any} size={26} color={item.color} />
                            </View>
                            <View style={styles.textContainer}>
                                <Text style={styles.menuTitle}>{item.title}</Text>
                                <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={24} color="#eee" />
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.version}>Version 1.0.0 (Stable)</Text>
                    <Text style={styles.copyright}>© 2024 FIND FIND Team</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#F8F9FA',
    },
    container: {
        flex: 1,
    },
    webContentContainer: {
        maxWidth: 900,
        width: '100%',
        alignSelf: 'center',
        paddingVertical: 50,
    },
    // WEB NAVBAR
    webNavbar: {
        backgroundColor: '#fff',
        height: 85,
        justifyContent: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        paddingHorizontal: 40,
    } as any,
    webNavContent: {
        flexDirection: 'row',
        alignItems: 'center',
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
    },
    webLogo: {
        fontSize: 30,
        fontWeight: '900',
        color: '#FF6B00',
        marginRight: 50,
        letterSpacing: -1,
    },
    webNavActions: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 'auto',
        gap: 35,
    },
    webNavBtn: {
        paddingVertical: 12,
        borderBottomWidth: 3,
        borderBottomColor: 'transparent',
    },
    webNavBtnActive: {
        borderBottomColor: '#FF6B00',
    },
    webNavBtnText: {
        fontSize: 16,
        color: '#666',
        fontWeight: '600',
    },
    webNavBtnTextActive: {
        color: '#FF6B00',
        fontWeight: '800',
    },
    webProfileBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#f8f9fa',
        paddingVertical: 6,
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

    // CONTENT
    header: {
        paddingTop: Platform.OS === 'web' ? 0 : 70,
        paddingBottom: 30,
        paddingHorizontal: 25,
        backgroundColor: Platform.OS === 'web' ? 'transparent' : '#fff',
        borderBottomWidth: Platform.OS === 'web' ? 0 : 1,
        borderBottomColor: '#f0f0f0',
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1a1a1a',
    },
    headerSubtitle: {
        fontSize: 16,
        color: '#888',
        marginTop: 5,
    },
    menuContainer: {
        padding: 25,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 20,
        borderRadius: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 5,
    },
    webMenuItem: {
        padding: 25,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    iconContainer: {
        width: 55,
        height: 55,
        borderRadius: 18,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 20,
    },
    textContainer: {
        flex: 1,
    },
    menuTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#333',
        marginBottom: 4,
    },
    menuSubtitle: {
        fontSize: 14,
        color: '#999',
    },
    footer: {
        padding: 40,
        alignItems: 'center',
        gap: 5,
    },
    version: {
        color: '#bbb',
        fontSize: 14,
        fontWeight: '600',
    },
    copyright: {
        color: '#ddd',
        fontSize: 12,
    }
});
