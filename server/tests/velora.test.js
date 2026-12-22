import './testEnv.js';

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { createApp } from '../app.js';
import { connectDB } from '../config/db.js';
import { seedDatabase } from '../utils/seedData.js';
import { devEmailOutbox } from '../services/emailService.js';
import { computeExpectedSignature } from '../services/paymentService.js';
import { OtpToken, Booking, Invoice, Transaction } from '../models/index.js';
import { env } from '../config/env.js';

let mongod;
let app;

let customerAToken;
let customerAId;
let customerBToken;
let adminToken;
let birthdayOccasion;
let birthdayPremiumPkg;
let customizationItem;
let bookingA;
let invoiceAId;

const extractOtpFromLastEmail = (email) => {
  const matches = [...devEmailOutbox].reverse().filter((m) => m.to === email.toLowerCase());
  const latest = matches[0];
  if (!latest) return null;
  const codeMatch = latest.html.match(/letter-spacing:8px[^>]*>(\d{6})</);
  return codeMatch ? codeMatch[1] : null;
};

describe('VELORA Platform End-to-End API & Security Suite', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    await seedDatabase({ quiet: true });
    app = createApp();
  });

  after(async () => {
    await mongoose.connection.close();
    if (mongod) await mongod.stop();
  });

  it('1. Serves seeded catalog with 11 occasions, 33 packages, customizations, and gallery', async () => {
    const res = await request(app).get('/api/public/catalog');
    assert.equal(res.status, 200);
    assert.equal(res.body.occasions.length, 11);
    assert.equal(res.body.packages.length, 33);
    assert.ok(res.body.customizations.length >= 9);

    birthdayOccasion = res.body.occasions.find((o) => o.slug === 'birthday-decoration');
    assert.ok(birthdayOccasion);
    birthdayPremiumPkg = res.body.packages.find(
      (p) => p.occasion._id === birthdayOccasion._id && p.tier === 'Premium'
    );
    assert.ok(birthdayPremiumPkg);
    customizationItem = res.body.customizations[0];
  });

  it('2. Registers Customer A, enforces OTP verification, and rejects invalid/reused/expired OTPs', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      fullName: 'Ananya Customer',
      email: 'ananya@example.com',
      phone: '+91 9876500001',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    assert.equal(regRes.status, 201);

    // Login before verification should fail
    const unverifiedLogin = await request(app).post('/api/auth/login').send({
      email: 'ananya@example.com',
      password: 'Password@123',
    });
    assert.equal(unverifiedLogin.status, 403);

    const otp = extractOtpFromLastEmail('ananya@example.com');
    assert.ok(otp && otp.length === 6);

    // Invalid OTP check
    const badOtp = await request(app).post('/api/auth/verify-signup').send({
      email: 'ananya@example.com',
      otp: '000000',
    });
    assert.equal(badOtp.status, 400);

    // Valid OTP verification
    const verifyRes = await request(app).post('/api/auth/verify-signup').send({
      email: 'ananya@example.com',
      otp,
    });
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyRes.body.token);
    customerAToken = verifyRes.body.token;
    customerAId = verifyRes.body.user._id;

    // Single-use check: reusing same OTP fails
    const reuseRes = await request(app).post('/api/auth/verify-signup').send({
      email: 'ananya@example.com',
      otp,
    });
    assert.equal(reuseRes.status, 400);
  });

  it('3. Passwordless OTP login only sends OTP to registered verified emails & handles expiry', async () => {
    const beforeCount = devEmailOutbox.length;
    const unknownRes = await request(app).post('/api/auth/otp/request').send({
      email: 'nonexistent@example.com',
    });
    assert.equal(unknownRes.status, 200);
    // Must NOT send OTP email for unregistered email
    assert.equal(devEmailOutbox.length, beforeCount);

    // Registered verified customer receives OTP
    const knownRes = await request(app).post('/api/auth/otp/request').send({
      email: 'ananya@example.com',
    });
    assert.equal(knownRes.status, 200);
    const loginOtp = extractOtpFromLastEmail('ananya@example.com');
    assert.ok(loginOtp);

    // Force expire OTP and verify rejection
    await OtpToken.updateMany(
      { email: 'ananya@example.com', purpose: 'otp_login', used: false },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    const expiredRes = await request(app).post('/api/auth/otp/verify').send({
      email: 'ananya@example.com',
      otp: loginOtp,
    });
    assert.equal(expiredRes.status, 400);
    assert.equal(expiredRes.body.code, 'EXPIRED_OTP');
  });

  it('4. Registers Customer B and enforces RBAC & cross-customer isolation', async () => {
    await request(app).post('/api/auth/register').send({
      fullName: 'Vikram Customer',
      email: 'vikram@example.com',
      phone: '+91 9876500002',
      password: 'Password@123',
      confirmPassword: 'Password@123',
    });
    const otpB = extractOtpFromLastEmail('vikram@example.com');
    const verB = await request(app).post('/api/auth/verify-signup').send({
      email: 'vikram@example.com',
      otp: otpB,
    });
    customerBToken = verB.body.token;

    // Customer cannot access admin routes
    const unauthAdmin = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerAToken}`);
    assert.equal(unauthAdmin.status, 403);

    // Customer cannot login via Admin Portal
    const wrongPortal = await request(app).post('/api/auth/admin/login').send({
      email: 'ananya@example.com',
      password: 'Password@123',
    });
    assert.equal(wrongPortal.status, 403);
  });

  it('5. Creates booking with server-calculated pricing & prevents duplicate submissions', async () => {
    const idemp = 'idem-bk-test-1';
    const payload = {
      occasionId: birthdayOccasion._id,
      packageId: birthdayPremiumPkg._id,
      customizationIds: [customizationItem._id],
      contactInfo: {
        fullName: 'Ananya Customer',
        email: 'ananya@example.com',
        phone: '+91 9876500001',
      },
      eventDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      eventStartTime: '18:30',
      eventLocation: 'Jubilee Hills Club, Hyderabad',
      venueType: 'Banquet Hall',
      expectedGuests: 60,
      occasionDetails: {
        birthdayPersonName: 'Aarav',
        age: 5,
        birthdayTheme: 'Pastel Luxe',
      },
      idempotencyKey: idemp,
    };

    const res1 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send(payload);
    assert.equal(res1.status, 201);
    bookingA = res1.body.booking;

    const expectedSubtotal = birthdayPremiumPkg.pricePaise + customizationItem.pricePaise;
    const expectedTax = Math.round((expectedSubtotal * 18) / 100);
    const expectedTotal = expectedSubtotal + expectedTax;
    assert.equal(bookingA.pricing.confirmedTotalPaise, expectedTotal);

    // Duplicate idempotency key returns identical booking
    const res2 = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send(payload);
    assert.equal(res2.status, 201);
    assert.equal(res2.body.booking._id, bookingA._id);

    // Customer B cannot read Customer A's booking
    const crossRead = await request(app)
      .get(`/api/bookings/${bookingA._id}`)
      .set('Authorization', `Bearer ${customerBToken}`);
    assert.equal(crossRead.status, 403);
  });

  it('6. Enforces Razorpay signature verification, idempotency, webhook reconciliation, and PDF invoices', async () => {
    const orderRes = await request(app)
      .post('/api/payments/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        bookingId: bookingA._id,
        paymentType: 'advance',
        idempotencyKey: 'pay-adv-1',
      });
    assert.equal(orderRes.status, 201);
    const { order } = orderRes.body;
    assert.equal(order.amount, bookingA.pricing.requiredAdvancePaise);

    // Tampered signature must fail
    const badVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        razorpayOrderId: order.id,
        razorpayPaymentId: 'pay_test_tampered',
        razorpaySignature: '0'.repeat(64),
      });
    assert.equal(badVerify.status, 400);

    // Valid signature succeeds
    const validPaymentId = 'pay_test_valid_001';
    const validSig = computeExpectedSignature(order.id, validPaymentId);
    const goodVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        razorpayOrderId: order.id,
        razorpayPaymentId: validPaymentId,
        razorpaySignature: validSig,
      });
    assert.equal(goodVerify.status, 200);
    assert.equal(goodVerify.body.booking.status, 'Pending');
    assert.equal(goodVerify.body.booking.paymentStatus, 'Partial');
    invoiceAId = goodVerify.body.invoice._id;

    // Duplicate verification is idempotent & does not double credit
    const dupVerify = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({
        razorpayOrderId: order.id,
        razorpayPaymentId: validPaymentId,
        razorpaySignature: validSig,
      });
    assert.equal(dupVerify.status, 200);
    assert.equal(dupVerify.body.alreadyProcessed, true);
    const invoiceCount = await Invoice.countDocuments({ booking: bookingA._id });
    assert.equal(invoiceCount, 1);

    // Customer B cannot download Customer A's PDF invoice
    const crossInvoice = await request(app)
      .get(`/api/payments/invoices/${invoiceAId}/pdf`)
      .set('Authorization', `Bearer ${customerBToken}`);
    assert.equal(crossInvoice.status, 403);

    // Customer A downloads valid PDF invoice
    const pdfRes = await request(app)
      .get(`/api/payments/invoices/${invoiceAId}/pdf`)
      .set('Authorization', `Bearer ${customerAToken}`);
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.equal(pdfRes.body.slice(0, 4).toString(), '%PDF');
  });

  it('7. Admin authenticates, approves booking, negotiates revised budget, and customer approves', async () => {
    const adminLogin = await request(app).post('/api/auth/admin/login').send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.token;

    // Admin sends revised budget proposal
    const propRes = await request(app)
      .patch(`/api/admin/bookings/${bookingA._id}/proposal`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        proposedTotalInr: 25000,
        advancePercentage: 30,
        reason: 'Upgraded floral arch and lighting rig.',
      });
    assert.equal(propRes.status, 200);
    assert.equal(propRes.body.booking.revisedProposal.isPendingCustomerApproval, true);
    // Confirmed total must NOT change until customer approves
    assert.notEqual(propRes.body.booking.pricing.confirmedTotalPaise, 2500000);

    // Customer approves revised quote
    const approveProp = await request(app)
      .patch(`/api/bookings/${bookingA._id}/proposal-response`)
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ action: 'approved' });
    assert.equal(approveProp.status, 200);
    assert.equal(approveProp.body.booking.pricing.confirmedTotalPaise, 2500000);

    // Admin accepts booking
    const acceptRes = await request(app)
      .patch(`/api/admin/bookings/${bookingA._id}/decision`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'Accepted', remarks: 'Approved by senior floral architect.' });
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.booking.status, 'Accepted');

    // Webhook test for remaining balance
    const remOrderRes = await request(app)
      .post('/api/payments/orders')
      .set('Authorization', `Bearer ${customerAToken}`)
      .send({ bookingId: bookingA._id, paymentType: 'remaining' });
    assert.equal(remOrderRes.status, 201);
    const remOrder = remOrderRes.body.order;

    const webhookPayload = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: 'pay_webhook_rem_001',
            order_id: remOrder.id,
            amount: remOrder.amount,
          },
        },
      },
    });

    // Tampered webhook signature rejected
    const badWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('x-razorpay-signature', '0'.repeat(64))
      .set('Content-Type', 'application/json')
      .send(webhookPayload);
    assert.equal(badWebhook.status, 400);

    // Valid webhook reconciles booking to Paid & Confirmed
    const webhookSecret =
      env.razorpayWebhookSecret && !env.razorpayWebhookSecret.includes('your_razorpay')
        ? env.razorpayWebhookSecret
        : env.razorpayKeySecret && !env.razorpayKeySecret.includes('your_razorpay')
        ? env.razorpayKeySecret
        : 'velora_local_test_rzp_secret';
    const webhookSig = crypto
      .createHmac('sha256', webhookSecret)
      .update(webhookPayload)
      .digest('hex');
    const goodWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('x-razorpay-signature', webhookSig)
      .set('Content-Type', 'application/json')
      .send(webhookPayload);
    assert.equal(goodWebhook.status, 200);

    const updatedBk = await Booking.findById(bookingA._id);
    assert.equal(updatedBk.paymentStatus, 'Paid');
    assert.equal(updatedBk.status, 'Confirmed');
    assert.equal(updatedBk.pricing.remainingBalancePaise, 0);
  });

  it('8. Velora AI Assistant recommends real catalog packages & Contact Inquiry stores in MongoDB', async () => {
    const aiRes = await request(app).post('/api/ai/chat').send({
      messages: [
        { role: 'user', content: 'I want to organize a birthday party within ₹15,000 for 50 guests.' },
      ],
    });
    assert.equal(aiRes.status, 200);
    assert.ok(aiRes.body.reply.includes('Birthday'));
    assert.ok(aiRes.body.recommendedPackages.length >= 1);

    const contactRes = await request(app).post('/api/public/contact').send({
      name: 'Riya Mehra',
      email: 'riya@example.com',
      phone: '+91 9898989898',
      occasionType: 'Wedding Decoration',
      eventLocation: 'Udaipur',
      budgetRange: '₹2,00,000',
      message: 'Looking for floral mandap decor.',
    });
    assert.equal(contactRes.status, 201);

    const inqList = await request(app)
      .get('/api/admin/inquiries')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(inqList.status, 200);
    assert.equal(inqList.body.inquiries.length, 1);

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(analyticsRes.status, 200);
    assert.equal(analyticsRes.body.kpis.collectedRevenuePaise, 2500000);
  });

  it('9. Persists booking drafts & session cookies via MongoDB Atlas backend (no localStorage)', async () => {
    // 1. Auth config endpoint
    const cfgRes = await request(app).get('/api/auth/config');
    assert.equal(cfgRes.status, 200);
    assert.equal(typeof cfgRes.body.googleEnabled, 'boolean');

    // 2. Cookie-based authentication
    const cookieLogin = await request(app).post('/api/auth/login').send({
      email: 'ananya@example.com',
      password: 'Password@123',
    });
    assert.equal(cookieLogin.status, 200);
    const setCookieHeader = cookieLogin.headers['set-cookie'];
    assert.ok(Array.isArray(setCookieHeader) && setCookieHeader.some((c) => c.startsWith('velora_token=')));

    // 3. /api/auth/me authenticates via HTTP-only cookie
    const meRes = await request(app).get('/api/auth/me').set('Cookie', setCookieHeader);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'ananya@example.com');

    // 4. Booking draft save & retrieve in MongoDB
    const saveDraft = await request(app)
      .put('/api/bookings/draft')
      .set('Cookie', setCookieHeader)
      .send({
        occasionId: birthdayOccasion._id,
        packageId: birthdayPremiumPkg._id,
        selectedCustomizations: [customizationItem._id],
        commonFields: { eventLocation: 'Taj Krishna, Hyderabad', expectedGuests: 85 },
        occasionDetails: { birthdayPersonName: 'Aarav', age: 6 },
      });
    assert.equal(saveDraft.status, 200);

    const getDraft = await request(app).get('/api/bookings/draft').set('Cookie', setCookieHeader);
    assert.equal(getDraft.status, 200);
    assert.equal(getDraft.body.draft.commonFields.eventLocation, 'Taj Krishna, Hyderabad');

    // 5. Logout clears cookie
    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', setCookieHeader);
    assert.equal(logoutRes.status, 200);
    assert.ok(logoutRes.headers['set-cookie'].some((c) => c.includes('velora_token=;')));
  });
});
