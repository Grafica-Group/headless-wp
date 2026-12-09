import next from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...nextTs,
  { ignores: ['.tmp/**', 'lighthouse/**', '.next/**', '.open-next/**', '.wrangler/**', 'node_modules/**', 'public/**', 'wordpress/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**'] },
];

export default config;
