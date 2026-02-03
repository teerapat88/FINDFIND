/**
 * App Theme Configuration
 * Designed for a modern, appetizing food delivery/booking aesthetic.
 */

import { Platform } from 'react-native';

const palette = {
  primary: '#FF6B00',        // Vibrant Orange - Appetizing
  primaryLight: '#FF9F29',   // Lighter Orange
  primaryDark: '#E65100',    // Darker Orange
  secondary: '#FFC107',      // Amber/Yellow
  background: '#F8F9FA',     // Off-white background
  surface: '#FFFFFF',        // Card background
  text: '#1A1A1A',           // Main text
  textSecondary: '#666666',  // Subtitle text
  textTertiary: '#999999',   // Placeholder/Disabled
  success: '#4CD964',
  error: '#FF3B30',
  border: '#E5E5EA',
};

export const Colors = {
  light: {
    text: palette.text,
    textSecondary: palette.textSecondary,
    background: palette.background,
    surface: palette.surface,
    tint: palette.primary,
    icon: palette.textSecondary,
    tabIconDefault: '#C7C7CC',
    tabIconSelected: palette.primary,
    border: palette.border,
    primary: palette.primary,
    error: palette.error,
    success: palette.success,
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    background: '#151718',
    surface: '#232526',
    tint: palette.primary,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: palette.primary,
    border: '#333333',
    primary: palette.primary,
    error: '#FF453A',
    success: '#32D74B',
  },
  palette, // Export raw palette if needed
};

export const Fonts = Platform.select({
  ios: {
    heading: { fontFamily: 'System', fontWeight: '700' },
    body: { fontFamily: 'System', fontWeight: '400' },
    medium: { fontFamily: 'System', fontWeight: '500' },
    rounded: 'ui-rounded',
  },
  android: {
    heading: { fontFamily: 'sans-serif', fontWeight: 'bold' },
    body: { fontFamily: 'sans-serif', fontWeight: 'normal' },
    medium: { fontFamily: 'sans-serif-medium', fontWeight: 'normal' },
    rounded: 'sans-serif-medium', // Approximation
  },
  web: {
    heading: { fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", fontWeight: '700' },
    body: { fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", fontWeight: '400' },
    medium: { fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", fontWeight: '500' },
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', sans-serif",
  },
  default: {
    heading: { fontWeight: 'bold' },
    body: { fontWeight: 'normal' },
    medium: { fontWeight: '500' },
    rounded: 'System',
  }
});
