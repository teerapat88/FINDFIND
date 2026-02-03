import { AuthContext } from '@/context/AuthContext';
import api, { BASE_URL } from '@/services/api';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

// Define interfaces for TypeScript
interface Restaurant {
  id: number;
  name: string;
  description: string;
  image?: string;
  open_time: string;
  close_time: string;
  district?: string;
  latitude?: number;
  longitude?: number;
  tags?: string[];
  starting_price?: number;
  booking_count?: number; // Added for popularity ranking
}

export default function HomeScreen() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [filteredRestaurants, setFilteredRestaurants] = useState<Restaurant[]>([]);
  const [search, setSearch] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeDistrict, setActiveDistrict] = useState<string>('ทั้งหมด');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [districtSearch, setDistrictSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { user } = useContext(AuthContext);
  const router = useRouter();
  const pathname = usePathname();

  const categories = [
    { id: 1, name: 'ยอดนิยม', icon: 'fire', color: '#FF2D55' },
    { id: 2, name: 'สเต็ก', icon: 'food-steak', color: '#8E8E93' },
    { id: 3, name: 'ซูชิ', icon: 'fish', color: '#007AFF' },
    { id: 4, name: 'Pub & Bar', icon: 'beer', color: '#5856D6' },
    { id: 5, name: 'ใกล้ฉัน', icon: 'map-marker-radius', color: '#FF3B30' },
    { id: 6, name: 'โปรโมชั่น', icon: 'tag-multiple', color: '#4CD964' },
    { id: 7, name: 'คาเฟ่', icon: 'coffee', color: '#FFCC00' },
    { id: 8, name: 'ทั้งหมด', icon: 'dots-horizontal', color: '#333' },
  ];

  const districts = [
    'ทั้งหมด', 'สุขุมวิท', 'สยาม', 'สีลม', 'สาทร', 'ทองหล่อ', 'เอกมัย',
    'อารีย์', 'พญาไท', 'สยาม-สามย่าน', 'บรรทัดทอง', 'เยาวราช', 'พระนคร',
    'รัชดา', 'พระราม 9', 'ลาดพร้าว', 'เลียบด่วน', 'ทาวน์อินทาวน์',
    'เกษตร-นวมินทร์', 'รามคำแหง', 'บางนา', 'ศรีนครินทร์', 'อ่อนนุช',
    'ฝั่งธนบุรี', 'ปิ่นเกล้า', 'ราชพฤกษ์', 'พุทธมณฑล', 'แจ้งวัฒนะ',
    'วังทองหลาง', 'บางกะปิ', 'จตุจักร', 'งามวงศ์วาน', 'เจริญกรุง', 'ตลิ่งชัน', 'สายไหม'
  ];

  useEffect(() => {
    fetchRestaurants();
  }, [activeDistrict]);

  const fetchRestaurants = async (isPopular = false) => {
    try {
      setLoading(true);
      setError(null);

      let response;
      if (isPopular) {
        response = await api.get('/restaurants/popularity', {
          params: { district: activeDistrict }
        });
      } else {
        response = await api.get('/restaurants', {
          params: { district: activeDistrict }
        });
      }

      setRestaurants(response.data);
      setFilteredRestaurants(response.data);
    } catch (error: any) {
      console.error('❌ Error fetching restaurants:', error);
      setError(error.thaiMessage || error.message || 'ไม่สามารถโหลดข้อมูลร้านอาหารได้');
    } finally {
      setLoading(false);
    }
  };

  const renderLocationModal = () => (
    <Modal
      visible={showLocationModal}
      animationType="fade"
      transparent={true}
      onRequestClose={() => setShowLocationModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, Platform.OS === 'web' && styles.webModalContent]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>เลือกย่าน / พื้นที่</Text>
            <TouchableOpacity onPress={() => { setShowLocationModal(false); setDistrictSearch(''); }}>
              <Ionicons name="close" size={28} color="#333" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalSearchBox}>
            <Ionicons name="search" size={20} color="#999" />
            <TextInput
              style={styles.modalSearchInput}
              placeholder="ค้นหาย่าน หรือ พื้นที่..."
              value={districtSearch}
              onChangeText={setDistrictSearch}
              autoFocus={Platform.OS === 'web'}
            />
            {districtSearch !== '' && (
              <TouchableOpacity onPress={() => setDistrictSearch('')}>
                <Ionicons name="close-circle" size={20} color="#ccc" />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.districtScrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.districtGrid}>
              {districts.filter(d => d.includes(districtSearch)).map(dist => (
                <TouchableOpacity
                  key={dist}
                  style={[
                    styles.districtGridItem,
                    activeDistrict === dist && styles.districtGridItemActive
                  ]}
                  onPress={() => {
                    setActiveDistrict(dist);
                    setShowLocationModal(false);
                    setDistrictSearch('');
                  }}
                >
                  <Text style={[
                    styles.districtGridText,
                    activeDistrict === dist && styles.districtGridTextActive
                  ]}>
                    {dist}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );

  const handleSearch = (text: string) => {
    setSearch(text);
    filterItems(text, activeCategory);
  };

  const handleCategoryPress = (categoryName: string) => {
    const isPopular = categoryName === 'ยอดนิยม';
    const newCategory = categoryName === 'ทั้งหมด' || activeCategory === categoryName ? null : categoryName;

    setActiveCategory(newCategory);

    if (isPopular && newCategory) {
      fetchRestaurants(true);
    } else if (activeCategory === 'ยอดนิยม' && !newCategory) {
      // If was popular and now deselecting
      fetchRestaurants(false);
    } else if (newCategory !== 'ยอดนิยม') {
      // If it's a regular category and we were on popular before, or just filtering
      if (activeCategory === 'ยอดนิยม') {
        fetchRestaurants(false);
      }
      filterItems(search, newCategory);
    }
  };

  const filterItems = (searchText: string, category: string | null) => {
    let result = restaurants;
    if (searchText) {
      result = result.filter(item =>
        item.name.toLowerCase().includes(searchText.toLowerCase()) ||
        item.description.toLowerCase().includes(searchText.toLowerCase())
      );
    }
    if (category) {
      result = result.filter(item =>
        item.name.toLowerCase().includes(category.toLowerCase()) ||
        item.description.toLowerCase().includes(category.toLowerCase())
      );
    }
    setFilteredRestaurants(result);
  };

  const getImageUrl = (imagePath?: string) => {
    if (!imagePath) return 'https://via.placeholder.com/300x200';
    if (imagePath.startsWith('http')) return imagePath;
    const normalizedPath = imagePath.replace(/\\/g, '/');
    const path = normalizedPath.startsWith('/') ? normalizedPath.slice(1) : normalizedPath;
    return `${BASE_URL}/${path}`;
  };

  const renderRestaurantCard = (item: Restaurant) => (
    <TouchableOpacity
      key={item.id}
      style={Platform.OS === 'web' ? styles.webCard : styles.card}
      activeOpacity={0.9}
      onPress={() => {
        router.push({
          pathname: "/restaurant/[id]",
          params: {
            id: item.id.toString(),
            name: item.name,
            description: item.description,
            image: item.image || '',
            open_time: item.open_time,
            close_time: item.close_time,
          }
        });
      }}
    >
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: getImageUrl(item.image) }}
          style={styles.image}
        />
        {activeCategory === 'ยอดนิยม' && (
          <View style={styles.popularityBadge}>
            <Ionicons name="trophy" size={14} color="#fff" />
            <Text style={styles.popularityRankText}>อันดับ {filteredRestaurants.indexOf(item) + 1}</Text>
          </View>
        )}
        <View style={styles.timeBadge}>
          <Ionicons name="time-outline" size={14} color="#333" />
          <Text style={styles.timeText}>{item.open_time?.slice(0, 5) || 'N/A'} - {item.close_time?.slice(0, 5) || 'N/A'}</Text>
        </View>
        <View style={styles.ratingBadge}>
          <Ionicons name="star" size={12} color="#FFD700" />
          <Text style={styles.ratingText}>
            {activeCategory === 'ยอดนิยม' ? `${item.booking_count || 0} จอง` : '4.5'}
          </Text>
        </View>
      </View>

      <View style={styles.info}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <MaterialCommunityIcons name="heart-outline" size={22} color="#666" />
        </View>
        <Text style={styles.description} numberOfLines={Platform.OS === 'web' ? 2 : 1}>
          {item.description}
        </Text>

        <View style={styles.cardFooter}>
          <View style={styles.deliveryInfo}>
            <MaterialCommunityIcons name="table-chair" size={16} color="#FF6B00" />
            <Text style={styles.deliveryText}>เริ่ม ฿{item.starting_price || 0}</Text>
          </View>
          <View style={styles.bookButton}>
            <Text style={styles.bookButtonText}>จองโต๊ะ</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF6B00" />
        <Text style={styles.loadingText}>กำลังโหลดร้านอาหาร...</Text>
      </View>
    );
  }

  // Web Version Layout
  if (Platform.OS === 'web') {
    return (
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Web Header / Navbar */}
        <View style={styles.webNavbar}>
          <View style={styles.webNavContent}>
            <TouchableOpacity onPress={() => router.push('/')} style={styles.webLogoContainer}>
              <Image source={require('@/assets/images/logo.png')} style={styles.webLogoImage} />
            </TouchableOpacity>

            <View style={styles.webSearchWrap}>
              <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.webSearchBar}
                placeholder="ค้นหาร้านอาหาร, สเต็ก, อาหารญี่ปุ่น..."
                value={search}
                onChangeText={handleSearch}
              />
            </View>

            <View style={styles.webNavActions}>
              <TouchableOpacity
                style={[styles.webNavBtn, pathname === '/' && styles.webNavBtnActive]}
                onPress={() => router.push('/')}
              >
                <Text style={[styles.webNavBtnText, pathname === '/' && styles.webNavBtnTextActive]}>หน้าแรก</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.webProfileBtn}
                onPress={() => user ? router.push('/profile') : router.push('/login')}
              >
                {user?.profile_image ? (
                  <Image source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }} style={styles.webProfileImg} />
                ) : (
                  <Ionicons name="person-circle-outline" size={32} color="#333" />
                )}
                <Text style={styles.webProfileText}>{user ? user.username : 'เข้าสู่ระบบ'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Hero / Banner */}
        <View style={styles.webHero}>
          <View style={styles.webHeroContent}>
            <Text style={styles.webHeroTitle}>ให้การจองโต๊ะอาหาร{'\n'}เป็นเรื่องง่ายสำหรับคุณ</Text>
            <Text style={styles.webHeroSub}>ค้นหาร้านอาหารชั้นนำ และจองโต๊ะได้ทันทีตลอด 24 ชั่วโมง พร้อมรับโปรโมชั่นพิเศษ</Text>
            <View style={styles.webHeroCtaContainer}>
              <TouchableOpacity style={styles.webHeroCta} onPress={() => fetchRestaurants()}>
                <Text style={styles.webHeroCtaText}>เริ่มสำรวจร้านอาหาร</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.webHeroSecondaryCta} onPress={() => router.push('/register-shop')}>
                <Text style={styles.webHeroSecondaryText}>สำหรับเจ้าของร้าน</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.webMainContent}>
          {/* New Modern Area Selector Trigger */}
          <View style={styles.areaSelectorContainer}>
            <View>
              <Text style={styles.areaLabel}>คุณกำลังดูร้านอาหารในย่าน</Text>
              <TouchableOpacity
                style={styles.webAreaTrigger}
                onPress={() => setShowLocationModal(true)}
              >
                <Ionicons name="location" size={24} color="#FF6B00" />
                <Text style={styles.webAreaTriggerText}>{activeDistrict}</Text>
                <Ionicons name="chevron-down" size={20} color="#999" />
              </TouchableOpacity>
            </View>
            <View style={styles.areaStats}>
              <Text style={styles.areaStatsText}>พบ {filteredRestaurants.length} ร้านอาหารในพื้นที่นี้</Text>
            </View>
          </View>

          <View style={styles.webSectionHeader}>
            <Text style={styles.webSectionTitle}>หมวดหมู่ยอดนิยม</Text>
          </View>

          <View style={styles.webCategoryGrid}>
            {categories.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.webCategoryCard, activeCategory === cat.name && styles.webCategoryCardActive]}
                onPress={() => handleCategoryPress(cat.name)}
              >
                <View style={[styles.webCatIconBox, { backgroundColor: cat.color + '15' }]}>
                  <MaterialCommunityIcons name={cat.icon as any} size={28} color={cat.color} />
                </View>
                <Text style={[styles.webCatText, activeCategory === cat.name && styles.webCatTextActive]}>{cat.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Restaurant Grid Web */}
          <View style={styles.webSectionHeader}>
            <View>
              <Text style={styles.webSectionTitle}>ร้านอาหารแนะนำ</Text>
              <Text style={styles.webSectionSub}>คัดสรรร้านอาหารคุณภาพเพื่อคุณโดยเฉพาะ</Text>
            </View>
            <TouchableOpacity onPress={() => { setSearch(''); setActiveCategory(null); setFilteredRestaurants(restaurants); }}>
              <Text style={styles.seeAllText}>รีเซ็ตทั้งหมด</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.webGrid}>
            {filteredRestaurants.map(item => renderRestaurantCard(item))}
          </View>

          {filteredRestaurants.length === 0 && (
            <View style={styles.webEmpty}>
              <Ionicons name="search-outline" size={80} color="#ddd" />
              <Text style={styles.emptyHeader}>ไม่พบร้านอาหาร</Text>
              <Text style={styles.emptyText}>ลองค้นหาด้วยคำอื่น หรือเลือกหมวดหมู่อื่นดูนะคะ</Text>
              <TouchableOpacity style={styles.resetBtn} onPress={() => { setSearch(''); setActiveCategory(null); setFilteredRestaurants(restaurants); }}>
                <Text style={styles.resetBtnText}>ล้างการค้นหา</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Footer Web */}
        <View style={styles.webFooter}>
          <View style={styles.webFooterContent}>
            <View style={styles.webFooterCol}>
              <Image source={require('@/assets/images/logo.png')} style={styles.webFooterLogo} />
              <Text style={styles.webFooterSlogan}>Your best table booking companion. จองง่าย จ่ายสะดวก อิ่มอร่อยทุกมื้อ</Text>
              <View style={styles.webSocialRow}>
                <Ionicons name="logo-facebook" size={24} color="#666" />
                <Ionicons name="logo-instagram" size={24} color="#666" />
                <Ionicons name="logo-twitter" size={24} color="#666" />
              </View>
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
              <TouchableOpacity><Text style={styles.webFooterLink}>ข้อกำหนดและเงื่อนไข</Text></TouchableOpacity>
            </View>
          </View>
          <View style={styles.webFooterBottom}>
            <Text style={styles.webFooterCopyright}>© 2024 FIND FIND Restaurant Booking. All rights reserved.</Text>
          </View>
        </View>

        {/* Modern Location Selection Modal for Web */}
        {renderLocationModal()}
      </ScrollView >
    );
  }

  // Mobile Version Layout (Existing)
  return (
    <View style={styles.container}>
      <FlatList
        ListHeaderComponent={(
          <View>
            <View style={styles.headerContainer}>
              <View style={styles.headerContent}>
                <View style={styles.headerInfoContainer}>
                  <Image source={require('@/assets/images/logo.png')} style={styles.mobileLogoImage} />
                  <View>
                    <Text style={styles.greeting}>สวัสดี, {user?.username || 'คุณลูกค้า'} 👋</Text>
                    <Text style={styles.subGreeting}>วันนี้หิวอะไรดีคะ? เลือกจองโต๊ะได้เลย!</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.profileButton}
                  onPress={() => user ? router.push('/profile') : router.push('/login')}
                >
                  {user?.profile_image ? (
                    <Image
                      source={{ uri: `${BASE_URL}/${user.profile_image.replace(/\\/g, '/')}?t=${new Date().getTime()}` }}
                      style={styles.profileImage}
                    />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>{user?.username?.[0]?.toUpperCase() || 'U'}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
                <TextInput
                  style={styles.searchBar}
                  placeholder="ค้นหาร้านอาหาร, อาหาร..."
                  placeholderTextColor="#999"
                  value={search}
                  onChangeText={handleSearch}
                />
              </View>
            </View>

            <View style={styles.contentContainer}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>ย่าน / พื้นที่</Text>
              </View>

              <TouchableOpacity
                style={styles.mobileAreaTrigger}
                onPress={() => setShowLocationModal(true)}
              >
                <View style={styles.mobileAreaInfo}>
                  <Ionicons name="location" size={20} color="#FF6B00" />
                  <Text style={styles.mobileAreaText}>{activeDistrict}</Text>
                </View>
                <Text style={styles.changeText}>เปลี่ยน</Text>
              </TouchableOpacity>

              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>หมวดหมู่</Text>
                <TouchableOpacity onPress={() => { setActiveCategory(null); handleSearch(''); }}>
                  <Text style={styles.seeAll}>ล้างตัวกรอง</Text>
                </TouchableOpacity>
              </View>

              <FlatList
                horizontal
                data={categories}
                showsHorizontalScrollIndicator={false}
                style={styles.categoryList}
                contentContainerStyle={styles.categoryContent}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.categoryItem]}
                    onPress={() => handleCategoryPress(item.name)}
                  >
                    <View style={[
                      styles.iconCircle,
                      { backgroundColor: item.color + '20' },
                      activeCategory === item.name && { backgroundColor: item.color }
                    ]}>
                      <MaterialCommunityIcons
                        name={item.icon as any}
                        size={24}
                        color={activeCategory === item.name ? '#fff' : item.color}
                      />
                    </View>
                    <Text style={[styles.categoryText, activeCategory === item.name && { color: item.color, fontWeight: 'bold' }]}>{item.name}</Text>
                  </TouchableOpacity>
                )}
              />
              <Text style={[styles.sectionTitle, { marginBottom: 15 }]}>ร้านอาหารแนะนำสำหรับคุณ</Text>
            </View>
          </View>
        )}
        data={filteredRestaurants}
        renderItem={({ item }) => renderRestaurantCard(item)}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={{ padding: 40, alignItems: 'center' }}>
            <Ionicons name="search" size={50} color="#ccc" />
            <Text style={styles.emptyText}>ไม่พบร้านอาหารที่ค้นหา</Text>
          </View>
        }
      />

      {/* Modern Location Selection Modal for Mobile */}
      {renderLocationModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  // WEB STYLES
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
    boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
  } as any,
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
  webSearchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6f7f9',
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 18,
    maxWidth: 550,
    borderWidth: 1,
    borderColor: '#eee',
  },
  webSearchBar: {
    flex: 1,
    fontSize: 15,
    color: '#333',
    backgroundColor: 'transparent',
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
  } as any,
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
  webHero: {
    height: 420,
    backgroundColor: '#111',
    justifyContent: 'center',
    paddingHorizontal: 40,
    backgroundImage: 'linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80)',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  } as any,
  webHeroContent: {
    maxWidth: 1300,
    width: '100%',
    alignSelf: 'center',
  },
  webHeroTitle: {
    color: '#fff',
    fontSize: 56,
    fontWeight: '900',
    lineHeight: 68,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
  },
  webHeroSub: {
    color: '#eee',
    fontSize: 20,
    marginTop: 25,
    maxWidth: 650,
    lineHeight: 30,
  },
  webHeroCtaContainer: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 40,
  },
  webHeroCta: {
    backgroundColor: '#FF6B00',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 12,
  },
  webHeroCtaText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
  },
  webHeroSecondaryCta: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 18,
    paddingHorizontal: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backdropFilter: 'blur(10px)',
  } as any,
  webHeroSecondaryText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  webMainContent: {
    maxWidth: 1300,
    width: '100%',
    alignSelf: 'center',
    padding: 60,
  },
  webSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'end',
    marginBottom: 35,
    marginTop: 10,
  } as any,
  webSectionTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#1a1a1a',
    letterSpacing: -0.5,
  },
  webSectionSub: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  seeAllText: {
    color: '#FF6B00',
    fontSize: 16,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  webCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    marginTop: 10,
    marginBottom: 60,
  },
  webCategoryCard: {
    width: 140,
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    transition: 'all 0.3s ease',
    boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
  } as any,
  webCategoryCardActive: {
    borderColor: '#FF6B00',
    backgroundColor: '#FFF9F5',
    transform: 'translateY(-5px)',
  } as any,
  webCatIconBox: {
    width: 65,
    height: 65,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  webCatText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#555',
  },
  webCatTextActive: {
    color: '#FF6B00',
  },
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 30,
  },
  webCard: {
    width: 'calc(33.333% - 20px)' as any,
    backgroundColor: '#fff',
    borderRadius: 24,
    overflow: 'hidden',
    boxShadow: '0 10px 30px rgba(0,0,0,0.05)',
    borderWidth: 1,
    borderColor: '#f5f5f5',
    transition: 'all 0.3s ease',
  } as any,
  webEmpty: {
    alignItems: 'center',
    padding: 100,
    backgroundColor: '#fff',
    borderRadius: 30,
    marginTop: 50,
  },
  emptyHeader: {
    fontSize: 24,
    fontWeight: '800',
    color: '#333',
    marginTop: 20,
  },
  resetBtn: {
    backgroundColor: '#FF6B00',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    marginTop: 25,
  },
  resetBtnText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  // UPDATED WEB FOOTER
  webFooter: {
    backgroundColor: '#fff',
    paddingVertical: 80,
    paddingHorizontal: 40,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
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
  webFooterBrand: {
    gap: 15,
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
  webSocialRow: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 10,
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
  headerContainer: {
    backgroundColor: '#FF6B00',
    paddingTop: Platform.OS === 'android' ? 50 : 60,
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    marginBottom: 15,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  subGreeting: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FF6B00',
    fontWeight: 'bold',
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 15,
    paddingHorizontal: 15,
    height: 50,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchBar: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  contentContainer: {
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  seeAll: {
    fontSize: 14,
    color: '#FF6B00',
    fontWeight: '600',
  },
  categoryList: {
    marginBottom: 25,
    marginHorizontal: -20,
  },
  categoryContent: {
    paddingHorizontal: 20,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: 20,
  },
  iconCircle: {
    width: 55,
    height: 55,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '500',
  },
  list: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  timeBadge: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
    color: '#333',
  },
  ratingBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: {
    fontSize: 12,
    fontWeight: 'bold',
    marginLeft: 3,
    color: '#333',
  },
  popularityBadge: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: '#FF2D55',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 10,
  },
  popularityRankText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '900',
  },
  info: {
    padding: 15,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  name: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1A1A1A',
    flex: 1,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  deliveryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  deliveryText: {
    color: '#FF6B00',
    fontSize: 12,
    fontWeight: '600',
  },
  bookButton: {
    backgroundColor: '#FF6B00',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 10,
    color: '#999',
    fontSize: 16,
  },
  headerInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  mobileLogoImage: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    padding: 20,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
    fontWeight: '500',
  },
  // AREA SELECTOR STYLES
  areaSelectorContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 25,
    borderRadius: 24,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.03,
    shadowRadius: 30,
  },
  areaLabel: {
    fontSize: 14,
    color: '#888',
    fontWeight: '600',
    marginBottom: 8,
  },
  webAreaTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  webAreaTriggerText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1a1a1a',
  },
  areaStats: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 12,
  },
  areaStatsText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  mobileAreaTrigger: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  mobileAreaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mobileAreaText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#333',
  },
  changeText: {
    fontSize: 14,
    color: '#FF6B00',
    fontWeight: '700',
  },

  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    width: '100%',
    height: '85%',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 25,
  },
  webModalContent: {
    maxWidth: 600,
    height: 700,
    alignSelf: 'center',
    marginBottom: 'auto',
    marginTop: 'auto',
    borderRadius: 30,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#1a1a1a',
  },
  modalSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6f7f9',
    paddingHorizontal: 15,
    borderRadius: 15,
    height: 55,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 10,
  },
  districtScrollView: {
    flex: 1,
  },
  districtGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 40,
  },
  districtGridItem: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
    minWidth: 'calc(33.33% - 14px)' as any,
    alignItems: 'center',
  },
  districtGridItemActive: {
    backgroundColor: '#FF6B00',
    borderColor: '#FF6B00',
  },
  districtGridText: {
    fontSize: 14,
    color: '#555',
    fontWeight: '600',
  },
  districtGridTextActive: {
    color: '#fff',
  },
});
