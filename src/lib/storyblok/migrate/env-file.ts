type FileIo = {
  read: (path: string, encoding: 'utf8') => string;
  write: (path: string, text: string) => void;
};

/**
 * Sets KEY=value in an env file, keeping every other line and comment as it is.
 * With onlyIfEmpty, a value someone already filled in is never overwritten.
 */
export function updateEnvText(text: string, key: string, value: string, { onlyIfEmpty = false } = {}): string {
  const line = new RegExp(`^(\\s*#?\\s*)${key}=(.*)$`, 'm');
  const match = text.match(line);
  if (match) {
    const commented = match[1]!.includes('#');
    if (onlyIfEmpty && !commented && match[2]!.trim()) return text;
    return text.replace(line, `${key}=${value}`);
  }
  return `${text}${text.endsWith('\n') || !text ? '' : '\n'}${key}=${value}\n`;
}

export function setEnvValue(path: string, key: string, value: string, options: { onlyIfEmpty?: boolean } & FileIo): void {
  const before = options.read(path, 'utf8');
  const after = updateEnvText(before, key, value, options);
  if (after !== before) options.write(path, after);
}
