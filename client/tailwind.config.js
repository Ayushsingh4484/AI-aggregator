/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: 'hsl(var(--card))',
        'card-foreground': 'hsl(var(--card-foreground))',
        primary: {
          DEFAULT: '#E50914', // Bold Red
          dark: '#B20710',    // Secondary Dark Red
          hover: '#F40612',   // Vibrant Red Hover
          light: '#FF4D58',   // Soft Red Accent
          glow: 'rgba(229, 9, 20, 0.35)',
        },
        brand: {
          black: '#000000',      // Deep Black
          charcoal: '#111111',   // Dark Charcoal
          card: '#181818',       // Card Background
          cardHover: '#202020',
          border: '#2A2A2A',     // Subtle Dark Grey Border
          borderLight: '#383838',
          red: '#E50914',        // Primary Bold Red
          darkRed: '#B20710',    // Secondary Dark Red
          softGrey: '#A0A0A0',   // Secondary Text
          dimGrey: '#737373',
          white: '#FFFFFF',      // Primary Text
        },
        accent: {
          DEFAULT: '#E50914',
          purple: '#9333ea',
          amber: '#f59e0b',
          rose: '#E50914',
        },
        charcoal: {
          50: '#F5F5F5',
          100: '#FFFFFF', // primary text white
          200: '#E5E5E5',
          300: '#CCCCCC',
          400: '#A0A0A0', // soft grey secondary text
          500: '#737373',
          600: '#525252',
          700: '#2A2A2A', // borders
          750: '#202020',
          800: '#181818', // card background
          850: '#141414',
          900: '#111111', // dark charcoal secondary background
          950: '#000000', // deep black primary background
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'JetBrains Mono',
          'Fira Code',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.7)',
        'premium': '0 4px 20px -2px rgba(0, 0, 0, 0.8), 0 2px 6px -1px rgba(0, 0, 0, 0.6)',
        'elevated': '0 10px 30px -4px rgba(0, 0, 0, 0.9), 0 4px 12px -2px rgba(0, 0, 0, 0.8)',
        'glow': '0 0 25px -4px rgba(229, 9, 20, 0.45)',
        'glow-sm': '0 0 15px -3px rgba(229, 9, 20, 0.35)',
        'glow-lg': '0 0 40px -5px rgba(229, 9, 20, 0.55)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.2s ease-out forwards',
        'slide-up': 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
}
