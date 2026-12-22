import PDFDocument from 'pdfkit';
import { Invoice } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { formatINR } from '../utils/currency.js';
import { getGlobalSettings } from './bookingService.js';

export const generateInvoicePdfBuffer = async ({ invoiceId, actor }) => {
  const invoice = await Invoice.findById(invoiceId)
    .populate('booking')
    .populate('customer', 'fullName email phone')
    .populate('transaction');

  if (!invoice) {
    throw new AppError('Invoice not found.', 404, 'INVOICE_NOT_FOUND');
  }

  if (actor.role !== 'admin' && invoice.customer._id.toString() !== actor._id.toString()) {
    throw new AppError('Access denied. Cannot download another customer’s invoice.', 403, 'FORBIDDEN');
  }

  // Security check: only verified successful transactions produce paid invoices
  if (!invoice.transaction || invoice.transaction.status !== 'Successful') {
    throw new AppError('Invoices are only generated for verified successful payments.', 400, 'UNVERIFIED_INVOICE');
  }

  const settings = await getGlobalSettings();

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 105).fill('#3D0E1B');
    doc
      .fillColor('#E8D5A3')
      .font('Times-Bold')
      .fontSize(28)
      .text('VELORA', 48, 30, { characterSpacing: 6 });
    doc
      .fillColor('#FAF6F0')
      .font('Helvetica')
      .fontSize(9)
      .text(settings.tagline || 'We Design Moments. You Create Memories.', 48, 66);

    doc
      .fillColor('#FAF6F0')
      .font('Helvetica-Bold')
      .fontSize(16)
      .text('TAX INVOICE', 400, 32, { align: 'right', width: 147 });
    doc
      .font('Helvetica')
      .fontSize(9)
      .text(`Invoice #: ${invoice.invoiceNumber}`, 360, 56, { align: 'right', width: 187 })
      .text(`Date: ${new Date(invoice.issuedAt).toLocaleDateString('en-IN')}`, 360, 70, {
        align: 'right',
        width: 187,
      });

    // Business & Customer Info
    let y = 128;
    doc.fillColor('#2B211E').font('Helvetica-Bold').fontSize(10).text('FROM:', 48, y);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .text(settings.businessName, 48, y + 15)
      .text(settings.businessAddress, 48, y + 29, { width: 230 })
      .text(`GSTIN: ${settings.gstNumber}`, 48, y + 57)
      .text(`Email: ${settings.businessEmail} | ${settings.businessPhone}`, 48, y + 71);

    doc.font('Helvetica-Bold').fontSize(10).text('BILLED TO:', 320, y);
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .text(invoice.customer.fullName, 320, y + 15)
      .text(invoice.customer.email, 320, y + 29)
      .text(`Phone: ${invoice.customer.phone || invoice.booking?.contactInfo?.phone || 'N/A'}`, 320, y + 43)
      .text(`Booking ID: ${invoice.booking?.bookingCode || ''}`, 320, y + 57)
      .text(`Transaction ID: ${invoice.transaction.transactionCode}`, 320, y + 71);

    // Occasion Summary Bar
    y = 235;
    doc.rect(48, y, 499, 44).fillAndStroke('#FAF6F0', '#C8A253');
    doc
      .fillColor('#3D0E1B')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('OCCASION DETAILS', 60, y + 8);
    doc
      .fillColor('#2B211E')
      .font('Helvetica')
      .fontSize(9)
      .text(
        `${invoice.booking?.occasionName || ''}  |  Event Date: ${
          invoice.booking?.eventDate ? new Date(invoice.booking.eventDate).toLocaleDateString('en-IN') : ''
        }  |  Venue: ${invoice.booking?.eventLocation || ''}`,
        60,
        y + 23,
        { width: 475 }
      );

    // Line Items Table
    y = 298;
    doc.rect(48, y, 499, 24).fill('#5A1828');
    doc.fillColor('#FAF6F0').font('Helvetica-Bold').fontSize(9);
    doc.text('DESCRIPTION', 58, y + 7);
    doc.text('CATEGORY', 350, y + 7);
    doc.text('AMOUNT', 450, y + 7, { width: 87, align: 'right' });

    y += 28;
    doc.fillColor('#2B211E').font('Helvetica').fontSize(9.5);

    for (const item of invoice.lineItems) {
      doc.text(item.description, 58, y, { width: 280 });
      doc.text(item.category || 'Service', 350, y, { width: 95 });
      doc.text(formatINR(item.amountPaise), 450, y, { width: 87, align: 'right' });
      y += 22;
      doc.moveTo(48, y - 4).lineTo(547, y - 4).strokeColor('#EFE7DA').stroke();
    }

    // Totals Block
    y += 14;
    const drawRow = (label, value, bold = false, color = '#2B211E') => {
      doc.fillColor(color).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(10);
      doc.text(label, 330, y, { width: 120 });
      doc.text(value, 450, y, { width: 87, align: 'right' });
      y += 18;
    };

    drawRow('Subtotal', formatINR(invoice.subtotalPaise));
    drawRow(`GST (${invoice.booking?.pricing?.taxPercentage ?? 18}%)`, formatINR(invoice.taxPaise));
    drawRow('Total Booking Value', formatINR(invoice.totalAmountPaise), true, '#3D0E1B');
    y += 4;
    drawRow('Paid (This Receipt)', formatINR(invoice.amountPaidInThisTransactionPaise), false, '#1B5E20');
    drawRow('Total Paid To Date', formatINR(invoice.cumulativeAmountPaidPaise), true, '#1B5E20');
    drawRow('Remaining Balance', formatINR(invoice.remainingAmountPaise), true, '#5A1828');
    drawRow('Payment Status', invoice.paymentStatus.toUpperCase(), true, '#3D0E1B');

    // Razorpay Reference & Footer
    y += 18;
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#6E5A52')
      .text(
        `Razorpay Reference: ${invoice.transaction.razorpayPaymentId || invoice.transaction.razorpayOrderId}  |  Verified Payment Record`,
        48,
        y
      );

    doc
      .fontSize(8.5)
      .text(
        'Thank you for entrusting VELORA with your celebration. For concierge assistance, reach us at ' +
          settings.businessEmail,
        48,
        doc.page.height - 64,
        { align: 'center', width: 499 }
      );

    doc.end();
  });
};
