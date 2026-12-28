import type { ThemeConfig } from 'antd';

const INK = '#1d1a26'

const funTheme: ThemeConfig = {
  token: {
    fontSize: 16,
    fontFamily: 'Rubik, system-ui, sans-serif',
    colorPrimary: INK,
    colorLink: INK,
    colorText: INK,
    colorError: '#c9210f',
    borderRadius: 12,
    controlHeight: 40,
    controlHeightLG: 48,
  },
  components: {
    Button: {
      fontWeight: 700,
      primaryShadow: 'none',
      dangerShadow: 'none',
      defaultShadow: 'none',
    },
  },
};

export default funTheme;
