const COMMON_PASSWORDS = [
  "password", "123456", "12345678", "123456789", "qwerty", "123123", "111111",
  "password123", "admin123", "madrasa", "madrasa123", "welcome", "letmein",
  "school123", "parent123", "student123", "pass123", "user123", "changekey",
];

export function validatePasswordStrength(
  password: string,
  phoneOrUsername?: string,
  dateOfBirth?: string,
): string | null {
  if (!password || password.length < 8) return "Use at least 8 characters.";
  if (password !== password.trim()) return "Do not start or end your password with a space.";
  if (new TextEncoder().encode(password).length > 72) {
    return "Password is too long. Use fewer characters.";
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use uppercase and lowercase letters, and at least one number.";
  }

  const normalized = password.toLowerCase();
  if (COMMON_PASSWORDS.some((common) => normalized.includes(common))) {
    return "This password is easy to guess. Choose a different one.";
  }

  if (phoneOrUsername) {
    const digits = phoneOrUsername.replace(/\D/g, "");
    const candidates = new Set([phoneOrUsername.replace(/\s/g, "").toLowerCase()]);
    if (digits.length >= 4) candidates.add(digits);
    if (digits.length >= 10) candidates.add(digits.slice(-10));
    if ([...candidates].some((candidate) => candidate.length >= 4 && normalized.includes(candidate))) {
      return "Do not include your phone number or username in the password.";
    }
  }

  if (dateOfBirth) {
    const digits = dateOfBirth.replace(/\D/g, "");
    if (digits.length >= 6 && normalized.includes(digits)) {
      return "Do not include your date of birth in the password.";
    }
    const isoDate = dateOfBirth.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoDate) {
      const dayFirstDate = `${isoDate[3]}${isoDate[2]}${isoDate[1]}`;
      if (normalized.includes(dayFirstDate)) {
        return "Do not include your date of birth in the password.";
      }
    }
  }

  return null;
}

export function passwordStrengthScore(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  const score = Number(password.length >= 8)
    + Number(/[A-Z]/.test(password))
    + Number(/[a-z]/.test(password))
    + Number(/[0-9]/.test(password));
  return Math.min(score, 4) as 0 | 1 | 2 | 3 | 4;
}
