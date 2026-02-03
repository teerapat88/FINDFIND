import React from 'react';
import { Image, StyleSheet, View, ViewStyle } from 'react-native';

interface LogoProps {
    size?: number;
    style?: ViewStyle;
}

export default function Logo({ size = 64, style }: LogoProps) {
    const borderRadius = size * 0.3;

    return (
        <View style={[
            styles.container,
            {
                width: size,
                height: size,
                borderRadius: borderRadius,
            },
            style
        ]}>
            <Image
                source={require('@/assets/images/logo.png')}
                style={{ width: '70%', height: '70%' }}
                resizeMode="contain"
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#1E293B',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#F5A623',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 5,
    },
});
