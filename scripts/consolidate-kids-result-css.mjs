import { readFileSync, writeFileSync } from 'node:fs';

// One-time migration: leave home and shared palette untouched.
const stylesPath = 'src/styles.css';
const referencePath = 'src/kids-reference.css';
const styles = readFileSync(stylesPath, 'utf8');
const reference = readFileSync(referencePath, 'utf8');

const start = styles.indexOf('.kids-reading {');
const homeMedia = styles.indexOf('@media (min-width: 700px)', start);
const tail = styles.indexOf('.kids-reading-card {\n  counter-reset: kids-step;', homeMedia);
if (start < 0 || homeMedia <= start || tail <= homeMedia) {
  throw new Error('Unexpected styles.css layout. No files were changed.');
}
const afterTail = styles.slice(tail);
if (!/^\.kids-reading-card \{\s*counter-reset: kids-step;[\s\S]*?\.kids-reading \.kids-article > p \{\s*color: var\(--kids-ink\);\s*\}/.test(afterTail)) {
  throw new Error('Unexpected legacy counter styles. No files were changed.');
}
const tailMatch = afterTail.match(/^\.kids-reading-card \{\s*counter-reset: kids-step;[\s\S]*?\.kids-reading \.kids-article > p \{\s*color: var\(--kids-ink\);\s*\}/);
if (!tailMatch || afterTail.slice(tailMatch[0].length).trim()) {
  throw new Error('Unexpected content after legacy result styles. No files were changed.');
}
const cleanedStyles = styles.slice(0, start) + styles.slice(homeMedia, tail);

const referenceStart = reference.indexOf('/* Result page presentation retained without functional changes. */');
const referenceEnd = reference.indexOf('@media (max-width: 500px)', referenceStart);
if (referenceStart < 0 || referenceEnd <= referenceStart) {
  throw new Error('Unexpected kids-reference.css layout. No files were changed.');
}
const cleanedReference = reference.slice(0, referenceStart) + reference.slice(referenceEnd);

if (!cleanedStyles.includes('.kids-home') || !cleanedReference.includes('.kids-home')) {
  throw new Error('Home styles missing. No files were changed.');
}
writeFileSync(stylesPath, cleanedStyles, 'utf8');
writeFileSync(referencePath, cleanedReference, 'utf8');
console.log('Result CSS duplicates removed from styles.css and kids-reference.css.');
console.log('Active result styles remain in src/kids-result.css.');
