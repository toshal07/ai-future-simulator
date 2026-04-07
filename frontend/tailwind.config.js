/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#050717',
        panel: 'rgba(15, 23, 52, 0.72)',
        accentBlue: '#3b82f6',
        accentPurple: '#a855f7',
      },
      boxShadow: {
        glow: '0 0 24px rgba(59,130,246,0.35)',
      },
      backgroundImage: {
        'hero-gradient': 'radial-gradient(circle at 15% 20%, rgba(59,130,246,0.28), transparent 40%), radial-gradient(circle at 80% 0%, rgba(168,85,247,0.25), transparent 30%), linear-gradient(150deg, #02040f 0%, #070d25 45%, #0d1333 100%)',
      },
    },
  },
  plugins: [],
}
