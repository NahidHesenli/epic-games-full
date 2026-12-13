export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePassword(password: string): string | null {
  if (password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain an uppercase letter.";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain a lowercase letter.";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain a number.";
  }

  return null;
}

export function validateDisplayName(name: string): string | null {
  if (name.trim().length < 3) {
    return "Display name must contain at least 3 characters.";
  }

  if (name.trim().length > 24) {
    return "Display name cannot exceed 24 characters.";
  }

  if (!/^[\p{L}\p{N}_ -]+$/u.test(name.trim())) {
    return "Display name contains invalid characters.";
  }

  return null;
}
