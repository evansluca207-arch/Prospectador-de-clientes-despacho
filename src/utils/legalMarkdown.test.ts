import test from 'node:test';
import assert from 'node:assert/strict';
import {
  markdownToPlainText,
  parseInlineMarkdown,
  parseLegalMarkdown,
} from './legalMarkdown';

test('parseLegalMarkdown converts headings, bold text, and bullet lists with zero raw # or *', () => {
  const sample = `
Estimado usuario, gracias por contactar a **LG Consultoría Jurídica & Administrativa**.

### (a) Diagnóstico preliminar
El **Recurso de Revocación** procede contra resoluciones definitivas del SAT.

### (b) Acciones recomendadas
* Revisar el acuse de *Buzón Tributario* (Art. 135 CFF).
* Integrar pruebas documentales de materialidad.
- Solicitar suspensión del PAE si existe requerimiento.

1. Verificar la fecha de notificación.
2. Preparar escrito formal ante la autoridad.
`;

  const blocks = parseLegalMarkdown(sample);

  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[1].type, 'heading');
  assert.equal(blocks[2].type, 'paragraph');
  assert.equal(blocks[3].type, 'heading');
  assert.equal(blocks[4].type, 'ul');
  assert.equal(blocks[5].type, 'ol');

  if (blocks[4].type === 'ul') {
    assert.equal(blocks[4].items.length, 3);
  }
  if (blocks[5].type === 'ol') {
    assert.equal(blocks[5].items.length, 2);
  }

  const plain = markdownToPlainText(sample);
  assert.equal(plain.includes('#'), false);
  assert.equal(plain.includes('*'), false);
  assert.ok(plain.includes('(a) Diagnóstico preliminar'));
  assert.ok(plain.includes('• Revisar el acuse de Buzón Tributario (Art. 135 CFF).'));
  assert.ok(plain.includes('1. Verificar la fecha de notificación.'));
});

test('parseInlineMarkdown strips stray unmatched asterisks and heading symbols', () => {
  const segments = parseInlineMarkdown('### **Texto sin cerrar y *asterisco suelto');
  const combined = segments.map((s) => s.text).join('');
  assert.equal(combined.includes('#'), false);
  assert.equal(combined.includes('*'), false);
  assert.ok(combined.includes('Texto sin cerrar'));
});
