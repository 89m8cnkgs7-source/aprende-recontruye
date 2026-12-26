import { readFileSync, writeFileSync } from 'node:fs';

// One-time, guarded migration. Validate both files before writing either.
const stylesPath = 'src/styles.css';
const referencePath = 'src/kids-reference.css';
const styles = readFileSync(stylesPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8');

const start = styles.indexOf('.kids-reading {');
const homeMedia = styles.indexOf('@media (min-width: 700px)', start);
const tailMatch = /\.kids-reading-card\s*\{\s*counter-reset:\s*kids-step;[\s\S]*?\.kids-reading\s+\.kids-article\s*>\s*p\s*\{\s*color:\s*var\(--kids-ink\);\s*\}/g;
let tail = -1;
let match;
while ((match = tailMatch.exec(styles)) !== null) {
  if (match.index > homeMedia) { tail = match.index; break; }
}
if (start < 0 || homeMedia <= start || tail <= homeMedia || !match || styles.slice(tail + match[0].length).trim()) {
  throw new Error('Unexpected styles.css layout. No files were changed.');
}
const cleanedStyles = styles.slice(0, start) + styles.slice(homeMedia, tail);

const referenceStart = reference.indexOf('/* Result page presentation retained without functional changes. */');
const referenceEnd = reference.indexOf('@media (max-width: 500px)', referenceStart);
if (referenceStart < 0 || referenceEnd <= referenceStart) {
  throw new Error('Unexpected kids-reference.css layout. No files were changed.');
}
const cleanedReference = reference.slice(0, referenceStart) + reference.slice(referenceEnd);

if (!cleanedStyles.includes('.kids-home') || !cleanedReference.includes('.kids-home') || cleanedStyles.includes('.kids-reading-card') || cleanedReference.includes('.kids-reading-card')) {
  throw new Error('Validation failed. No files were changed.');
}

writeFileSync(stylesPath, cleanedStyles, 'utf8');
writeFileSync(referencePath, cleanedReference, 'utf8');
console.log('CSS consolidation completed: result styles remain in src/kids-result.css.');
