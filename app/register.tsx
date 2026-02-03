import Logo from '@/components/Logo';
import { AuthContext } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const Container = Platform.OS === 'web' ? View : KeyboardAvoidingView;

export default function RegisterScreen() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<any>({});

    // Focus states
    const [usernameFocused, setUsernameFocused] = useState(false);
    const [emailFocused, setEmailFocused] = useState(false);
    const [phoneFocused, setPhoneFocused] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);

    const { register } = useContext(AuthContext);
    const router = useRouter();

    // Animations
    const shakeAnim = useRef(new Animated.Value(0)).current;

    // Refs
    const emailRef = useRef<TextInput>(null);
    const phoneRef = useRef<TextInput>(null);
    const passwordRef = useRef<TextInput>(null);

    const validate = () => {
        let valid = true;
        let newErrors: any = {};

        if (!username) { newErrors.username = 'จำเป็นต้องระบุ'; valid = false; }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email) { newErrors.email = 'จำเป็นต้องระบุ'; valid = false; }
        else if (!emailRegex.test(email)) { newErrors.email = 'รูปแบบอีเมลไม่ถูกต้อง'; valid = false; }

        if (!phone) { newErrors.phone = 'จำเป็นต้องระบุ'; valid = false; }

        if (!password) { newErrors.password = 'จำเป็นต้องระบุ'; valid = false; }
        else if (password.length < 6) { newErrors.password = 'รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร'; valid = false; }

        setErrors(newErrors);
        return valid;
    };

    const triggerShake = () => {
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 100, useNativeDriver: true })
        ]).start();
    };

    const handleRegister = async () => {
        Keyboard.dismiss();
        if (!validate()) {
            triggerShake();
            return;
        }

        setLoading(true);
        const result = await register(username, email, password, phone);
        setLoading(false);

        if (result.success) {
            Alert.alert('สมัครสมาชิกสำเร็จ', 'บัญชีของคุณถูกสร้างเรียบร้อยแล้ว กรุณาเข้าสู่ระบบ', [
                { text: 'เข้าสู่ระบบ', onPress: () => router.replace('/login') }
            ]);
        } else {
            triggerShake();
            Alert.alert('เกิดข้อผิดพลาด', result.message || 'ไม่สามารถสมัครสมาชิกได้');
        }
    };



    return (
        <Container
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <View style={styles.backgroundCircle1} pointerEvents="none" />
            <View style={styles.backgroundCircle2} pointerEvents="none" />

            <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <Ionicons name="arrow-back" size={24} color="#1E293B" />
                    </TouchableOpacity>
                </View>

                <View style={styles.headerTitleSection}>
                    <View style={{ alignItems: 'center', marginBottom: 20 }}>
                        <Logo size={64} />
                    </View>
                    <Text style={styles.title}>Create Account</Text>
                    <Text style={styles.subtitle}>Sign up to start booking your favorite tables</Text>
                </View>

                <Animated.View style={[styles.formCard, { transform: [{ translateX: shakeAnim }] }]}>
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Username</Text>
                        <View style={[
                            styles.inputContainer,
                            usernameFocused && styles.inputFocused,
                            errors.username ? styles.inputError : null
                        ]}>
                            <Ionicons
                                name="person-outline"
                                size={20}
                                color={errors.username ? "#EF4444" : (usernameFocused ? "#F5A623" : "#94A3B8")}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                style={styles.input}
                                placeholder="Your username"
                                placeholderTextColor="#CBD5E1"
                                value={username}
                                onChangeText={(t) => { setUsername(t); if (errors.username) setErrors({ ...errors, username: '' }); }}
                                autoCapitalize="none"
                                autoFocus={true}
                                onFocus={() => setUsernameFocused(true)}
                                onBlur={() => setUsernameFocused(false)}
                                returnKeyType="next"
                                onSubmitEditing={() => emailRef.current?.focus()}
                                underlineColorAndroid="transparent"
                            />
                        </View>
                        {errors.username && <Text style={styles.errorText}>{errors.username}</Text>}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Email Address</Text>
                        <View style={[
                            styles.inputContainer,
                            emailFocused && styles.inputFocused,
                            errors.email ? styles.inputError : null
                        ]}>
                            <Ionicons
                                name="mail-outline"
                                size={20}
                                color={errors.email ? "#EF4444" : (emailFocused ? "#F5A623" : "#94A3B8")}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                ref={emailRef}
                                style={styles.input}
                                placeholder="name@example.com"
                                placeholderTextColor="#CBD5E1"
                                value={email}
                                onChangeText={(t) => { setEmail(t); if (errors.email) setErrors({ ...errors, email: '' }); }}
                                keyboardType="email-address"
                                autoCapitalize="none"
                                onFocus={() => setEmailFocused(true)}
                                onBlur={() => setEmailFocused(false)}
                                returnKeyType="next"
                                onSubmitEditing={() => phoneRef.current?.focus()}
                                underlineColorAndroid="transparent"
                            />
                        </View>
                        {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Phone Number</Text>
                        <View style={[
                            styles.inputContainer,
                            phoneFocused && styles.inputFocused,
                            errors.phone ? styles.inputError : null
                        ]}>
                            <Ionicons
                                name="call-outline"
                                size={20}
                                color={errors.phone ? "#EF4444" : (phoneFocused ? "#F5A623" : "#94A3B8")}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                ref={phoneRef}
                                style={styles.input}
                                placeholder="0XX-XXX-XXXX"
                                placeholderTextColor="#CBD5E1"
                                value={phone}
                                onChangeText={(t) => { setPhone(t); if (errors.phone) setErrors({ ...errors, phone: '' }); }}
                                keyboardType="phone-pad"
                                onFocus={() => setPhoneFocused(true)}
                                onBlur={() => setPhoneFocused(false)}
                                returnKeyType="next"
                                onSubmitEditing={() => passwordRef.current?.focus()}
                                underlineColorAndroid="transparent"
                            />
                        </View>
                        {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
                    </View>

                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Password</Text>
                        <View style={[
                            styles.inputContainer,
                            passwordFocused && styles.inputFocused,
                            errors.password ? styles.inputError : null
                        ]}>
                            <Ionicons
                                name="lock-closed-outline"
                                size={20}
                                color={errors.password ? "#EF4444" : (passwordFocused ? "#F5A623" : "#94A3B8")}
                                style={styles.inputIcon}
                            />
                            <TextInput
                                ref={passwordRef}
                                style={styles.input}
                                placeholder="Create a password"
                                placeholderTextColor="#CBD5E1"
                                value={password}
                                onChangeText={(t) => { setPassword(t); if (errors.password) setErrors({ ...errors, password: '' }); }}
                                secureTextEntry={!showPassword}
                                onFocus={() => setPasswordFocused(true)}
                                onBlur={() => setPasswordFocused(false)}
                                returnKeyType="go"
                                onSubmitEditing={handleRegister}
                                underlineColorAndroid="transparent"
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={passwordFocused ? "#F5A623" : "#94A3B8"} />
                            </TouchableOpacity>
                        </View>
                        {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
                    </View>

                    <TouchableOpacity
                        style={[styles.registerBtn, loading && styles.registerBtnDisabled]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                            <Text style={styles.registerBtnText}>Sign Up</Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Already have an account? </Text>
                        <TouchableOpacity onPress={() => router.push('/login')}>
                            <Text style={styles.loginLink}>Sign In</Text>
                        </TouchableOpacity>
                    </View>
                </Animated.View>
            </ScrollView>
        </Container>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FAFAFA',
    },
    backgroundCircle1: {
        position: 'absolute',
        top: -50,
        right: -50,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(245, 166, 35, 0.05)',
        zIndex: -1,
    },
    backgroundCircle2: {
        position: 'absolute',
        bottom: 100,
        left: -80,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(30, 41, 59, 0.03)',
        zIndex: -1,
    },
    scrollContent: {
        flexGrow: 1,
        padding: 24,
        alignItems: 'center', // Center content horizontally
        justifyContent: 'center', // Vertically center if possible
        position: 'relative',
        zIndex: 10,
    },
    header: {
        marginTop: Platform.OS === 'ios' ? 20 : 10,
        marginBottom: 20,
        width: '100%',
        maxWidth: 400, // Constraint
        alignItems: 'flex-start',
    },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    headerTitleSection: {
        marginBottom: 32,
        width: '100%',
        maxWidth: 400, // Constraint
        alignItems: 'center', // Added alignment
    },
    title: {
        fontSize: 32,
        fontWeight: '900',
        color: '#1E293B',
        marginBottom: 8,
        letterSpacing: -0.5,
    },
    subtitle: {
        fontSize: 16,
        color: '#64748B',
        lineHeight: 24,
    },
    formCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 30,
        padding: 24,
        shadowColor: '#94A3B8',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
        width: '100%',
        maxWidth: 400, // Constraint
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1E293B',
        marginBottom: 8,
        marginLeft: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8FAFC',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56,
        borderWidth: 1,
        borderColor: 'transparent',
    },
    inputFocused: {
        backgroundColor: '#FFFFFF',
        borderColor: '#F5A623',
        shadowColor: '#F5A623',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    inputError: {
        borderWidth: 1,
        borderColor: '#EF4444',
        backgroundColor: '#FEF2F2',
    },
    errorText: {
        color: '#EF4444',
        fontSize: 12,
        marginTop: 4,
        marginLeft: 4,
        fontWeight: '500',
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        height: '100%',
        color: '#1E293B',
        fontSize: 15,
        fontWeight: '500',
        ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as any,
    },
    registerBtn: {
        backgroundColor: '#F5A623', // Orange for Register
        height: 48, // Reduced height (was 56)
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 10,
        shadowColor: '#F5A623',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 4,
    },
    registerBtnDisabled: {
        opacity: 0.7,
    },
    registerBtnText: {
        color: '#FFFFFF',
        fontSize: 15, // Reduced font size
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 24,
    },
    footerText: {
        color: '#64748B',
        fontSize: 14,
    },
    loginLink: {
        color: '#1E293B',
        fontSize: 14,
        fontWeight: '800',
    },
});
