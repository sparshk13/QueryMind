import React from 'react';

interface Props {
  sql: string;
}

const KEYWORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'AS', 'JOIN', 'ON', 'AND', 'OR', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'DROP', 'TABLE', 'INDEX', 'LIMIT', 'OFFSET'];
const FUNCTIONS = ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN', 'UPPER', 'LOWER', 'SUBSTR', 'LENGTH', 'ROUND', 'COALESCE', 'IFNULL'];

export const SqlSyntaxHighlight: React.FC<Props> = ({ sql }) => {
  const highlight = (text: string) => {
    const parts: Array<{type: string; value: string}> = [];
    let current = '';
    let i = 0;

    while (i < text.length) {
      const char = text[i];

      if (char === "'" || char === '"') {
        if (current) parts.push({ type: 'text', value: current });
        current = '';
        const quote = char;
        let str = quote;
        i++;
        while (i < text.length && text[i] !== quote) {
          str += text[i];
          i++;
        }
        if (i < text.length) str += text[i++];
        parts.push({ type: 'string', value: str });
      } else if (/\d/.test(char)) {
        if (current) parts.push({ type: 'text', value: current });
        current = '';
        let num = '';
        while (i < text.length && (/\d/.test(text[i]) || text[i] === '.')) {
          num += text[i++];
        }
        parts.push({ type: 'number', value: num });
      } else if (/[a-zA-Z_]/.test(char)) {
        let word = '';
        while (i < text.length && /[a-zA-Z0-9_]/.test(text[i])) {
          word += text[i++];
        }
        if (current) parts.push({ type: 'text', value: current });
        current = '';
        const upper = word.toUpperCase();
        if (KEYWORDS.includes(upper)) {
          parts.push({ type: 'keyword', value: word });
        } else if (FUNCTIONS.includes(upper)) {
          parts.push({ type: 'function', value: word });
        } else {
          parts.push({ type: 'text', value: word });
        }
      } else {
        current += char;
        i++;
      }
    }

    if (current) parts.push({ type: 'text', value: current });
    return parts;
  };

  const parts = highlight(sql);

  return (
    <pre style={{ margin: 0, lineHeight: 1.7, color: 'var(--text-primary)' }}>
      {parts.map((part, i) => {
        let color = 'var(--text-primary)';
        if (part.type === 'keyword') color = 'var(--sql-keyword)';
        else if (part.type === 'function') color = 'var(--sql-function)';
        else if (part.type === 'string') color = 'var(--sql-string)';
        else if (part.type === 'number') color = 'var(--sql-number)';

        return (
          <span key={i} style={{ color }}>
            {part.value}
          </span>
        );
      })}
    </pre>
  );
};

export default SqlSyntaxHighlight;
