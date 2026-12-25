import next from 'eslint-config-next/core-web-vitals';
import ts from 'eslint-config-next/typescript';

const config = [
  ...next,
  ...ts,
  // A 3D frame loop writes to its objects sixty times a second on purpose; React never reads them.
  { files: ['src/components/**/world.tsx'], rules: { 'react-hooks/immutability': 'off' } },
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'next-env.d.ts'] },
];
export default config;
