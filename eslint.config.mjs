// Konfigurasi ESLint flat config untuk SENTRA LAB.
// Acuan: docs/KONVENSI_KODE.md (batas keras 1000 baris per file kode).
// Catatan: rule bawaan `max-lines` hanya mendukung satu ambang batas per rule,
// jadi di sini dipasang batas keras 1000 (error). Peringatan di 700 baris
// ikut dijalankan oleh `scripts/check-line-limit.js`.
export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
    ],
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    rules: {
      'max-lines': ['error', {
        max: 1000,
        skipBlankLines: false,
        skipComments: false,
      }],
    },
  },
  {
    // File CommonJS backend saat ini memakai require/module.exports.
    files: ['backend/**/*.js', 'scripts/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
    },
  },
];
