export const SUPPORTED_EXTENSIONS: Record<string, string> = {
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.py': 'Python',
  '.java': 'Java',
  '.go': 'Go',
  '.cs': 'C#',
  '.rb': 'Ruby',
  '.php': 'PHP',
  '.rs': 'Rust',
  '.cpp': 'C++',
  '.c': 'C',
  '.h': 'C/C++ Header',
  '.json': 'JSON',
  '.yaml': 'YAML',
  '.yml': 'YAML',
  '.sql': 'SQL'
};

export const IGNORE_GLOBS = [
  '**/node_modules/**',
  '**/.git/**',
  '**/dist/**',
  '**/build/**',
  '**/.next/**',
  '**/coverage/**',
  '**/*.min.js',
  '**/*.lock',
  '**/*.png',
  '**/*.jpg',
  '**/*.jpeg',
  '**/*.gif',
  '**/*.ico',
  '**/*.svg',
  '**/*.pdf',
  '**/*.zip',
  '**/*.tar',
  '**/*.gz',
  '**/*.class',
  '**/*.jar',
  '**/*.exe',
  '**/*.dll',
  '**/*.so'
];

export const DEFAULT_MAX_FILE_SIZE = 250_000;
export const DEFAULT_MAX_FILES = 250;

export const SEVERITY_WEIGHTS = {
  Critical: 100,
  High: 75,
  Medium: 50,
  Low: 25,
  Informational: 10
} as const;
