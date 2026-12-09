import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#111827',
        brand: {
          50: '#eef4ff',
          100: '#dbe7ff',
          200: '#bcd3ff',
          500: '#4f7cf7',
          600: '#3b63e0',
          700: '#2f4fc0',
        },
        violetbrand: '#7c4dff',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          '"Noto Sans CJK SC"',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(17,24,39,0.06), 0 8px 24px rgba(17,24,39,0.06)',
      },
    },
  },
  plugins: [],
}

export default config
