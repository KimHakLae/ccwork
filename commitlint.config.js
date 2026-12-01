export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        // 본문의 비어 있지 않은 줄 수가 value 이상이어야 함
        // (마지막 문단이 Co-Authored-By: 같은 트레일러로만 되어 있으면 제외)
        'body-min-lines': ({ body }, when, value) => {
          const paragraphs = (body ?? '').trim().split(/\n\s*\n/);
          const isTrailer = (line) => /^[A-Za-z][\w-]*: /.test(line);
          if (paragraphs.at(-1).split('\n').every(isTrailer)) paragraphs.pop();
          const lines = paragraphs
            .join('\n')
            .split('\n')
            .filter((line) => line.trim()).length;
          return [lines >= value, `body must have at least ${value} lines (current: ${lines})`];
        },
      },
    },
  ],
  rules: {
    'subject-empty': [2, 'never'],
    'body-min-lines': [2, 'always', 2],
    'subject-case': [0],
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
        'init',
      ],
    ],
  },
};
