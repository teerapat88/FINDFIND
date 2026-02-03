import Logo from '@/components/Logo';
import { AuthContext } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');
const isWeb = Platform.OS === 'web';

export default function RegisterShopScreen() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [restaurantName, setRestaurantName] = useState('');
    const [restaurantDesc, setRestaurantDesc] = useState('');
    const [houseNumber, setHouseNumber] = useState('');
    const [soi, setSoi] = useState('');
    const [subDistrict, setSubDistrict] = useState('');
    const [road, setRoad] = useState('');
    const [restaurantDistrict, setRestaurantDistrict] = useState('');
    const [openTime, setOpenTime] = useState('10:00');
    const [closeTime, setCloseTime] = useState('22:00');
    const [startingPrice, setStartingPrice] = useState('0');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { registerShopAdmin } = useContext(AuthContext);
    const router = useRouter();

    const handleRegister = async () => {
        if (!username || !email || !password || !restaurantName) {
            if (isWeb) alert('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
            else Alert.alert('ข้อผิดพลาด', 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
            return;
        }

        try {
            setIsSubmitting(true);
            setIsSubmitting(true);

            const data = {
                username,
                email,
                password,
                phone,
                restaurant_name: restaurantName,
                restaurant_description: restaurantDesc,
                house_number: houseNumber,
                soi: soi,
                sub_district: subDistrict,
                road: road,
                restaurant_district: restaurantDistrict,
                open_time: openTime,
                close_time: closeTime,
                starting_price: startingPrice
            };

            const result = await registerShopAdmin(data);

            if (result.success) {
                if (isWeb) {
                    alert('สำเร็จ: ' + result.message);
                    router.replace('/login');
                } else {
                    Alert.alert('สำเร็จ', result.message, [
                        { text: 'ตกลง', onPress: () => router.replace('/login') }
                    ]);
                }
            } else {
                if (isWeb) alert('ข้อผิดพลาด: ' + result.message);
                else Alert.alert('ข้อผิดพลาด', result.message);
            }
        } catch (err) {
            console.error('❌ HandleRegister Error:', err);
            if (isWeb) alert('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่');
            else Alert.alert('ข้อผิดพลาด', 'เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <View style={styles.root}>
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                {/* HERO SECTION */}
                <View style={isWeb ? styles.webHero : styles.mobileHero}>
                    <View style={isWeb ? styles.webHeroContent : styles.mobileHeroContent}>
                        {/* Left Side: Copywriting */}
                        <View style={isWeb ? styles.webHeroTextSide : styles.mobileHeroTextSide}>
                            <Text style={styles.brandTitle}>FIND FIND for Business</Text>
                            <Text style={styles.heroMainTitle}>ยกระดับยอดขายร้าน{'\n'}อาหารของคุณให้เติบโต</Text>

                            <Text style={styles.heroSubText}>
                                FIND FIND คืออันดับ 1 ด้านแพลตฟอร์ม จองโต๊ะอาหารออนไลน์
                                สำหรับเจ้าของร้านอาหารยุคใหม่
                            </Text>

                            <View style={styles.benefitList}>
                                <View style={styles.benefitItem}>
                                    <Ionicons name="checkmark-circle" size={24} color="#FF6B00" />
                                    <Text style={styles.benefitText}>เพิ่มช่องทางการเข้าถึงลูกค้าใหม่ๆ</Text>
                                </View>
                                <View style={styles.benefitItem}>
                                    <Ionicons name="checkmark-circle" size={24} color="#FF6B00" />
                                    <Text style={styles.benefitText}>จัดการการจองโต๊ะอย่างมืออาชีพ</Text>
                                </View>
                                <View style={styles.benefitItem}>
                                    <Ionicons name="checkmark-circle" size={24} color="#FF6B00" />
                                    <Text style={styles.benefitText}>ระบบรายงานวิเคราะห์ยอดขายและลูกค้า</Text>
                                </View>
                            </View>

                            <View style={styles.ctaPromptContainer}>
                                <Text style={styles.ctaPromptText}>ร่วมเป็นพาร์ทเนอร์กับเราเลย</Text>
                                <View style={styles.underline} />
                            </View>

                            {isWeb && (
                                <View style={styles.badgeContainer}>
                                    <View style={styles.trustBadge}>
                                        <Text style={styles.trustTitle}>Top Rated</Text>
                                        <Text style={styles.trustScore}>4.9/5</Text>
                                        <Text style={styles.trustSub}>Partner Satisfaction</Text>
                                    </View>
                                </View>
                            )}
                        </View>

                        {/* Right Side: Mockup Image */}
                        {isWeb && (
                            <View style={styles.webHeroImageSide}>
                                <Image
                                    source={require('@/assets/images/app_mockup_restaurant.png')}
                                    style={styles.heroImage}
                                    resizeMode="contain"
                                />
                            </View>
                        )}
                    </View>
                </View>

                {/* FORM SECTION */}
                <View style={styles.formSection}>
                    <View style={isWeb ? styles.webFormCard : styles.mobileFormContainer}>
                        <View style={styles.formHeader}>
                            <Logo size={80} style={{ marginBottom: 20 }} />
                            <Text style={styles.formTitle}>สมัครสมาชิกพาร์ทเนอร์</Text>
                            <Text style={styles.formSubTitle}>กรอกข้อมูลเบื้องต้นเพื่อให้เจ้าหน้าที่ติดต่อกลับ</Text>
                        </View>

                        <View style={styles.inputGrid}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>ชื่อผู้ใช้งาน (Username) *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="เช่น somchai_restaurant"
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>อีเมลผู้ติดต่อ *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="example@email.com"
                                    value={email}
                                    onChangeText={setEmail}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>รหัสผ่าน *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="รหัสผ่านสำหรับเข้าสู่ระบบ"
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>

                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>เบอร์โทรศัพท์ติดต่อ</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="08X-XXX-XXXX"
                                    value={phone}
                                    onChangeText={setPhone}
                                    keyboardType="phone-pad"
                                />
                            </View>
                        </View>

                        <View style={styles.formDivider} />

                        <Text style={styles.innerSectionTitle}>ข้อมูลร้านอาหาร</Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>ชื่อร้านอาหาร *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="ระบุชื่อร้านอาหารของคุณ"
                                value={restaurantName}
                                onChangeText={setRestaurantName}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>รายละเอียดร้านโดยย่อ</Text>
                            <TextInput
                                style={[styles.input, styles.textArea]}
                                placeholder="เล่าเรื่องราวร้านของคุณให้น่าสนใจ..."
                                value={restaurantDesc}
                                onChangeText={setRestaurantDesc}
                                multiline
                                numberOfLines={4}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>เลขที่ตั้ง / เลขที่ร้าน *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="เช่น 123/4 หรือ 99"
                                value={houseNumber}
                                onChangeText={setHouseNumber}
                            />
                        </View>

                        <View style={styles.inputGrid}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>ซอย (ถ้ามี)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="เช่น สุขุมวิท 23"
                                    value={soi}
                                    onChangeText={setSoi}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>ถนน (ถ้ามี)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="เช่น ถนนรัชดาภิเษก"
                                    value={road}
                                    onChangeText={setRoad}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGrid}>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>แขวง / ตำบล (ถ้ามี)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="เช่น คลองเตยเหนือ"
                                    value={subDistrict}
                                    onChangeText={setSubDistrict}
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>เขต / อำเภอ *</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="เช่น วัฒนา หรือ สยาม"
                                    value={restaurantDistrict}
                                    onChangeText={setRestaurantDistrict}
                                />
                            </View>
                        </View>

                        <View style={styles.timeRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.inputLabel}>เวลาเปิด</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="09:00"
                                    value={openTime}
                                    onChangeText={setOpenTime}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.inputLabel}>เวลาปิด</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="22:00"
                                    value={closeTime}
                                    onChangeText={setCloseTime}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>ราคาเริ่มต้น (บาท) *</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="เช่น 299 หรือ 0"
                                value={startingPrice}
                                onChangeText={setStartingPrice}
                                keyboardType="numeric"
                            />
                        </View>
                        <TouchableOpacity
                            style={[styles.submitButton, isSubmitting && { opacity: 0.7 }]}
                            onPress={handleRegister}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <>
                                    <Text style={styles.submitButtonText}>ยืนยันการลงทะเบียนพาร์ทเนอร์</Text>
                                    <Ionicons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: 10 }} />
                                </>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => router.replace('/login')} style={styles.loginLink}>
                            <Text style={styles.loginLinkText}>มีบัญชีอยู่แล้ว? <Text style={{ color: '#FF6B00', fontWeight: 'bold' }}>เข้าสู่ระบบที่นี่</Text></Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* FOOTER */}
                <View style={styles.simpleFooter}>
                    <Text style={styles.footerText}>© 2024 FIND FIND Food & Tech. สงวนลิขสิทธิ์.</Text>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#fff',
    },
    scrollContainer: {
        flexGrow: 1,
    },
    // HERO STYLES
    webHero: {
        paddingVertical: 80,
        backgroundColor: '#fff',
        paddingHorizontal: 60,
        overflow: 'hidden',
    },
    mobileHero: {
        paddingTop: 60,
        paddingBottom: 40,
        backgroundColor: '#fff',
        paddingHorizontal: 25,
    },
    webHeroContent: {
        maxWidth: 1300,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
    },
    mobileHeroContent: {
        width: '100%',
    },
    webHeroTextSide: {
        flex: 1.2,
        paddingRight: 60,
    },
    mobileHeroTextSide: {
        width: '100%',
    },
    webHeroImageSide: {
        flex: 1,
        alignItems: 'flex-end',
    },
    heroImage: {
        width: '100%',
        height: 600,
    },
    brandTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: '#444',
        marginBottom: 15,
    },
    heroMainTitle: {
        fontSize: isWeb ? 56 : 32,
        fontWeight: '900',
        color: '#FF6B00',
        lineHeight: isWeb ? 68 : 42,
        marginBottom: 25,
    },
    heroSubText: {
        fontSize: isWeb ? 18 : 16,
        color: '#666',
        lineHeight: 28,
        marginBottom: 35,
        maxWidth: 600,
    },
    benefitList: {
        marginBottom: 40,
    },
    benefitItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 15,
    },
    benefitText: {
        fontSize: 16,
        color: '#444',
        fontWeight: '600',
    },
    ctaPromptContainer: {
        marginBottom: 30,
    },
    ctaPromptText: {
        fontSize: 24,
        fontWeight: '800',
        color: '#333',
        marginBottom: 5,
    },
    underline: {
        height: 4,
        width: 120,
        backgroundColor: '#FF6B00',
        borderRadius: 2,
    },
    badgeContainer: {
        flexDirection: 'row',
        gap: 20,
        marginTop: 20,
    },
    trustBadge: {
        backgroundColor: '#f8f9fa',
        paddingVertical: 20,
        paddingHorizontal: 30,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#eee',
        alignItems: 'center',
    },
    trustTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: '#FF6B00',
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    trustScore: {
        fontSize: 42,
        fontWeight: '900',
        color: '#1a1a1a',
        marginVertical: 4,
    },
    trustSub: {
        fontSize: 12,
        color: '#888',
        fontWeight: '600',
    },

    // FORM STYLES
    formSection: {
        paddingVertical: isWeb ? 100 : 40,
        backgroundColor: '#f8f9fa',
        paddingHorizontal: 20,
    },
    webFormCard: {
        maxWidth: 900,
        alignSelf: 'center',
        backgroundColor: '#fff',
        borderRadius: 40,
        padding: 60,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 20 },
        shadowOpacity: 0.06,
        shadowRadius: 60,
        borderWidth: 1,
        borderColor: '#eee',
        width: '100%',
    },
    mobileFormContainer: {
        width: '100%',
        backgroundColor: '#fff',
        borderRadius: 30,
        padding: 25,
    },
    formHeader: {
        alignItems: 'center',
        marginBottom: 40,
    },
    formTitle: {
        fontSize: 28,
        fontWeight: '900',
        color: '#1a1a1a',
        marginTop: 15,
        marginBottom: 8,
    },
    formSubTitle: {
        fontSize: 16,
        color: '#777',
        textAlign: 'center',
    },
    inputGrid: {
        flexDirection: isWeb ? 'row' : 'column',
        flexWrap: 'wrap',
        gap: 20,
    },
    inputGroup: {
        flex: 1,
        minWidth: isWeb ? 'calc(50% - 10px)' : '100%' as any,
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '700',
        color: '#555',
        marginBottom: 10,
        marginLeft: 4,
    },
    input: {
        height: 55,
        backgroundColor: '#fafafa',
        borderRadius: 15,
        paddingHorizontal: 20,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#eee',
        color: '#333',
    },
    textArea: {
        height: 120,
        paddingTop: 15,
        textAlignVertical: 'top',
    },
    formDivider: {
        height: 1,
        backgroundColor: '#f0f0f0',
        marginVertical: 30,
        width: '100%',
    },
    innerSectionTitle: {
        fontSize: 18,
        fontWeight: '800',
        color: '#FF6B00',
        marginBottom: 20,
    },
    timeRow: {
        flexDirection: 'row',
        gap: 20,
        marginBottom: 20,
    },
    submitButton: {
        backgroundColor: '#FF6B00',
        height: 65,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
        elevation: 4,
        shadowColor: 'rgba(255, 107, 0, 0.3)',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 1,
        shadowRadius: 30,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '900',
    },
    loginLink: {
        alignItems: 'center',
        marginTop: 25,
    },
    loginLinkText: {
        fontSize: 16,
        color: '#666',
    },
    simpleFooter: {
        paddingVertical: 40,
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
    },
    footerText: {
        fontSize: 14,
        color: '#999',
    }
});
