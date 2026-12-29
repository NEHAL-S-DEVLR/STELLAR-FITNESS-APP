// Receipt rendering — the money arithmetic and the PDF itself.
// Kept apart from server.js so the same layout can be produced from the
// command line for a one-off receipt, and so a change to the document is a
// change in one place.

const PDFDocument = require('pdfkit');

const MAX_LINE_AMOUNT = 10000000;   // ₹1,00,00,000 — a typo guard, not a policy

// Money is handled in paise end to end. Rupees as floats cannot represent
// every two-decimal value, and a receipt that adds up to a paisa off is a
// document the member can argue with.
function toPaise(value, label) {
  const n = Number(value);
  if (!Number.isFinite(n)) throw Object.assign(new Error(label + ' must be a number'), { status: 400 });
  if (n < 0) throw Object.assign(new Error(label + ' cannot be negative'), { status: 400 });
  if (n > MAX_LINE_AMOUNT) throw Object.assign(new Error(label + ' is implausibly large'), { status: 400 });
  return Math.round(n * 100);
}
const paiseToRupees = p => Math.round(p) / 100;
const rupeesPretty = p => paiseToRupees(p).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Indian receipts carry the amount in words; it is also the cheapest defence
// against a figure being misread.
function rupeesInWords(paise) {
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  function under100(n) {
    if (n < 20) return ONES[n];
    return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  }
  function under1000(n) {
    if (n < 100) return under100(n);
    return ONES[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + under100(n % 100) : '');
  }
  function whole(n) {
    if (n === 0) return 'Zero';
    const parts = [];
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh  = Math.floor(n / 100000);   n %= 100000;
    const thou  = Math.floor(n / 1000);     n %= 1000;
    if (crore) parts.push(under1000(crore) + ' Crore');
    if (lakh)  parts.push(under1000(lakh) + ' Lakh');
    if (thou)  parts.push(under1000(thou) + ' Thousand');
    if (n)     parts.push(under1000(n));
    return parts.join(' ');
  }
  const rupees = Math.floor(paise / 100);
  const paisePart = Math.round(paise % 100);
  let out = whole(rupees) + ' Rupees';
  if (paisePart) out += ' and ' + under100(paisePart) + ' Paise';
  return out + ' only';
}

function receiptPdfFilename(receiptNumber) {
  // Goes into Content-Disposition and an email attachment name, so it is
  // restricted to characters that cannot break out of either.
  return 'receipt-' + String(receiptNumber).replace(/[^A-Za-z0-9._-]/g, '') + '.pdf';
}

function buildReceiptPdfBuffer({ receipt, items, club }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const LEFT = 50, RIGHT = 545, WIDTH = RIGHT - LEFT;
    const BLUE = '#1d4ed8', INK = '#111827', MUTED = '#6b7280', RULE = '#d1d5db';
    const c = club || {};

    const datePretty = new Date(receipt.issued_on).toLocaleDateString('en-IN',
      { day: 'numeric', month: 'long', year: 'numeric' });

    // --- Club header. Only what the club has actually filled in is printed;
    // an invented address on a money document is worse than a short one.
    doc.fontSize(20).fillColor(INK).font('Helvetica-Bold').text('Stellar Fitness Club', LEFT, 50);
    doc.font('Helvetica').fontSize(9).fillColor(MUTED);
    if (c.address) doc.text(c.address, LEFT, doc.y + 2, { width: 320 });
    const contactBits = [];
    if (c.phone) contactBits.push('Phone ' + c.phone);
    if (c.email) contactBits.push(c.email);
    if (contactBits.length) doc.text(contactBits.join('   •   '), LEFT, doc.y + 1, { width: 320 });

    doc.font('Helvetica-Bold').fontSize(16).fillColor(BLUE).text('RECEIPT', LEFT, 52, { width: WIDTH, align: 'right' });
    doc.font('Helvetica').fontSize(10).fillColor(INK)
      .text(receipt.receipt_number, LEFT, 74, { width: WIDTH, align: 'right' });
    doc.fontSize(9).fillColor(MUTED)
      .text(datePretty, LEFT, 88, { width: WIDTH, align: 'right' });

    let y = Math.max(doc.y, 110) + 10;
    doc.moveTo(LEFT, y).lineTo(RIGHT, y).strokeColor(BLUE).lineWidth(2).stroke();
    y += 22;

    if (receipt.status === 'void') {
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#b91c1c')
        .text('CANCELLED — this receipt is no longer valid', LEFT, y, { width: WIDTH });
      y = doc.y + 10;
    }

    doc.font('Helvetica-Bold').fontSize(9).fillColor(MUTED).text('RECEIVED FROM', LEFT, y);
    doc.font('Helvetica').fontSize(12).fillColor(INK).text(receipt.member_name, LEFT, y + 13);
    let subY = y + 30;
    doc.fontSize(9).fillColor(MUTED);
    if (receipt.member_phone) { doc.text(receipt.member_phone, LEFT, subY); subY += 12; }
    if (receipt.member_email) { doc.text(receipt.member_email, LEFT, subY); subY += 12; }
    y = subY + 14;

    // --- Items table
    const COL_QTY = 330, COL_RATE = 395, COL_AMT = 465;
    doc.font('Helvetica-Bold').fontSize(9).fillColor(MUTED);
    doc.text('DESCRIPTION', LEFT, y, { width: 270 });
    doc.text('QTY', COL_QTY, y, { width: 50, align: 'right' });
    doc.text('RATE', COL_RATE, y, { width: 60, align: 'right' });
    doc.text('AMOUNT', COL_AMT, y, { width: 80, align: 'right' });
    y += 14;
    doc.moveTo(LEFT, y).lineTo(RIGHT, y).strokeColor(RULE).lineWidth(1).stroke();
    y += 10;

    doc.font('Helvetica').fontSize(10).fillColor(INK);
    for (const it of items) {
      const unit = toPaise(it.unit_price, 'rate');
      const line = toPaise(it.line_total, 'amount');
      const h = doc.heightOfString(it.description, { width: 270 });
      doc.fillColor(INK).text(it.description, LEFT, y, { width: 270 });
      doc.text(String(it.quantity), COL_QTY, y, { width: 50, align: 'right' });
      doc.text(rupeesPretty(unit), COL_RATE, y, { width: 60, align: 'right' });
      doc.text(rupeesPretty(line), COL_AMT, y, { width: 80, align: 'right' });
      y += Math.max(h, 12) + 10;
    }

    doc.moveTo(LEFT, y).lineTo(RIGHT, y).strokeColor(RULE).stroke();
    y += 12;

    const subtotal = toPaise(receipt.subtotal, 'subtotal');
    const discount = toPaise(receipt.discount, 'discount');
    const total    = toPaise(receipt.total, 'total');

    doc.fontSize(10).fillColor(MUTED);
    if (discount > 0) {
      doc.text('Subtotal', COL_RATE - 90, y, { width: 150, align: 'right' });
      doc.fillColor(INK).text(rupeesPretty(subtotal), COL_AMT, y, { width: 80, align: 'right' });
      y += 16;
      doc.fillColor(MUTED).text('Discount', COL_RATE - 90, y, { width: 150, align: 'right' });
      doc.fillColor(INK).text('- ' + rupeesPretty(discount), COL_AMT, y, { width: 80, align: 'right' });
      y += 16;
    }

    doc.moveTo(COL_RATE - 90, y + 2).lineTo(RIGHT, y + 2).strokeColor(RULE).stroke();
    y += 10;
    doc.font('Helvetica-Bold').fontSize(12).fillColor(INK);
    doc.text('Total paid', COL_RATE - 90, y, { width: 150, align: 'right' });
    doc.text('INR ' + rupeesPretty(total), COL_AMT, y, { width: 80, align: 'right' });
    y += 24;

    doc.font('Helvetica').fontSize(9).fillColor(MUTED)
      .text(rupeesInWords(total), LEFT, y, { width: WIDTH });
    y = doc.y + 16;

    // How it was paid is printed only when it is actually known. Guessing
    // 'cash' on a document the member keeps would be inventing a fact.
    const payBits = [];
    if (receipt.method) payBits.push('Paid by ' + String(receipt.method).toUpperCase());
    if (receipt.reference) payBits.push('Reference ' + receipt.reference);
    if (payBits.length) {
      doc.fontSize(10).fillColor(INK).text(payBits.join('   •   '), LEFT, y, { width: WIDTH });
      y = doc.y + 6;
    }
    if (receipt.notes) {
      doc.fontSize(9).fillColor(MUTED).text(receipt.notes, LEFT, y, { width: WIDTH });
      y = doc.y + 6;
    }

    doc.fontSize(8).fillColor(MUTED).text(
      'Computer-generated receipt. No signature required.' +
      (receipt.created_by_name ? '  Issued by ' + receipt.created_by_name + '.' : ''),
      LEFT, 760, { width: WIDTH, align: 'center' });

    doc.end();
  });
}

module.exports = {
  MAX_LINE_AMOUNT,
  toPaise,
  paiseToRupees,
  rupeesPretty,
  rupeesInWords,
  receiptPdfFilename,
  buildReceiptPdfBuffer,
};
