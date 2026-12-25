export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_10_REGEX = /^\d{10}$/;
export const DIGITS_ONLY_REGEX = /^\d+$/;

export const FIELD_MAX_LENGTHS = {
  fullName: 120,
  email: 160,
  phone: 10,
  dojoName: 160,
  dojoLocation: 240,
  headCoach: 120,
  approxStudents: 6,
  socialLink: 300,
  subject: 160,
  message: 2000,
};

export function isFeatureDojoSelected(queryType, enquiryOptions) {
  const selectedOption = enquiryOptions.find((opt) => (opt.value || opt.label) === queryType);
  return (
    queryType === 'feature-dojo' ||
    queryType === 'Get My Dojo Featured' ||
    selectedOption?.value === 'feature-dojo' ||
    selectedOption?.label === 'Get My Dojo Featured'
  );
}

export function validateContactField(fieldName, values, includeFeatureDojo) {
  const raw = values[fieldName] ?? '';
  const trimmed = String(raw).trim();

  switch (fieldName) {
    case 'fullName':
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length > FIELD_MAX_LENGTHS.fullName) {
        return `Full Name must be ${FIELD_MAX_LENGTHS.fullName} characters or fewer.`;
      }
      return '';
    case 'email':
      if (!trimmed) return 'Please enter your email address.';
      if (trimmed.length > FIELD_MAX_LENGTHS.email || !EMAIL_REGEX.test(trimmed)) {
        return 'Please enter a valid email address.';
      }
      return '';
    case 'phone':
      if (!trimmed) return 'Please enter your 10-digit phone number.';
      if (!PHONE_10_REGEX.test(trimmed)) {
        return 'Phone number must be exactly 10 digits.';
      }
      return '';
    case 'queryType':
      return trimmed ? '' : 'Please select a type of query.';
    case 'dojoName':
      if (!includeFeatureDojo) return '';
      if (!trimmed) return 'Please enter your dojo or club name.';
      if (trimmed.length > FIELD_MAX_LENGTHS.dojoName) {
        return `Dojo / Club Name must be ${FIELD_MAX_LENGTHS.dojoName} characters or fewer.`;
      }
      return '';
    case 'dojoLocation':
      if (!includeFeatureDojo) return '';
      if (!trimmed) return 'Please enter your dojo location or address.';
      if (trimmed.length > FIELD_MAX_LENGTHS.dojoLocation) {
        return `Location / Address must be ${FIELD_MAX_LENGTHS.dojoLocation} characters or fewer.`;
      }
      return '';
    case 'headCoach':
      if (!includeFeatureDojo || !trimmed) return '';
      if (trimmed.length > FIELD_MAX_LENGTHS.headCoach) {
        return `Head Coach / Instructor must be ${FIELD_MAX_LENGTHS.headCoach} characters or fewer.`;
      }
      return '';
    case 'approxStudents':
      if (!includeFeatureDojo || !trimmed) return '';
      if (!DIGITS_ONLY_REGEX.test(trimmed) || trimmed.length > FIELD_MAX_LENGTHS.approxStudents) {
        return 'Approx. Students must contain numeric digits only.';
      }
      return '';
    case 'socialLink':
      if (!includeFeatureDojo || !trimmed) return '';
      if (trimmed.length > FIELD_MAX_LENGTHS.socialLink) {
        return `Website / Social Link must be ${FIELD_MAX_LENGTHS.socialLink} characters or fewer.`;
      }
      if (/^(?:javascript|vbscript|data):/i.test(trimmed)) {
        return 'Please enter a valid website or social link.';
      }
      return '';
    case 'subject':
      if (!trimmed) return 'Please enter a subject.';
      if (trimmed.length > FIELD_MAX_LENGTHS.subject) {
        return `Subject must be ${FIELD_MAX_LENGTHS.subject} characters or fewer.`;
      }
      return '';
    case 'message':
      if (!trimmed) return 'Please write your message.';
      if (trimmed.length > FIELD_MAX_LENGTHS.message) {
        return `Message must be ${FIELD_MAX_LENGTHS.message} characters or fewer.`;
      }
      return '';
    default:
      return '';
  }
}
