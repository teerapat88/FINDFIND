import Logo from '@/components/Logo';
import { AuthContext } from '@/context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useContext, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

const Container = Platform.OS === 'web' ? View : KeyboardAvoidingView;

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({ email: '', password: '' });

    // Focus states
    const [emailFocused, setEmailFocused] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);

    const { login } = useContext(AuthContext);
    const router = useRouter();

    // Animations
    const shakeAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(1)).current;

    // Refs
    const passwordInputRef = useRef<TextInput>(null);

    const validateEmail = (text: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!text) {
            setErrors(prev => ({ ...prev, email: '' }));
            return false;
        }
        if (!emailRegex.test(text)) {
            setErrors(prev => ({ ...prev, email: 'Email ไม่ถูกต้อง' }));
            return false;
        }
        setErrors(prev => ({ ...prev, email: '' }));
        return true;
    };

    const validatePassword = (text: string) => {
        if (!text) {
            setErrors(prev => ({ ...prev, password: '' }));
            return false;
        }
        if (text.length < 6) {
            setErrors(prev => ({ ...prev, password: 'Password สั้นเกินไป (ต้องมากกว่า 6 ตัวอักษร)' }));
            return false;
        }
        setErrors(prev => ({ ...prev, password: '' }));
        return true;
    };

    const triggerShake = () => {
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 100, useNativeDriver: true })
        ]).start();
    };

    const handleLogin = async () => {
        Keyboard.dismiss();
        const isEmailValid = validateEmail(email);
        const isPasswordValid = validatePassword(password);

        if (!email || !password || !isEmailValid || !isPasswordValid) {
            triggerShake();
            if (!email) setErrors(prev => ({ ...prev, email: 'กรุณากรอกอีเมล' }));
            if (!password) setErrors(prev => ({ ...prev, password: 'กรุณากรอกรหัสผ่าน' }));
            return;
        }

        setLoading(true);


        const result = await login(email, password);

        if (result.success) {
            // Smooth transition
            Animated.timing(fadeAnim, {
                toValue: 0,
                duration: 300,
                useNativeDriver: true,
            }).start(() => {
                setLoading(false);
                if (result.user?.role === 'admin' || result.user?.role === 'restaurant_admin') {
                    router.replace('/admin');
                } else {
                    router.replace('/(tabs)');
                }
            });
        } else {
            setLoading(false);
            triggerShake();
            Alert.alert('เข้าสู่ระบบไม่สำเร็จ', result.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
        }
    };



    return (

        <Container
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.container}
        >
            <View style={styles.backgroundCircle1} pointerEvents="none" />
            <View style={styles.backgroundCircle2} pointerEvents="none" />

            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ flexGrow: 1 }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <Animated.View style={[styles.content, { opacity: fadeAnim, zIndex: 10 }]}>
                    <View style={styles.headerSection}>
                        <View style={styles.logoContainer}>
                            <Logo size={64} />
                        </View>
                        <Text style={styles.appName}>FIND FIND</Text>
                        <Text style={styles.subtitle}>Welcome Back</Text>
                    </View>

                    <Animated.View style={[styles.formCard, { transform: [{ translateX: shakeAnim }] }]}>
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
                                    style={styles.input}
                                    placeholder="name@example.com"
                                    placeholderTextColor="#CBD5E1"
                                    value={email}
                                    onChangeText={(text) => {
                                        setEmail(text);
                                        if (errors.email) validateEmail(text);
                                    }}
                                    onFocus={() => setEmailFocused(true)}
                                    onBlur={() => {
                                        setEmailFocused(false);
                                        validateEmail(email);
                                    }}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoFocus={true}
                                    returnKeyType="next"
                                    onSubmitEditing={() => passwordInputRef.current?.focus()}
                                    underlineColorAndroid="transparent"
                                />
                            </View>
                            {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}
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
                                    ref={passwordInputRef}
                                    style={styles.input}
                                    placeholder="Enter your password"
                                    placeholderTextColor="#CBD5E1"
                                    value={password}
                                    onChangeText={(text) => {
                                        setPassword(text);
                                        if (errors.password) validatePassword(text);
                                    }}
                                    onFocus={() => setPasswordFocused(true)}
                                    onBlur={() => setPasswordFocused(false)}
                                    secureTextEntry={!showPassword}
                                    returnKeyType="go"
                                    onSubmitEditing={handleLogin}
                                    underlineColorAndroid="transparent"
                                />
                                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color={passwordFocused ? "#F5A623" : "#94A3B8"} />
                                </TouchableOpacity>
                            </View>
                            {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}
                        </View>

                        <TouchableOpacity style={styles.forgotPassBtn}>
                            <Text style={styles.forgotPassText}>Forgot Password?</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
                            onPress={handleLogin}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Text style={styles.loginBtnText}>Sign In</Text>
                            )}
                        </TouchableOpacity>

                        <View style={styles.divider}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>OR</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <TouchableOpacity onPress={() => router.push('/register')} style={styles.registerLink}>
                            <Text style={styles.registerText}>Don't have an account? <Text style={styles.registerHighlight}>Create Account</Text></Text>
                        </TouchableOpacity>
                    </Animated.View>

                    <TouchableOpacity onPress={() => router.push('/register-shop')} style={styles.shopBtn}>
                        <View style={styles.shopIcon}>
                            <Ionicons name="storefront" size={16} color="#059669" />
                        </View>
                        <Text style={styles.shopBtnText}>ลงทะเบียนสำหรับเจ้าของร้าน</Text>
                    </TouchableOpacity>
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
        top: -100,
        right: -100,
        width: 300,
        height: 300,
        borderRadius: 150,
        backgroundColor: 'rgba(245, 166, 35, 0.05)', // Orange with low opacity
        zIndex: -1,
    },
    backgroundCircle2: {
        position: 'absolute',
        bottom: -50,
        left: -50,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: 'rgba(30, 41, 59, 0.03)', // Slate with low opacity
        zIndex: -1,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center', // Center content horizontally
        padding: 24,
        position: 'relative',
        zIndex: 10,
    },
    headerSection: {
        alignItems: 'center',
        marginBottom: 32,
        width: '100%',
        maxWidth: 400, // Constraint
    },
    logoContainer: {
        marginBottom: 16,
    },
    appName: {
        fontSize: 24,
        fontWeight: '900',
        color: '#1E293B',
        letterSpacing: 1,
    },
    subtitle: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 4,
        fontWeight: '500',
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
        maxWidth: 400, // Constraint width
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
        borderColor: '#F5A623', // Gold border on focus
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
    forgotPassBtn: {
        alignSelf: 'flex-end',
        marginBottom: 24,
    },
    forgotPassText: {
        color: '#F5A623',
        fontSize: 13,
        fontWeight: '600',
    },
    loginBtn: {
        backgroundColor: '#1E293B',
        height: 48, // Reduced height (was 56)
        borderRadius: 14, // Slightly smaller radius
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#1E293B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 4,
        marginTop: 10,
    },
    loginBtnDisabled: {
        opacity: 0.7,
    },
    loginBtnText: {
        color: '#FFFFFF',
        fontSize: 15, // Slightly smaller font
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    divider: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#F1F5F9',
    },
    dividerText: {
        marginHorizontal: 16,
        color: '#94A3B8',
        fontSize: 12,
        fontWeight: '600',
    },
    registerLink: {
        alignItems: 'center',
    },
    registerText: {
        color: '#64748B',
        fontSize: 14,
    },
    registerHighlight: {
        color: '#F5A623',
        fontWeight: '700',
    },
    shopBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 30,
        backgroundColor: '#ECFDF5',
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 20,
        alignSelf: 'center',
    },
    shopIcon: {
        marginRight: 8,
    },
    shopBtnText: {
        color: '#059669',
        fontSize: 13,
        fontWeight: '700',
    },
});
