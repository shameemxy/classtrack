/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        coal: '#212121',
        ink: '#161616',
        slate: '#5b6573',
        line: '#e4e8ee',
        mist: '#f0f5fb',
        sky: { DEFAULT: '#e1effd', deep: '#6fb1ec', text: '#1d5f9e', button: '#bcdcfc' },
        lilac: { DEFAULT: '#e4deef', text: '#644a99' },
        mint: { DEFAULT: '#d6eddc', text: '#22694a' },
        cream: { DEFAULT: '#f6efd8', text: '#75590c' },
        rose: { DEFAULT: '#fadfdd', text: '#a32f2a' }
      },
      fontFamily: { sans: ['"Host Grotesk"', '"Segoe UI"', 'sans-serif'] },
      borderRadius: { tile: '18px', panel: '34px' },
      transitionTimingFunction: { out: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
    }
  },
  plugins: []
};
