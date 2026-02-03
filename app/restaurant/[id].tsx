import { AuthContext } from '@/context/AuthContext';
import api, { BASE_URL } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function RestaurantDetailScreen() {
    const params = useLocalSearchParams();
    const router = useRouter();
    const { user } = useContext(AuthContext);
    const [restaurant, setRestaurant] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchRestaurantDetails();
    }, [params.id]);

    const fetchRestaurantDetails = async () => {
        try {
            setLoading(true);
            const response = await api.get(`/restaurants/${params.id}`);
            setRestaurant(response.data);
        } catch (error) {
            console.error('Error fetching restaurant:', error);
            Alert.alert('Error', 'ไม่สามารถโหลดข้อมูลรายละเอียดร้านได้');
        } finally {
            setLoading(false);
        }
    };

    const getImageUrl = (imagePath?: string) => {
        if (!imagePath) return 'https://via.placeholder.com/600x400';
        if (imagePath.startsWith('http')) return imagePath;
        const normalizedPath = imagePath.replace(/\\/g, '/');
        const path = normalizedPath.startsWith('/') ? normalizedPath.slice(1) : normalizedPath;
        return `${BASE_URL}/${path}`;
    };

    const openMap = () => {
        const lat = restaurant?.latitude || 13.7563;
        const lng = restaurant?.longitude || 100.5018;

        // ใช้ URL มาตรฐานของ Google Maps ที่รองรับทุก Platform (iOS, Android, Web)
        // ข้อดีคือจะเปิดเป็น App ถ้ามีเครื่อง หรือเปิด Browser ถ้าไม่มี
        const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

        Linking.openURL(url).catch(err => {
            console.error('Error opening map:', err);
            Alert.alert('Error', 'ไม่สามารถเปิดแผนที่ได้ในขณะนี้');
        });
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#FF6B00" />
                <Text style={styles.loadingText}>กำลังเตรียมข้อมูลร้านอาหาร...</Text>
            </View>
        );
    }

    const imageUrl = getImageUrl(restaurant?.image);

    // Map Component for Web
    const WebMap = () => {
        const lat = restaurant?.latitude || 13.7563;
        const lng = restaurant?.longitude || 100.5018;
        return (
            <View style={styles.webMapContainer}>
                <iframe
                    width="100%"
                    height="350"
                    frameBorder="0"
                    style={{ border: 0, borderRadius: 20 }}
                    src={`https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`}
                    allowFullScreen
                ></iframe>
            </View>
        );
    };

    if (Platform.OS === 'web') {
        return (
            <ScrollView style={styles.webRoot} showsVerticalScrollIndicator={false}>
                {/* Web Navbar */}
                <View style={[styles.webNavbar, { position: 'static' }]}>
                    <View style={styles.webNavContent}>
                        <TouchableOpacity onPress={() => router.push('/')} style={styles.webLogoContainer}>
                            <Image source={require('@/assets/images/logo.png')} style={styles.webLogoImage} />
                        </TouchableOpacity>
                        <View style={styles.webNavActions}>
                            <TouchableOpacity style={styles.webNavBtn} onPress={() => router.push('/')}>
                                <Text style={styles.webNavBtnText}>หน้าแรก</Text>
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

                {/* Web Detail Layout */}
                <View style={styles.webContainer}>
                    <View style={styles.webHeaderRow}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.webBackBtn}>
                            <Ionicons name="arrow-back" size={20} color="#666" />
                            <Text style={styles.webBackText}>กลับไปหน้าค้นหา</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.webDetailGrid}>
                        {/* Image Section */}
                        <View style={styles.webImageSection}>
                            <Image source={{ uri: imageUrl }} style={styles.webBigImage} />

                            <Text style={[styles.webSectionTitle, { marginTop: 40, marginBottom: 20 }]}>ตำแหน่งที่ตั้ง</Text>
                            <WebMap />
                            <TouchableOpacity style={styles.webMapLink} onPress={openMap}>
                                <Ionicons name="map-outline" size={18} color="#FF6B00" />
                                <Text style={styles.webMapLinkText}>ดูบน Google Maps ขนาดใหญ่</Text>
                            </TouchableOpacity>

                            {restaurant.gallery && restaurant.gallery.length > 0 && (
                                <View style={{ marginTop: 40 }}>
                                    <Text style={styles.webSectionTitle}>รูปภาพบรรยากาศร้าน ({restaurant.gallery.length})</Text>
                                    <View style={styles.webGalleryGrid}>
                                        {restaurant.gallery.map((img: any) => (
                                            <TouchableOpacity
                                                key={img.id}
                                                onPress={() => window.open(`${BASE_URL}/${img.image_path.replace(/\\/g, '/')}`, '_blank')}
                                                style={styles.webGalleryItem}
                                            >
                                                <Image
                                                    source={{ uri: `${BASE_URL}/${img.image_path.replace(/\\/g, '/')}` }}
                                                    style={styles.webGalleryImage}
                                                />
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>
                            )}
                        </View>

                        {/* Info Section */}
                        <View style={styles.webInfoSection}>
                            <View style={styles.webBadge}>
                                <Text style={styles.webBadgeText}>{restaurant.district || 'กรุงเทพมหานคร'}</Text>
                            </View>
                            <Text style={styles.webName}>{restaurant.name}</Text>

                            <View style={styles.webRatingSection}>
                                <View style={styles.webStars}>
                                    {[1, 2, 3, 4, 5].map(i => <Ionicons key={i} name="star" size={18} color="#FFD700" />)}
                                </View>
                                <Text style={styles.webRatingScore}>4.8</Text>
                                <Text style={styles.webReviewCount}>(524 รีวิว)</Text>
                            </View>

                            <View style={styles.webMainInfo}>
                                <View style={styles.webInfoItem}>
                                    <Ionicons name="time-outline" size={22} color="#FF6B00" />
                                    <View>
                                        <Text style={styles.webInfoLabel}>เวลาเปิด-ปิด</Text>
                                        <Text style={styles.webInfoVal}>{restaurant.open_time} - {restaurant.close_time}</Text>
                                    </View>
                                </View>
                                <View style={styles.webInfoItem}>
                                    <Ionicons name="location-outline" size={22} color="#FF6B00" />
                                    <View>
                                        <Text style={styles.webInfoLabel}>ย่าน / พื้นที่</Text>
                                        <Text style={styles.webInfoVal}>{restaurant.district}, กรุงเทพมหานคร</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.webDivider} />

                            <Text style={styles.webSectionTitle}>เกี่ยวกับร้าน</Text>
                            <Text style={styles.webDesc}>{restaurant.description}</Text>

                            <View style={styles.webBookingBox}>
                                <View>
                                    <Text style={styles.webPriceLabel}>ราคาเริ่มต้น</Text>
                                    <Text style={styles.webPrice}>฿{restaurant.starting_price || 0}</Text>
                                </View>
                                <TouchableOpacity
                                    style={styles.webBookCta}
                                    onPress={() => router.push({ pathname: '/booking', params: restaurant })}
                                >
                                    <Text style={styles.webBookCtaText}>จองโต๊ะตอนนี้</Text>
                                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.webFeatureList}>
                                <View style={styles.webFeature}><Ionicons name="wifi" size={16} color="#4CD964" /><Text style={styles.webFeatureText}>Free WiFi</Text></View>
                                <View style={styles.webFeature}><Ionicons name="car" size={16} color="#4CD964" /><Text style={styles.webFeatureText}>Parking</Text></View>
                                <View style={styles.webFeature}><Ionicons name="card" size={16} color="#4CD964" /><Text style={styles.webFeatureText}>Credit Card</Text></View>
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
                            <TouchableOpacity onPress={() => Alert.alert('Contact', 'Call Center: 093-394-0192')}><Text style={styles.webFooterLink}>ติดต่อเรา</Text></TouchableOpacity>
                            <TouchableOpacity><Text style={styles.webFooterLink}>คำถามที่พบบ่อย (FAQ)</Text></TouchableOpacity>
                        </View>
                    </View>
                    <View style={styles.webFooterBottom}>
                        <Text style={styles.webFooterCopyright}>© 2024 FIND FIND Restaurant Booking. All rights reserved.</Text>
                    </View>
                </View>
            </ScrollView>
        );
    }

    // Mobile Design
    return (
        <View style={styles.container}>
            <ScrollView bounces={false} style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.imageContainer}>
                    <Image source={{ uri: imageUrl }} style={styles.image} />
                    <View style={styles.headerButtons}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                            <Ionicons name="arrow-back" size={24} color="#333" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => router.push('/')} style={styles.iconButton}>
                            <Ionicons name="home" size={24} color="#FF6B00" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.contentContainer}>
                    <View style={styles.titleSection}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.name}>{restaurant.name}</Text>
                            <View style={styles.ratingRow}>
                                <Ionicons name="star" size={16} color="#FFD700" />
                                <Text style={styles.ratingText}>4.8 (524 reviews)</Text>
                                <Text style={styles.dot}>•</Text>
                                <Text style={styles.districtText}>{restaurant.district}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.infoCards}>
                        <View style={styles.infoCard}>
                            <Ionicons name="time-outline" size={20} color="#FF6B00" />
                            <Text style={styles.infoText}>{restaurant.open_time} - {restaurant.close_time}</Text>
                        </View>
                        <View style={styles.infoCard}>
                            <Ionicons name="pricetag-outline" size={20} color="#FF6B00" />
                            <Text style={styles.infoText}>฿{restaurant.starting_price || 0}</Text>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>About</Text>
                    <Text style={styles.description}>{restaurant.description}</Text>

                    {restaurant.gallery && restaurant.gallery.length > 0 && (
                        <View>
                            <Text style={styles.sectionTitle}>Gallery</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mobileGalleryScroll}>
                                {restaurant.gallery.map((img: any) => (
                                    <Image
                                        key={img.id}
                                        source={{ uri: `${BASE_URL}/${img.image_path.replace(/\\/g, '/')}` }}
                                        style={styles.mobileGalleryImage}
                                    />
                                ))}
                            </ScrollView>
                        </View>
                    )}

                    <Text style={styles.sectionTitle}>Location</Text>
                    <TouchableOpacity style={styles.mobileMapContainer} onPress={openMap} activeOpacity={0.9}>
                        <Image
                            source={{ uri: `https://maps.googleapis.com/maps/api/staticmap?center=${restaurant.latitude},${restaurant.longitude}&zoom=15&size=600x300&markers=color:red%7Clabel:S%7C${restaurant.latitude},${restaurant.longitude}&key=YOUR_API_KEY_OR_PLACEHOLDER` }}
                            style={styles.mobileMapImage}
                        />
                        <View style={styles.mapOverlay}>
                            <View style={styles.mapBtn}>
                                <Ionicons name="map" size={20} color="#fff" />
                                <Text style={styles.mapBtnText}>Open in Google Maps</Text>
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.button}
                    onPress={() => router.push({ pathname: '/booking', params: restaurant })}
                    activeOpacity={0.8}
                >
                    <Text style={styles.buttonText}>Book a Table</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    loadingText: {
        marginTop: 15,
        fontSize: 16,
        color: '#666',
        fontWeight: '600',
    },
    // WEB STYLES
    webRoot: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    webNavbar: {
        backgroundColor: '#fff',
        height: 85,
        justifyContent: 'center',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
        paddingHorizontal: 40,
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
        width: 140,
        height: 40,
        resizeMode: 'contain',
    },
    webNavActions: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 'auto',
        gap: 35,
    },
    webNavBtn: {
        paddingVertical: 12,
    },
    webNavBtnText: {
        fontSize: 16,
        color: '#666',
        fontWeight: '600',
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
    webContainer: {
        maxWidth: 1300,
        width: '100%',
        alignSelf: 'center',
        padding: 40,
    },
    webHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 30,
    },
    webBackBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    webBackText: {
        fontSize: 16,
        color: '#666',
        fontWeight: '500',
    },
    webDetailGrid: {
        flexDirection: 'row',
        gap: 50,
        backgroundColor: '#fff',
        borderRadius: 30,
        padding: 40,
        boxShadow: '0 10px 40px rgba(0,0,0,0.05)',
    } as any,
    webImageSection: {
        flex: 1.2,
    },
    webBigImage: {
        width: '100%',
        height: 450,
        borderRadius: 24,
        resizeMode: 'cover',
    },
    webMapContainer: {
        width: '100%',
        height: 350,
        borderRadius: 20,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#eee',
    },
    webMapLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 15,
    },
    webMapLinkText: {
        color: '#FF6B00',
        fontWeight: '700',
        fontSize: 15,
        textDecorationLine: 'underline',
    },
    webInfoSection: {
        flex: 1,
    },
    webBadge: {
        backgroundColor: '#FF6B0015',
        paddingVertical: 6,
        paddingHorizontal: 15,
        borderRadius: 12,
        alignSelf: 'flex-start',
        marginBottom: 15,
    },
    webBadgeText: {
        color: '#FF6B00',
        fontWeight: '800',
        fontSize: 13,
    },
    webName: {
        fontSize: 42,
        fontWeight: '900',
        color: '#1a1a1a',
        marginBottom: 15,
    },
    webRatingSection: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 30,
    },
    webStars: {
        flexDirection: 'row',
        gap: 2,
    },
    webRatingScore: {
        fontSize: 18,
        fontWeight: '800',
        color: '#1a1a1a',
    },
    webReviewCount: {
        color: '#999',
        fontSize: 15,
    },
    webMainInfo: {
        gap: 20,
        marginBottom: 30,
    },
    webInfoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    webInfoLabel: {
        fontSize: 13,
        color: '#999',
        fontWeight: '600',
        marginBottom: 4,
    },
    webInfoVal: {
        fontSize: 16,
        color: '#333',
        fontWeight: '700',
    },
    webDivider: {
        height: 1,
        backgroundColor: '#f0f0f0',
        marginBottom: 30,
    },
    webSectionTitle: {
        fontSize: 22,
        fontWeight: '900',
        color: '#1a1a1a',
        marginBottom: 15,
    },
    webDesc: {
        fontSize: 16,
        color: '#666',
        lineHeight: 28,
        marginBottom: 40,
    },
    webBookingBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        padding: 30,
        borderRadius: 24,
        marginBottom: 30,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    webPriceLabel: {
        fontSize: 14,
        color: '#999',
        fontWeight: '600',
    },
    webPrice: {
        fontSize: 28,
        fontWeight: '900',
        color: '#FF6B00',
        marginTop: 5,
    },
    webBookCta: {
        backgroundColor: '#FF6B00',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 18,
        paddingHorizontal: 40,
        borderRadius: 15,
        boxShadow: '0 8px 25px rgba(255, 107, 0, 0.3)',
    } as any,
    webBookCtaText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '800',
    },
    webFeatureList: {
        flexDirection: 'row',
        gap: 30,
    },
    webFeature: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    webFeatureText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '700',
    },
    // FOOTER STYLES
    webFooter: {
        backgroundColor: '#fff',
        paddingVertical: 80,
        paddingHorizontal: 40,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        marginTop: 60,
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

    // MOBILE STYLES
    scrollContainer: {
        flex: 1,
    },
    imageContainer: {
        position: 'relative',
        height: 300,
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    headerButtons: {
        position: 'absolute',
        top: Platform.OS === 'android' ? 40 : 50,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#fff',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    contentContainer: {
        flex: 1,
        backgroundColor: '#fff',
        marginTop: -30,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        padding: 25,
        paddingBottom: 120,
    },
    titleSection: {
        marginBottom: 20,
    },
    name: {
        fontSize: 26,
        fontWeight: '800',
        color: '#1A1A1A',
        marginBottom: 5,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    ratingText: {
        fontSize: 14,
        color: '#333',
        fontWeight: '700',
    },
    dot: {
        color: '#ccc',
        fontSize: 14,
    },
    districtText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '600',
    },
    infoCards: {
        flexDirection: 'row',
        gap: 15,
        marginBottom: 25,
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 8,
        backgroundColor: '#FFF5EB',
        borderRadius: 20,
        gap: 5,
    },
    infoText: {
        color: '#FF6B00',
        fontWeight: '600',
        fontSize: 14,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 20,
        marginBottom: 10,
        color: '#1A1A1A',
    },
    description: {
        fontSize: 15,
        lineHeight: 24,
        color: '#666',
        marginBottom: 10,
    },
    mobileMapContainer: {
        width: '100%',
        height: 180,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: '#f0f0f0',
        borderWidth: 1,
        borderColor: '#eee',
    },
    mobileMapImage: {
        width: '100%',
        height: '100%',
    },
    mapOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    mapBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: '#FF6B00',
        paddingVertical: 10,
        paddingHorizontal: 15,
        borderRadius: 25,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 5,
        elevation: 5,
    },
    mapBtnText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        paddingBottom: Platform.OS === 'ios' ? 30 : 20,
    },
    button: {
        backgroundColor: '#FF6B00',
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#FF6B00',
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    webGalleryGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 15,
        marginTop: 10,
    },
    webGalleryItem: {
        width: 'calc(33.333% - 10px)' as any,
        aspectRatio: 1,
    },
    webGalleryImage: {
        width: '100%',
        height: '100%',
        borderRadius: 15,
        resizeMode: 'cover',
    },
    mobileGalleryScroll: {
        marginTop: 5,
    },
    mobileGalleryImage: {
        width: 150,
        height: 150,
        borderRadius: 15,
        marginRight: 10,
        resizeMode: 'cover',
    },
});
