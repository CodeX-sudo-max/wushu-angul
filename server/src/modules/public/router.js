import express from 'express';
import { sendEmail } from '../../services/emailService.js';
import {
  cleanString,
  isDigitsOnly,
  isValidEmail,
  isValidPhone10,
  validateRequiredFields,
} from '../../middleware/validate.js';

export function createPublicRouter({ store, auditService, formRateLimiter }) {
  const router = express.Router();

  router.get('/bootstrap', async (req, res) => {
    const payload = await store.getPublicBootstrap();
    res.json(payload);
  });

  router.post('/enquiries', formRateLimiter, async (req, res) => {
    const sourceType = cleanString(req.body?.sourceType || 'contact', { maxLength: 30 });
    if (!['contact', 'faq', 'dojo'].includes(sourceType)) {
      return res.status(400).json({ error: 'Invalid enquiry sourceType.' });
    }

    let includeFeatureDojoFields = sourceType === 'dojo';

    if (sourceType === 'contact') {
      const options = await store.listCollection('enquiryOptions');
      const visibleOptions = (options || []).filter((o) => o.isVisible !== false);
      const allowedTypes = new Set(visibleOptions.map((o) => o.value || o.label));
      const qt = cleanString(req.body?.queryType, { maxLength: 120 });
      const matchedOption = visibleOptions.find((o) => (o.value || o.label) === qt);
      includeFeatureDojoFields =
        qt === 'feature-dojo' ||
        qt === 'Get My Dojo Featured' ||
        matchedOption?.value === 'feature-dojo' ||
        matchedOption?.label === 'Get My Dojo Featured';

      const required = ['fullName', 'email', 'phone', 'queryType', 'subject', 'message'];
      if (includeFeatureDojoFields) {
        required.push('dojoName', 'dojoLocation');
      }
      const errors = validateRequiredFields(req.body, required);
      const fullNameVal = cleanString(req.body?.fullName, { maxLength: 120 });
      const emailVal = cleanString(req.body?.email, { maxLength: 160 });
      const phoneVal = cleanString(req.body?.phone, { maxLength: 20 });
      const subjectVal = cleanString(req.body?.subject, { maxLength: 160 });
      const messageVal = cleanString(req.body?.message, { maxLength: 2000 });

      if (!errors.fullName && String(req.body?.fullName || '').trim().length > 120) {
        errors.fullName = 'Full Name must be 120 characters or fewer.';
      }
      if (!errors.email && !isValidEmail(emailVal)) {
        errors.email = 'Please enter a valid email address.';
      }
      if (!errors.phone && !isValidPhone10(phoneVal)) {
        errors.phone = 'Phone Number must be exactly 10 digits.';
      }
      if (!errors.queryType && allowedTypes.size > 0 && !allowedTypes.has(qt)) {
        errors.queryType = 'Selected query type is invalid.';
      }
      if (!errors.subject && String(req.body?.subject || '').trim().length > 160) {
        errors.subject = 'Subject must be 160 characters or fewer.';
      }
      if (!errors.message && String(req.body?.message || '').trim().length > 2000) {
        errors.message = 'Message must be 2000 characters or fewer.';
      }
      if (includeFeatureDojoFields) {
        if (!errors.dojoName && String(req.body?.dojoName || '').trim().length > 160) {
          errors.dojoName = 'Dojo / Club Name must be 160 characters or fewer.';
        }
        if (!errors.dojoLocation && String(req.body?.dojoLocation || '').trim().length > 240) {
          errors.dojoLocation = 'Location / Address must be 240 characters or fewer.';
        }
        if (String(req.body?.headCoach || '').trim().length > 120) {
          errors.headCoach = 'Head Coach / Instructor must be 120 characters or fewer.';
        }
        const rawApproxStudents = String(req.body?.approxStudents ?? '').trim();
        if (
          rawApproxStudents &&
          (!isDigitsOnly(rawApproxStudents) || rawApproxStudents.length > 6)
        ) {
          errors.approxStudents = 'Approx. Students must contain non-negative digits only.';
        }
        const rawSocialLink = String(req.body?.socialLink || '').trim();
        if (rawSocialLink.length > 300) {
          errors.socialLink = 'Website / Social Link must be 300 characters or fewer.';
        } else if (
          rawSocialLink &&
          (rawSocialLink.startsWith('//') ||
            rawSocialLink.startsWith('/\\') ||
            /^(?:javascript|vbscript|data):/i.test(rawSocialLink))
        ) {
          errors.socialLink = 'Please enter a safe website or social profile link.';
        }
      }
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          error: 'Please fill in all required fields with valid details.',
          errors,
        });
      }
      req.body.fullName = fullNameVal;
      req.body.email = emailVal.toLowerCase();
      req.body.phone = phoneVal;
      req.body.subject = subjectVal;
      req.body.message = messageVal;
    } else if (sourceType === 'faq') {
      const errors = validateRequiredFields(req.body, ['fullName', 'contactInfo', 'message']);
      const fullNameRaw = String(req.body?.fullName ?? '').trim();
      const contactRaw = String(req.body?.contactInfo ?? '').trim();
      const messageRaw = String(req.body?.message ?? '').trim();

      if (!errors.fullName && fullNameRaw.length > 120) {
        errors.fullName = 'Full Name must be 120 characters or fewer.';
      }
      if (!errors.contactInfo) {
        if (contactRaw.length > 160) {
          errors.contactInfo = 'Contact information must be 160 characters or fewer.';
        } else if (!isValidEmail(contactRaw) && !isValidPhone10(contactRaw)) {
          errors.contactInfo = 'Enter a valid email address or a 10-digit phone number.';
        }
      }
      if (!errors.message && messageRaw.length > 2000) {
        errors.message = 'Question must be 2000 characters or fewer.';
      }
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          error: 'Please enter a valid name, email or 10-digit phone number, and question.',
          errors,
        });
      }
      req.body.fullName = fullNameRaw;
      req.body.contactInfo = contactRaw;
      req.body.email = isValidEmail(contactRaw) ? contactRaw.toLowerCase() : '';
      req.body.phone = isValidPhone10(contactRaw) ? contactRaw : '';
      req.body.message = messageRaw;
    } else if (sourceType === 'dojo') {
      const errors = validateRequiredFields(req.body, ['dojoName', 'locality', 'phone']);
      const dojoNameRaw = String(req.body?.dojoName ?? '').trim();
      const localityRaw = String(req.body?.locality ?? '').trim();
      const phoneRaw = String(req.body?.phone ?? '').trim();

      if (!errors.dojoName && dojoNameRaw.length > 160) {
        errors.dojoName = 'Dojo / Academy Name must be 160 characters or fewer.';
      }
      if (!errors.locality) {
        if (localityRaw.length < 2) {
          errors.locality = 'Locality must be at least 2 characters.';
        } else if (localityRaw.length > 120) {
          errors.locality = 'Locality must be 120 characters or fewer.';
        }
      }
      if (!errors.phone && !isValidPhone10(phoneRaw)) {
        errors.phone = 'Contact phone must be exactly 10 digits.';
      }
      if (Object.keys(errors).length > 0) {
        return res.status(400).json({
          error: 'Please enter your dojo name, locality, and a valid 10-digit phone number.',
          errors,
        });
      }
      req.body.dojoName = dojoNameRaw;
      req.body.locality = localityRaw;
      req.body.phone = phoneRaw;
    }

    const item = await store.createCollectionItem('messages', {
      sourceType,
      fullName: cleanString(req.body?.fullName || req.body?.dojoName, { maxLength: 140 }),
      dojoName: includeFeatureDojoFields ? cleanString(req.body?.dojoName, { maxLength: 160 }) : '',
      dojoLocation:
        sourceType === 'dojo'
          ? cleanString(req.body?.locality, { maxLength: 120 })
          : includeFeatureDojoFields && sourceType === 'contact'
            ? cleanString(req.body?.dojoLocation, { maxLength: 240 })
            : '',
      locality: sourceType === 'dojo' ? cleanString(req.body?.locality, { maxLength: 120 }) : '',
      headCoach:
        includeFeatureDojoFields && sourceType === 'contact'
          ? cleanString(req.body?.headCoach, { maxLength: 140 })
          : '',
      approxStudents:
        includeFeatureDojoFields && sourceType === 'contact'
          ? cleanString(req.body?.approxStudents, { maxLength: 40 })
          : '',
      socialLink:
        includeFeatureDojoFields && sourceType === 'contact'
          ? cleanString(req.body?.socialLink, { maxLength: 300 })
          : '',
      email: cleanString(req.body?.email, { maxLength: 160 }),
      phone: cleanString(req.body?.phone, { maxLength: 20 }),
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
  });

  router.post('/newsletter', formRateLimiter, async (req, res) => {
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
  });

  return router;
}
