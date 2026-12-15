import express from 'express';
import { sendEmail } from '../../services/emailService.js';
import { cleanString, isValidEmail, validateRequiredFields } from '../../middleware/validate.js';

export function createPublicRouter({ store, auditService, formRateLimiter }) {
  const router = express.Router();

  router.get('/bootstrap', async (req, res, next) => {
    try {
      const payload = await store.getPublicBootstrap();
      res.json(payload);
    } catch (error) {
      next(error);
    }
  });

  router.post('/enquiries', formRateLimiter, async (req, res, next) => {
    try {
      const sourceType = cleanString(req.body?.sourceType || 'contact', { maxLength: 30 });
      if (!['contact', 'faq', 'dojo'].includes(sourceType)) {
        return res.status(400).json({ error: 'Invalid enquiry sourceType.' });
      }

      if (sourceType === 'contact') {
        const errors = validateRequiredFields(req.body, [
          'fullName',
          'email',
          'phone',
          'queryType',
          'subject',
          'message',
        ]);
        if (!errors.email && !isValidEmail(req.body.email)) {
          errors.email = 'Please enter a valid email address.';
        }
        const options = await store.listCollection('enquiryOptions');
        const allowedTypes = new Set(
          (options || []).filter((o) => o.isVisible !== false).map((o) => o.value || o.label),
        );
        const qt = cleanString(req.body?.queryType, { maxLength: 120 });
        if (!errors.queryType && allowedTypes.size > 0 && !allowedTypes.has(qt)) {
          errors.queryType = 'Selected query type is invalid.';
        }
        if (Object.keys(errors).length > 0) {
          return res.status(400).json({
            error: 'Please fill in all required fields with valid details.',
            errors,
          });
        }
      } else if (sourceType === 'faq') {
        const errors = validateRequiredFields(req.body, ['fullName', 'contactInfo', 'message']);
        if (Object.keys(errors).length > 0) {
          return res.status(400).json({
            error: 'Please enter your name, email/phone, and question.',
            errors,
          });
        }
      } else if (sourceType === 'dojo') {
        const errors = validateRequiredFields(req.body, ['dojoName', 'contactInfo']);
        if (Object.keys(errors).length > 0) {
          return res.status(400).json({
            error: 'Please enter your dojo name, locality, and phone number.',
            errors,
          });
        }
      }

      const item = await store.createCollectionItem('messages', {
        sourceType,
        fullName: cleanString(req.body?.fullName || req.body?.dojoName, { maxLength: 140 }),
        dojoName: cleanString(req.body?.dojoName, { maxLength: 160 }),
        email: cleanString(req.body?.email, { maxLength: 160 }),
        phone: cleanString(req.body?.phone || req.body?.contactInfo, { maxLength: 80 }),
        queryType: cleanString(req.body?.queryType, { maxLength: 120 }),
        subject: cleanString(req.body?.subject, { maxLength: 200 }),
        message: cleanString(req.body?.message, { maxLength: 3000 }),
        status: 'new',
        submittedAt: new Date().toISOString(),
      });

      const contactDetails = await store.getSingleton('contactDetails');
      await sendEmail({
        to: contactDetails?.email || 'contact@angulwushu.org',
        replyTo: item.email || undefined,
        subject: `[Angul Wushu ${sourceType.toUpperCase()}] ${item.subject || item.fullName}`,
        text: `${item.fullName} (${item.email || item.phone}): ${item.message || item.dojoName}`,
      });

      await auditService.record({
        req,
        actor: req.user || { id: 'visitor', email: item.email || 'visitor', roleName: 'Visitor' },
        action: 'enquiry.submit',
        resourceType: 'message',
        resourceId: item.id,
        summary: `New ${sourceType} submission from ${item.fullName}`,
      });

      return res.status(201).json({
        ok: true,
        id: item.id,
        message:
          sourceType === 'faq'
            ? 'Thank you! Your question has been received by the Angul Wushu Secretariat.'
            : sourceType === 'dojo'
              ? 'Thank you! Your dojo listing enquiry has been recorded.'
              : 'Thank you! Your message has been sent to the Angul Wushu Association secretariat.',
      });
    } catch (error) {
      return next(error);
    }
  });

  router.post('/newsletter', formRateLimiter, async (req, res, next) => {
    try {
      const email = cleanString(req.body?.email, { maxLength: 160 }).toLowerCase();
      if (!isValidEmail(email)) {
        return res.status(400).json({
          error: 'Please enter a valid email address.',
          errors: { email: 'Please enter a valid email address.' },
        });
      }

      const existing = await store.listCollection('newsletterSubscribers');
      if (existing.some((sub) => sub.email === email)) {
        return res.json({
          ok: true,
          alreadySubscribed: true,
          message: 'This email is already subscribed to Angul Wushu updates.',
        });
      }

      const created = await store.createCollectionItem('newsletterSubscribers', {
        email,
        subscribedAt: new Date().toISOString(),
      });

      await auditService.record({
        req,
        actor: req.user || { id: 'visitor', email, roleName: 'Visitor' },
        action: 'newsletter.subscribe',
        resourceType: 'newsletterSubscriber',
        resourceId: created.id,
        summary: `Newsletter subscription for ${email}`,
      });

      return res.status(201).json({
        ok: true,
        message: 'Subscribed! You will receive Angul Wushu Association updates.',
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}
