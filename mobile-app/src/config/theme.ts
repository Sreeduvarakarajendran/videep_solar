import { Platform } from 'react-native';

export const fontFamilies = {
  regular: Platform.select({ ios: 'Open Sans', android: 'Open Sans', default: "'Open Sans', sans-serif" }),
  bold: Platform.select({ ios: 'Open Sans', android: 'Open Sans', default: "'Open Sans', sans-serif" }),
};

export const colors = {
  brand: {
    amber500: '#F59E0B',
    amber600: '#D97706',
    amber700: '#B45309',
    amber800: '#92400E',
    amber200: '#FDE68A',
    amber100: '#FEF3C7',
    amber50:  '#FFFBEB',
    navy950:  '#060D17',
    navy900:  '#0B192C',
    navy800:  '#1B3D5E',
    navy700:  '#1E4871',
    navy50:   '#F0F5FA',
    slate900: '#0F172A',
    slate800: '#1E293B',
    slate700: '#334155',
    slate600: '#475569',
    slate500: '#64748B',
    slate400: '#94A3B8',
    slate300: '#CBD5E1',
    slate200: '#E2E8F0',
    slate100: '#F1F5F9',
    slate50:  '#F8FAFC',
    white:    '#FFFFFF',
  },
  status: {
    emerald:    '#10B981',
    emeraldBg:  '#DCFCE7',
    emeraldDark:'#059669',
    amber:      '#F59E0B',
    amberBg:    '#FEF3C7',
    amberDark:  '#D97706',
    rose:       '#EF4444',
    roseBg:     '#FEE2E2',
    roseDark:   '#DC2626',
    indigo:     '#6366F1',
    indigoBg:   '#EEF2FF',
    indigoDark: '#4F46E5',
    blue:       '#2563EB',
    blueBg:     '#EFF6FF',
    blueDark:   '#1D4ED8',
    purple:     '#8B5CF6',
    purpleBg:   '#F3E8FF',
  }
};

export const shadows = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  featured: {
    shadowColor: '#0B192C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  floating: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 5,
  },
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

const defaultFontFamily = Platform.select({ ios: 'Open Sans', android: 'Open Sans', default: "'Open Sans', sans-serif" });

export const typography = {
  display: { fontFamily: defaultFontFamily, fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  title: { fontFamily: defaultFontFamily, fontSize: 20, fontWeight: '700' as const, lineHeight: 26 },
  section: { fontFamily: defaultFontFamily, fontSize: 18, fontWeight: '600' as const, lineHeight: 24 },
  cardTitle: { fontFamily: defaultFontFamily, fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontFamily: defaultFontFamily, fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  bodyMedium: { fontFamily: defaultFontFamily, fontSize: 14, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontFamily: defaultFontFamily, fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  badge: { fontFamily: defaultFontFamily, fontSize: 11, fontWeight: '700' as const, lineHeight: 14 },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  header: 32,
};

export const touchTarget = {
  minHeight: 44,
  minWidth: 44,
};
